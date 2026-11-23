import {InteractionManager} from 'react-native';
import db from './SqliteMainDb';
import {STEP_TABLE_KEYS, splitUnlinkedCompleteFormSteps} from '../utils/unlinkedFormSteps';

/**
 * HIGH   - a screen is blocked on these rows (login -> work order list).
 *          Jumps ahead of queued background work and skips the
 *          after-interactions deferral.
 * NORMAL - background sync: reference data, socket pushes, prefetches.
 */
export const WritePriority = {
  HIGH: 2,
  NORMAL: 1,
};

// Rows are packed into multi-row INSERTs instead of one statement per row:
// SQLite parses, plans and steps each statement separately. The SQLite bundled
// with op-sqlite allows 32,766 bind parameters per statement (the old system
// SQLite on Android allowed 999); 8,000 keeps each statement's memory modest.
const MAX_BIND_PARAMS = 8000;
const MAX_ROWS_PER_STATEMENT = 500;

// Log slow batches so a regression is visible without a profiler.
const SLOW_WRITE_MS = 1500;

// Every bulk write goes through this one queue. API downloads and socket pushes
// land at the same moment, and running them as overlapping transactions is how
// half a payload ends up missing from the tables.
const pending = [];
let draining = false;

// Queued or in-flight HIGH writes, and whoever is waiting on them.
let blockingCount = 0;
const blockingWaiters = [];

const releaseBlocking = () => {
  blockingCount = Math.max(0, blockingCount - 1);
  if (blockingCount === 0) {
    blockingWaiters.splice(0).forEach(resolve => resolve());
  }
};

const afterInteractions = () =>
  new Promise(resolve => {
    InteractionManager.runAfterInteractions(() => resolve());
  });

const drainQueue = async () => {
  if (draining) {
    return;
  }
  draining = true;

  try {
    while (pending.length > 0) {
      // Highest priority first, FIFO within a priority. A write already in
      // flight is never interrupted - SQLite runs one transaction at a time.
      let nextIndex = 0;
      for (let i = 1; i < pending.length; i++) {
        if (pending[i].priority > pending[nextIndex].priority) {
          nextIndex = i;
        }
      }

      const task = pending.splice(nextIndex, 1)[0];
      try {
        task.resolve(await task.run());
      } catch (error) {
        console.error(error, 'Bulk write failed');
        task.resolve(false);
      } finally {
        if (task.priority >= WritePriority.HIGH) {
          releaseBlocking();
        }
      }
    }
  } finally {
    draining = false;
  }
};

const enqueue = (run, priority) =>
  new Promise(resolve => {
    if (priority >= WritePriority.HIGH) {
      blockingCount++;
    }
    pending.push({run, priority, resolve});
    drainQueue();
  });

const MERGE_KEY_BY_TABLE = {
  contact: 'contact_id',
  note: 'note_id',
};

// SQLite has no object/array param type — the driver silently falls
// back to Object.prototype.toString() ("[object Object]") for these,
// which corrupts any JSON column. Serialize explicitly instead.
const toSqlValue = value =>
  value !== null && typeof value === 'object' ? JSON.stringify(value) : value;

// Rows in one payload do not always carry the same keys. A query built from
// objects[0] alone binds every later row against the wrong columns, so group the
// rows by their key signature and give each group its own statement.
const buildStatements = (tableName, objects) => {
  const groups = new Map();
  for (const object of objects) {
    if (!object) {
      continue;
    }
    const keys = Object.keys(object);
    if (keys.length === 0) {
      continue;
    }
    const signature = keys.join('|');
    let group = groups.get(signature);
    if (!group) {
      group = {keys, rows: []};
      groups.set(signature, group);
    }
    group.rows.push(object);
  }

  const mergeKey = MERGE_KEY_BY_TABLE[tableName];
  const statements = [];
  for (const {keys, rows} of groups.values()) {
    const columnList = keys.join(', ');
    const rowPlaceholder = `(${keys.map(() => '?').join(', ')})`;
    const rowsPerStatement = Math.max(
      1,
      Math.min(MAX_ROWS_PER_STATEMENT, Math.floor(MAX_BIND_PARAMS / keys.length)),
    );
    const isMerge = Boolean(mergeKey) && keys.includes(mergeKey);
    const insertVerb = isMerge ? 'INSERT OR IGNORE' : 'INSERT OR REPLACE';

    for (let i = 0; i < rows.length; i += rowsPerStatement) {
      const chunk = rows.slice(i, i + rowsPerStatement);
      const args = [];
      for (const row of chunk) {
        for (const key of keys) {
          args.push(toSqlValue(row[key]));
        }
      }
      const values = Array(chunk.length).fill(rowPlaceholder).join(', ');
      statements.push({
        sql: `${insertVerb} INTO ${tableName} (${columnList}) VALUES ${values}`,
        args,
      });
    }

    if (isMerge) {
      const updateKeys = keys.filter(key => key !== mergeKey);
      if (updateKeys.length === 0) {
        continue;
      }
      const setClause = updateKeys.map(key => `${key} = ?`).join(', ');
      for (const row of rows) {
        if (row[mergeKey] == null) {
          continue;
        }
        statements.push({
          sql: `UPDATE ${tableName} SET ${setClause} WHERE ${mergeKey} = ?`,
          args: [...updateKeys.map(key => toSqlValue(row[key])), row[mergeKey]],
        });
      }
    }
  }
  return statements;
};


const tableColumnsCache = new Map();
export const clearTableColumnsCache = () => tableColumnsCache.clear();

