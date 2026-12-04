/**
 * The react-native-sqlite-storage API, running on op-sqlite.
 *
 * About a hundred files talk to the local database through the WebSQL-style
 * callback API react-native-sqlite-storage exposed:
 *
 *   db.transaction(tx => tx.executeSql(sql, params, (tx, results) => ..., error => ...), onError, onSuccess)
 *
 * This module keeps that API and its behaviour, so switching libraries only
 * changes an import. Two halves:
 *
 * 1. Transactions (Database, Transaction below) are ported from
 *    react-native-sqlite-storage 6.0.1's lib/sqlite.core.js (MIT License,
 *    Copyright (c) 2015-2016 Andrzej Porebski), keeping its semantics:
 *    - one queue per database name, shared by every openDatabase() handle on
 *      that name (SqliteMainDb and woFlowDbUtils both open 9packapp.db);
 *    - statements queued from inside a success callback join the same
 *      transaction; it commits once no callback queues more;
 *    - any failing statement rolls the whole transaction back, even when its
 *      error callback returns false;
 *    - an exception thrown inside a statement callback is logged and swallowed;
 *    - statement success callbacks get (tx, results), statement error
 *      callbacks get (error) only;
 *    - readTransaction runs without BEGIN and refuses write statements.
 *
 * 2. Statement execution (executeBatch) replaces the old native modules and
 *    returns what each platform's module returned (see bindParams and
 *    shapeResult). Numbers are bound natively by op-sqlite, patched in
 *    patches/@op-engineering+op-sqlite+19.0.5.patch to bind whole numbers as
 *    int64 on both platforms, as the old Android module did, so ids in TEXT
 *    columns read back as "123". The old iOS module bound every number as a
 *    double ("123.0"); iOS devices start from an empty database with this
 *    build (reinstall or logout clears it), so that spelling is not kept.
 *
 * The database file stays where react-native-sqlite-storage put it, so an app
 * update keeps unsynced work: Android <databases dir>/9packapp.db (op-sqlite's
 * default), iOS Library/LocalDatabase/9packapp.db (see resolveLocation).
 */
import {Platform} from 'react-native';
import {open} from '@op-engineering/op-sqlite';
import RNFS from 'react-native-fs';
import {Buffer} from 'buffer';

/* global BigInt */

const READ_ONLY_REGEX = /^(\s|;)*(?:alter|create|delete|drop|insert|reindex|replace|update)/i;

const DB_STATE_INIT = 'INIT';
const DB_STATE_OPEN = 'OPEN';

let debug = false;
const log = (...messages) => {
  if (debug) {
    console.log(...messages);
  }
};

const nextTick = typeof setImmediate === 'function' ? setImmediate : fn => setTimeout(fn, 0);

const newSQLError = (error, code) => {
  let sqlError = error;
  if (!code) {
    code = 0;
  }
  if (!sqlError) {
    sqlError = new Error('a plugin had an error but provided no response');
    sqlError.code = code;
  }
  if (typeof sqlError === 'string') {
    sqlError = new Error(error);
    sqlError.code = code;
  }
  if (!sqlError.code && sqlError.message) {
    sqlError.code = code;
  }
  if (!sqlError.code && !sqlError.message) {
    sqlError = new Error('an unknown error was returned: ' + JSON.stringify(sqlError));
    sqlError.code = code;
  }
  return sqlError;
};

// ---------------------------------------------------------------------------
// Statement execution: what the old native modules did, per platform.
// ---------------------------------------------------------------------------

const isAndroid = () => Platform.OS === 'android';

const FIRST_WORD = /^\s*(\S+)/;
const firstWord = sql => {
  const match = FIRST_WORD.exec(sql);
  return match ? match[1].toLowerCase() : '';
};

// Statements Android ran through SQLiteStatement with typed bindings. Every
// other statement (SELECT, CREATE, PRAGMA, REPLACE, WITH...) went through
// rawQuery, which binds every parameter as a string.
const ANDROID_TYPED = new Set(['insert', 'update', 'delete']);
const ANDROID_TX_CONTROL = new Set(['begin', 'commit', 'rollback']);

// Statements whose changes iOS reported as rowsAffected (it diffed
// sqlite3_total_changes around each statement, so anything else reported 0).
const IOS_WRITES = new Set(['insert', 'update', 'delete', 'replace']);
const WITH_WRITE = /\b(?:insert|update|delete|replace)\b/i;

const TWO_63 = 2 ** 63;

// java.lang.Double.toString: plain decimals in [1e-3, 1e7), otherwise
// "d.dddE<n>". Only reached for numbers that aren't whole.
export const javaDoubleToString = n => {
  if (Number.isNaN(n)) {
    return 'NaN';
  }
  if (!Number.isFinite(n)) {
    return n > 0 ? 'Infinity' : '-Infinity';
  }
  const abs = Math.abs(n);
  if (abs >= 1e-3 && abs < 1e7) {
    const plain = String(n);
    return plain.includes('.') ? plain : `${plain}.0`;
  }
  const [mantissa, exponent] = n.toExponential().split('e');
  return `${mantissa.includes('.') ? mantissa : `${mantissa}.0`}E${Number(exponent)}`;
};

// SQLitePluginConverter.getString, plus rawQuery's null -> "".
export const androidRawQueryArg = value => {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'number') {
    if (Number.isInteger(value) && Math.abs(value) < TWO_63) {
      return BigInt(value).toString();
    }
    return javaDoubleToString(value);
  }
  return String(value);
};

export const bindParams = (kind, params) => {
  if (isAndroid() && !ANDROID_TYPED.has(kind) && !ANDROID_TX_CONTROL.has(kind)) {
    return params.map(androidRawQueryArg);
  }
  return params;
};

// Both old modules returned BLOB columns as base64 strings.
const toBase64 = value => Buffer.from(value instanceof ArrayBuffer ? new Uint8Array(value) : value).toString('base64');

const toRows = rows => {
  if (!rows || rows.length === 0) {
    return [];
  }
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (const key in row) {
      const value = row[key];
      if (value !== null && typeof value === 'object') {
        row[key] = toBase64(value);
      }
    }
  }
  return rows;
};

export const shapeResult = (kind, sql, res) => {
  if (isAndroid()) {
    if (kind === 'update' || kind === 'delete') {
      return {rowsAffected: res.rowsAffected};
    }
    if (kind === 'insert') {
      // SQLiteStatement.executeInsert: the new rowid only if a row went in,
      // and rowsAffected 1 however many rows a multi-row INSERT added.
      return res.rowsAffected > 0 ? {insertId: res.insertId, rowsAffected: 1} : {rowsAffected: 0};
    }
    if (ANDROID_TX_CONTROL.has(kind)) {
      return {rowsAffected: 0};
    }
    // rawQuery: rows only, no rowsAffected or insertId.
    return {rows: toRows(res.rows)};
  }
  const isWrite = IOS_WRITES.has(kind) || (kind === 'with' && WITH_WRITE.test(sql));
  return {
    rows: toRows(res.rows),
    rowsAffected: isWrite ? res.rowsAffected : 0,
    insertId: res.insertId,
  };
};

const OP_SQLITE_ERROR = /^\[op-sqlite\] [^:]*: ([\s\S]*) \(code (\d+), extended code \d+\)$/;
// iOS mapped SQLite result codes to WebSQL error codes; Android sent none.
const WEBSQL_CODES = {1: 5, 13: 4, 19: 6}; // SQLITE_ERROR, SQLITE_FULL, SQLITE_CONSTRAINT

export const toStatementError = error => {
  const raw = (error && error.message) || String(error);
  const match = OP_SQLITE_ERROR.exec(raw);
  const message = match ? match[1] : raw;
  if (isAndroid()) {
    return {message};
  }
  const sqliteCode = typeof error?.code === 'number' ? error.code : match ? Number(match[2]) : 0;
  return {message, code: WEBSQL_CODES[sqliteCode] ?? 0};
};

const NOT_RUN = {type: 'error', result: {message: 'not run: an earlier statement in this batch failed'}};

// In development, log any batch slower than this so query hotspots show up in
// the Metro console. A one-statement batch names its statement exactly.
const SLOW_BATCH_MS = 100;
const reportIfSlow = (executes, startedAt) => {
  const elapsed = Date.now() - startedAt;
  if (elapsed >= SLOW_BATCH_MS) {
    const first = executes.find(e => !/^(begin|commit|rollback)$/i.test(e.sql.trim())) || executes[0];
    console.warn(
      `[SQLite] slow batch: ${elapsed} ms, ${executes.length} statement(s), first: ${first.sql.slice(0, 200)}`,
    );
  }
};