const readTableColumns = tableName =>
  new Promise(resolve => {
    db.transaction(
      tx => {
        tx.executeSql(
          `PRAGMA table_info(${tableName})`,
          [],
          (_, resultSet) => {
            const columns = new Set();
            for (let i = 0; i < resultSet.rows.length; i++) {
              columns.add(resultSet.rows.item(i).name.toLowerCase());
            }
            resolve(columns);
          },
          () => {
            resolve(null);
            return false;
          },
        );
      },
      () => resolve(null),
    );
  });

const tableColumns = async tableName => {
  // Table names come from the payload; only plain identifiers are looked up.
  if (!/^[A-Za-z0-9_]+$/.test(tableName)) {
    return null;
  }
  if (!tableColumnsCache.has(tableName)) {
    const columns = await readTableColumns(tableName);
    if (!columns || columns.size === 0) {
      return null;
    }
    tableColumnsCache.set(tableName, columns);
  }
  return tableColumnsCache.get(tableName);
};

const keepKnownColumns = (objects, columns) => {
  if (!columns) {
    return objects;
  }
  return objects.map(object => {
    if (!object) {
      return object;
    }
    const kept = {};
    for (const key of Object.keys(object)) {
      if (columns.has(key.toLowerCase())) {
        kept[key] = object[key];
      }
    }
    return kept;
  });
};

// Complete Form steps with no form linked are never stored: drop them from the
// payload and delete any copy already on the device (from before this filter).
const filterUnlinkedFormSteps = (tableName, objects) => {
  const idKey = STEP_TABLE_KEYS[tableName];
  if (!idKey || !Array.isArray(objects)) {
    return {rows: objects, deletes: []};
  }
  const {kept, dropped} = splitUnlinkedCompleteFormSteps(objects, `download ${tableName}`);
  const ids = dropped.map(row => row?.[idKey]).filter(id => id !== null && id !== undefined);
  const deletes = [];
  for (let i = 0; i < ids.length; i += MAX_BIND_PARAMS) {
    const chunk = ids.slice(i, i + MAX_BIND_PARAMS);
    deletes.push({
      sql: `DELETE FROM ${tableName} WHERE ${idKey} IN (${chunk.map(() => '?').join(', ')})`,
      args: chunk,
    });
  }
  return {rows: kept, deletes};
};

const runTransaction = (label, statements) =>
  new Promise(resolve => {
    let firstError = null;
    db.transaction(
      tx => {
        // Queue every statement synchronously. Awaiting between executeSql calls
        // lets the transaction finalize early, and everything queued after that
        // point is thrown away instead of written.
        for (const {sql, args} of statements) {
          tx.executeSql(sql, args, null, error => {
            firstError = firstError || error;
            // The driver aborts the transaction unless the statement error
            // callback returns false.
            return false;
          });
        }
      },
      error => {
        console.error(firstError || error, label, 'SQL Script Error');
        resolve(false);
      },
      () => resolve(true),
    );
  });

/**
 * Insert-or-replace a [{tableName, objects}] payload.
 * Resolves once the rows are committed, so callers can safely read them back.
 */
export const enqueueBulkUpsert = (
  tableData,
  {skipTables = [], priority = WritePriority.NORMAL} = {},
) => {
  if (!tableData) {
    return Promise.resolve(false);
  }
  const records = Array.isArray(tableData) ? tableData : [tableData];

  const run = async () => {
    // A caller holding up navigation cannot afford to wait for the interaction
    // queue to clear; background syncs can.
    if (priority < WritePriority.HIGH) {
      await afterInteractions();
    }

    const started = Date.now();
    const perTable = [];
    let rowCount = 0;

    for (const record of records) {
      if (!record) {
        continue;
      }
      const {tableName} = record;
      const {rows: objects, deletes} = filterUnlinkedFormSteps(tableName, record.objects);
      if (deletes.length > 0) {
        perTable.push({tableName, statements: deletes});
      }
      if (!tableName || !Array.isArray(objects) || objects.length === 0) {
        continue;
      }
      if (skipTables.includes(tableName)) {
        continue;
      }
      const statements = buildStatements(tableName, keepKnownColumns(objects, await tableColumns(tableName)));
      if (statements.length === 0) {
        continue;
      }
      perTable.push({tableName, statements});
      rowCount += objects.length;
    }

    if (perTable.length === 0) {
      return true;
    }

    // Fast path: the whole payload in one transaction, which is one commit
    // instead of one per table.
    const all = perTable.flatMap(({statements}) => statements);
    let allCommitted = await runTransaction(
      perTable.map(({tableName}) => tableName).join(','),
      all,
    );

    if (!allCommitted) {
      // This driver rolls the entire transaction back on a single failed
      // statement, so nothing was written above. Retry table by table to keep
      // one bad row from costing the rest of the payload, and to name the table
      // that is actually failing.
      allCommitted = true;
      for (const {tableName, statements} of perTable) {
        const committed = await runTransaction(tableName, statements);
        allCommitted = allCommitted && committed;
      }
    }

    const elapsed = Date.now() - started;
    if (elapsed > SLOW_WRITE_MS) {
      console.warn(
        `Slow bulk write: ${rowCount} rows / ${all.length} statements in ${elapsed}ms`,
      );
    }
    return allCommitted;
  };

  return enqueue(run, priority);
};

/**
 * Resolves once the HIGH priority writes have committed - the ones a screen is
 * blocked on. Background sync is deliberately not waited for, so this never
 * holds a screen behind the reference-data download.
 */
export const waitForCriticalWrites = () => {
  if (blockingCount === 0) {
    return Promise.resolve();
  }
  return new Promise(resolve => {
    blockingWaiters.push(resolve);
  });
};

/**
 * Resolves once every write queued before this call has committed. Must not be
 * awaited from inside a queued write, which would wait on itself.
 */
export const waitForQueuedWrites = () => enqueue(async () => true, WritePriority.NORMAL);

export default enqueueBulkUpsert;