// The whole batch in one native call (executeMany, added to op-sqlite by the
// VTM patch): the statements run back to back on op-sqlite's worker thread, so
// a 200-statement batch is one JS <-> native round trip instead of 200, and no
// longer waits for a busy JS thread between statements. Callbacks were already
// only invoked once the whole batch had come back, so nothing else changes.
const executeBatchNative = async (connection, executes) => {
  const kinds = executes.map(({sql}) => firstWord(sql));
  const commands = executes.map(({sql, params}, i) => {
    log('SQLite.execute', sql, params);
    return [sql, bindParams(kinds[i], params)];
  });
  let response;
  try {
    response = await connection.executeMany(commands);
  } catch (error) {
    // Not a statement failure (e.g. the database was closed): fail the batch
    // at its first statement, which rolls the transaction back.
    return executes.map((e, i) => (i === 0 ? {type: 'error', result: toStatementError(error)} : NOT_RUN));
  }
  const ran = response.results;
  return executes.map((e, i) => {
    if (i < ran.length) {
      return {type: 'success', result: shapeResult(kinds[i], e.sql, ran[i])};
    }
    if (i === ran.length && response.error) {
      return {type: 'error', result: toStatementError(response.error)};
    }
    return NOT_RUN;
  });
};

// One native call per statement: op-sqlite without the VTM patch (and the
// Jest stand-ins that don't provide executeMany).
const executeBatchSequential = async (connection, executes) => {
  const results = [];
  let failed = false;
  for (let i = 0; i < executes.length; i++) {
    const {sql, params} = executes[i];
    if (failed) {
      results.push(NOT_RUN);
      continue;
    }
    const kind = firstWord(sql);
    try {
      log('SQLite.execute', sql, params);
      const res = await connection.execute(sql, bindParams(kind, params));
      results.push({type: 'success', result: shapeResult(kind, sql, res)});
    } catch (error) {
      failed = true;
      results.push({type: 'error', result: toStatementError(error)});
    }
  }
  return results;
};

// Runs one batch of statements in order and reports each one the way the old
// native executeSqlBatch did. A statement after a failure isn't run: the
// failure already decides the transaction (rolled back, or for
// readTransaction a read-only batch), and its callback would be skipped.
export const executeBatch = async (connection, executes) => {
  const startedAt = Date.now();
  const results =
    typeof connection.executeMany === 'function'
      ? await executeBatchNative(connection, executes)
      : await executeBatchSequential(connection, executes);
  if (__DEV__) {
    reportIfSlow(executes, startedAt);
  }
  return results;
};

// ---------------------------------------------------------------------------
// Connections: one per database name.
// ---------------------------------------------------------------------------

// react-native-sqlite-storage's location "default" was Library/LocalDatabase,
// excluded from iCloud backup; when it couldn't create that folder it fell
// back to Library itself.
const resolveLocation = async name => {
  if (Platform.OS !== 'ios') {
    return undefined;
  }
  const library = RNFS.LibraryDirectoryPath;
  const localDatabase = `${library}/LocalDatabase`;
  const [inLocalDatabase, inLibrary] = await Promise.all([
    RNFS.exists(`${localDatabase}/${name}`),
    RNFS.exists(`${library}/${name}`),
  ]);
  if (!inLocalDatabase && inLibrary) {
    return library;
  }
  if (!(await RNFS.exists(localDatabase))) {
    await RNFS.mkdir(localDatabase, {NSURLIsExcludedFromBackupKey: true});
  }
  return localDatabase;
};

const connections = {};

const getConnection = name => {
  let connection = connections[name];
  if (!connection) {
    connection = {name, state: DB_STATE_INIT, queue: [], inProgress: false, native: null};
    connections[name] = connection;
    connection.opening = resolveLocation(name)
      .then(location => {
        connection.native = open(location ? {name, location} : {name});
        connection.state = DB_STATE_OPEN;
        log('DB opened: ' + name);
      })
      .catch(error => {
        log('OPEN database: ' + name + ' failed, aborting any pending transactions', error);
        delete connections[name];
        connection.state = null;
        const pending = connection.queue;
        connection.queue = [];
        connection.inProgress = false;
        pending.forEach(tx => tx.abortFromQ(newSQLError('Invalid database handle')));
        throw error;
      });
  }
  return connection;
};

const startNextTransaction = connection => {
  nextTick(() => {
    if (connection.state !== DB_STATE_OPEN) {
      log('cannot start next transaction: database not open');
      return;
    }
    if (connection.queue.length > 0 && !connection.inProgress) {
      connection.inProgress = true;
      connection.queue.shift().start();
    }
  });
};

const addTransaction = (connection, tx) => {
  connection.queue.push(tx);
  if (connection.state === DB_STATE_OPEN) {
    startNextTransaction(connection);
  } else {
    log('new transaction is waiting for open operation');
  }
};

const releaseAndStartNext = connection => {
  connection.inProgress = false;
  startNextTransaction(connection);
};

// ---------------------------------------------------------------------------
// Transaction (SQLitePluginTransaction)
// ---------------------------------------------------------------------------

function Transaction(connection, fn, error, success, txlock, readOnly) {
  if (typeof fn !== 'function') {
    const err = newSQLError('transaction expected a function');
    if (error) {
      error(err);
      return;
    }
    throw err;
  }
  this.connection = connection;
  this.fn = fn;
  this.error = error;
  this.success = success;
  this.txlock = txlock;
  this.readOnly = readOnly;
  this.executes = [];
  if (txlock) {
    this.queueBegin();
  }
}

Transaction.prototype.queueBegin = function () {
  this.addStatement('BEGIN', [], null, (tx, err) => {
    throw newSQLError('unable to begin transaction: ' + err.message, err.code);
  });
};

Transaction.prototype.start = function () {
  try {
    const returned = this.fn(this);
    // An async transaction function can queue statements after an await,
    // while its first batch is still running. Those used to join the
    // transaction, so COMMIT must not be sent early for it (see run()).
    this.mayQueueLater = Boolean(returned && typeof returned.then === 'function');
    this.run();
  } catch (err) {
    releaseAndStartNext(this.connection);
    if (this.error) {
      this.error(newSQLError(err));
    }
  }
};

Transaction.prototype.executeSql = function (sql, values, success, error) {
  if (this.finalized) {
    throw {
      message:
        'InvalidStateError: DOM Exception 11: This transaction is already finalized. Transactions are committed' +
        ' after its success or failure handlers are called. If you are using a Promise to handle callbacks, be aware that' +
        ' implementations following the A+ standard adhere to run-to-completion semantics and so Promise resolution occurs' +
        ' on a subsequent tick and therefore after the transaction commits.',
      code: 11,
    };
  }
  if (this.readOnly && READ_ONLY_REGEX.test(sql)) {
    this.handleStatementFailure(error, {message: 'invalid sql for a read-only transaction'});
    return;
  }
  const mysuccess = (t, r) => {
    if (success) {
      return success(t, r);
    }
  };
  const myerror = (t, e) => {
    if (error) {
      return error(e);
    }
    log('Error handler not provided: ', e);
  };
  // Only a caller's own success callback can queue more statements.
  this.addStatement(sql, values, mysuccess, myerror, Boolean(success));
};

Transaction.prototype.addStatement = function (sql, values, success, error, queuesMore = success != null) {
  const sqlStatement = typeof sql === 'string' ? sql : sql.toString();
  const params = [];
  if (values && values.constructor === Array) {
    for (let j = 0; j < values.length; j++) {
      const v = values[j];
      const t = typeof v;
      if (v === null || v === undefined || t === 'number' || t === 'string') {
        params.push(v === undefined ? null : v);
      } else if (t === 'boolean') {
        params.push(v ? 1 : 0);
      } else if (t !== 'function') {
        params.push(v.toString());
        console.warn('addStatement - parameter of type <' + t + '> converted to string using toString()');
      } else {
        const errorMsg = 'Unsupported parameter type <' + t + '> found in addStatement()';
        console.error(errorMsg);
        error(newSQLError(errorMsg));
        return;
      }
    }
  }
  this.executes.push({success, error, sql: sqlStatement, params, queuesMore});
};

Transaction.prototype.handleStatementSuccess = function (handler, response) {
  if (!handler) {
    return;
  }
  const rows = response.rows || [];
  const payload = {
    rows: {
      item: i => rows[i],
      raw: () => rows.slice(),
      length: rows.length,
    },
    rowsAffected: response.rowsAffected || 0,
    insertId: response.insertId || undefined,
  };
  handler(this, payload);
};

Transaction.prototype.handleStatementFailure = function (handler, response) {
  if (!handler) {
    throw newSQLError('a statement with no error handler failed: ' + response.message, response.code);
  }
  if (handler(this, response) !== false) {
    throw newSQLError('a statement error callback did not return false: ' + response.message, response.code);
  }
};

Transaction.prototype.run = function () {
  let txFailure = null;
  const batchExecutes = this.executes;
  this.executes = [];

  // When no statement in this batch has a success callback, nothing can queue
  // more statements, so this is the transaction's last batch: COMMIT rides in
  // the same native call instead of costing a round trip of its own. If an
  // earlier statement fails, COMMIT is not run and the transaction is rolled
  // back exactly as before.
  const foldCommit =
    this.txlock &&
    !this.finalized &&
    !this.mayQueueLater &&
    batchExecutes.length > 0 &&
    batchExecutes.every(e => !e.queuesMore);
  const commitIndex = foldCommit ? batchExecutes.length : -1;
  let commitError = null;
  if (foldCommit) {
    batchExecutes.push({success: null, error: null, sql: 'COMMIT', params: [], queuesMore: false});
  }
  let waiting = batchExecutes.length;

  const handlerFor = (index, didSucceed) => response => {
    if (index === commitIndex) {
      if (!txFailure && !didSucceed) {
        commitError = response;
      }
    } else if (!txFailure) {
      try {
        if (didSucceed) {
          this.handleStatementSuccess(batchExecutes[index].success, response);
        } else {
          this.handleStatementFailure(batchExecutes[index].error, newSQLError(response));
        }
      } catch (err) {
        let errorMsg = JSON.stringify(err);
        if (errorMsg === '{}') {
          errorMsg = err.toString();
        }
        log('warning - exception while invoking a callback: ' + errorMsg);
      }
      if (!didSucceed) {
        txFailure = newSQLError(response);
      }
    }
    if (--waiting === 0) {
      if (txFailure) {
        this.executes = [];
        this.abort(txFailure);
      } else if (foldCommit) {
        this.settleFoldedCommit(commitError);
      } else if (this.executes.length > 0) {
        this.run();
      } else {
        this.finish();
      }
    }
  };

  if (batchExecutes.length === 0) {
    // react-native-sqlite-storage always had a statement here (BEGIN, or a
    // SELECT 1 placeholder) and settled once it came back; with nothing to
    // run, settle on the next tick instead.
    nextTick(() => this.finish());
    return;
  }

  const callbacks = batchExecutes.map((request, i) => ({
    success: handlerFor(i, true),
    error: handlerFor(i, false),
  }));

  executeBatch(this.connection.native, batchExecutes).then(
    results => {
      try {
        for (let j = 0; j < results.length; j++) {
          const callback = callbacks[j];
          if (callback && callback[results[j].type]) {
            callback[results[j].type](results[j].result);
          }
        }
      } catch (err) {
        // Statement callbacks are guarded above, so this is the transaction's
        // own success/error callback throwing. The old native callback let
        // that reach the global error handler; rethrow outside the promise so
        // it still does, rather than becoming an unhandled rejection.
        setTimeout(() => {
          throw err;
        }, 0);
      }
    },
    error => {
      log('batch execution error: ', error);
    },
  );
};

// The end of finish() for a COMMIT that ran inside the last batch: the same
// callbacks in the same order, and, as when they ran as COMMIT's statement
// callbacks, an exception thrown by them is logged rather than raised.
Transaction.prototype.settleFoldedCommit = function (commitError) {
  if (!commitError && this.executes.length > 0) {
    // Statements queued from outside any callback (a timer, a promise) while
    // the batch was running. Before, they would have joined the transaction;
    // it has committed already, so they run in a follow-up transaction
    // instead of being lost, and the success callback waits for them.
    const late = this.executes;
    this.executes = [];
    this.queueBegin();
    this.executes.push(...late);
    this.run();
    return;
  }
  this.finalized = true;
  releaseAndStartNext(this.connection);
  try {
    if (commitError) {
      if (this.error) {
        this.error(newSQLError('error while trying to commit: ' + commitError.message, commitError.code));
      }
    } else if (this.success) {
      this.success();
    }
  } catch (err) {
    log('warning - exception while invoking a callback: ' + (err && err.message ? err.message : String(err)));
  }
};

Transaction.prototype.abort = function (txFailure) {
  if (this.finalized) {
    return;
  }
  const succeeded = tx => {
    releaseAndStartNext(tx.connection);
    if (tx.error) {
      tx.error(txFailure);
    }
  };
  const failed = (tx, err) => {
    releaseAndStartNext(tx.connection);
    if (tx.error) {
      tx.error(newSQLError('error while trying to roll back: ' + err.message, err.code));
    }
  };
  this.finalized = true;
  if (this.txlock) {
    this.addStatement('ROLLBACK', [], succeeded, failed);
    this.run();
  } else {
    succeeded(this);
  }
};

Transaction.prototype.finish = function () {
  if (this.finalized) {
    return;
  }
  const succeeded = tx => {
    releaseAndStartNext(tx.connection);
    if (tx.success) {
      tx.success();
    }
  };
  const failed = (tx, err) => {
    releaseAndStartNext(tx.connection);
    if (tx.error) {
      tx.error(newSQLError('error while trying to commit: ' + err.message, err.code));
    }
  };
  this.finalized = true;
  if (this.txlock) {
    this.addStatement('COMMIT', [], succeeded, failed);
    this.run();
  } else {
    succeeded(this);
  }
};

Transaction.prototype.abortFromQ = function (sqlerror) {
  if (this.error) {
    this.error(sqlerror);
  }
};

// ---------------------------------------------------------------------------
// Database (SQLitePlugin) and the factory the app imports.
// ---------------------------------------------------------------------------

function Database(openargs, openSuccess, openError) {
  if (!(openargs && openargs.name)) {
    throw newSQLError('Cannot create a SQLitePlugin db instance without a db name');
  }
  if (typeof openargs.name !== 'string') {
    throw newSQLError('sqlite plugin database name must be a string');
  }
  this.dbname = openargs.name;
  this.connection = getConnection(this.dbname);
  this.connection.opening.then(
    () => {
      if (openSuccess) {
        openSuccess(this);
      }
      const {connection} = this;
      if (connection.queue.length > 0 && !connection.inProgress) {
        startNextTransaction(connection);
      }
    },
    () => {
      if (openError) {
        openError(newSQLError('Could not open database'));
      }
    },
  );
}

Database.prototype.transaction = function (fn, error, success) {
  if (!this.connection.state) {
    if (error) {
      error(newSQLError('database not open'));
    }
    return;
  }
  addTransaction(this.connection, new Transaction(this.connection, fn, error, success, true, false));
};

Database.prototype.readTransaction = function (fn, error, success) {
  if (!this.connection.state) {
    if (error) {
      error(newSQLError('database not open'));
    }
    return;
  }
  addTransaction(this.connection, new Transaction(this.connection, fn, error, success, false, true));
};

Database.prototype.executeSql = function (statement, params, success, error) {
  const mysuccess = (t, r) => {
    if (success) {
      return success(r);
    }
  };
  const myerror = (t, e) => {
    if (error) {
      return error(e);
    }
    log('Error handler not provided: ', e);
  };
  const fn = tx => {
    tx.addStatement(statement, params, mysuccess, myerror);
  };
  addTransaction(this.connection, new Transaction(this.connection, fn, null, null, false, false));
};

const SQLite = {
  DEBUG: flag => {
    debug = !!flag;
  },
  openDatabase: (openargs, okcb, errorcb) => {
    if (!openargs) {
      return null;
    }
    const args = typeof openargs === 'string' ? {name: openargs} : openargs;
    return new Database(args, okcb, errorcb);
  },
};

// Tests only: forget open connections so each test opens its own.
export const __resetConnectionsForTests = () => {
  Object.keys(connections).forEach(name => delete connections[name]);
};

export default SQLite;
