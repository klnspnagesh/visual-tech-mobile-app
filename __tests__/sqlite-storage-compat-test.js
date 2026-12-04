/* eslint-env jest */
/* global BigInt */

// src/sqlDatabase/SqliteStorageCompat.js keeps react-native-sqlite-storage's
// API and behaviour on top of op-sqlite. op-sqlite is replaced here by a real
// SQLite (node:sqlite) that binds numbers the way the patched op-sqlite does
// (patches/@op-engineering+op-sqlite+19.0.5.patch): whole numbers are bound as
// int64 on both platforms, every other number as a double. node:sqlite binds a
// JS number as a double and a BigInt as an int64, so whole numbers are handed
// over as BigInts.
//
// node:sqlite needs Node 22.13+, or --experimental-sqlite before that:
//   NODE_OPTIONS=--experimental-sqlite npx jest sqlite-storage-compat

let sqlite = null;
try {
  sqlite = require('node:sqlite');
} catch {
  sqlite = null;
}

const mockState = { database: null, opened: [], failOpen: false, useExecuteMany: true, nativeCalls: 0 };

const mockToNativeParam = value => {
  if (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    Math.abs(value) < 2 ** 63
  ) {
    return BigInt(value);
  }
  return value;
};

// op-sqlite's execute(): rows as objects, rowsAffected from sqlite3_changes,
// insertId when a row changed, and errors in op-sqlite's message format.
const mockExecute = async (sql, params = []) => {
  const db = mockState.database;
  let rows;
  try {
    rows = db.prepare(sql).all(...params.map(mockToNativeParam));
  } catch (e) {
    const code = (e.errcode ?? 1) % 256;
    const error = new Error(
      `[op-sqlite] error executing statement: ${e.message} (code ${code}, extended code ${e.errcode ?? 1})`,
    );
    error.code = code;
    throw error;
  }
  const { changes, id } = db.prepare('SELECT changes() AS changes, last_insert_rowid() AS id').get();
  const res = {
    rows: rows.map(row => {
      const plain = {};
      for (const key of Object.keys(row)) {
        const value = row[key];
        plain[key] = value instanceof Uint8Array ? value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength) : value;
      }
      return plain;
    }),
    rowsAffected: changes,
  };
  if (changes > 0 && id !== 0) {
    res.insertId = id;
  }
  return res;
};

// The VTM patch's executeMany(): the statements in order in one native call,
// stopping at the first failure, resolving with { results, error? }.
const mockExecuteMany = async commands => {
  const results = [];
  for (const [sql, params] of commands) {
    try {
      results.push(await mockExecute(sql, params));
    } catch (error) {
      return { results, error };
    }
  }
  return { results };
};

jest.mock('@op-engineering/op-sqlite', () => ({
  open: jest.fn(options => {
    if (mockState.failOpen) {
      throw new Error('[op-sqlite] could not open database: unable to open database file (code 14, extended code 14)');
    }
    mockState.opened.push(options);
    const connection = {
      execute: (sql, params) => {
        mockState.nativeCalls++;
        return mockExecute(sql, params);
      },
    };
    if (mockState.useExecuteMany) {
      connection.executeMany = commands => {
        mockState.nativeCalls++;
        return mockExecuteMany(commands);
      };
    }
    return connection;
  }),
}));

const { Platform } = require('react-native');
const RNFS = require('react-native-fs');
const {
  default: SQLite,
  __resetConnectionsForTests,
  javaDoubleToString,
  androidRawQueryArg,
} = require('../src/sqlDatabase/SqliteStorageCompat');

const describeWithSqlite = sqlite ? describe : describe.skip;

let dbCount = 0;
const openDb = () => SQLite.openDatabase({ name: `test-${++dbCount}.db`, location: 'default' });

// One transaction as a promise: resolves with what the statements' success
// callbacks collected, rejects with the transaction's error.
const runTx = (db, fn, method = 'transaction') =>
  new Promise((resolve, reject) => {
    const collected = [];
    db[method](tx => fn(tx, collected), reject, () => resolve(collected));
  });

const exec = (db, sql, params = []) =>
  new Promise((resolve, reject) => db.executeSql(sql, params, resolve, reject));

const setPlatform = os => {
  Platform.OS = os;
};

// Every behaviour holds both with the patched op-sqlite (one executeMany call
// per batch) and without it (one execute call per statement).
describeWithSqlite.each([
  ['batched through executeMany', true],
  ['one execute per statement', false],
])('SqliteStorageCompat (react-native-sqlite-storage API on op-sqlite), %s', (mode, useExecuteMany) => {
  beforeEach(() => {
    mockState.useExecuteMany = useExecuteMany;
    mockState.nativeCalls = 0;
    mockState.database = new sqlite.DatabaseSync(':memory:');
    mockState.opened = [];
    mockState.failOpen = false;
    __resetConnectionsForTests();
    setPlatform('ios');
    RNFS.LibraryDirectoryPath = '/app/Library';
    RNFS.exists.mockImplementation(() => Promise.resolve(false));
    RNFS.mkdir.mockClear();
  });

  afterAll(() => setPlatform('ios'));

  describe('database file location (existing data must survive the update)', () => {
    test('iOS opens Library/LocalDatabase, creating it excluded from iCloud backup', async () => {
      const db = openDb();
      await exec(db, 'SELECT 1');
      expect(mockState.opened[0]).toEqual({ name: `test-${dbCount}.db`, location: '/app/Library/LocalDatabase' });
      expect(RNFS.mkdir).toHaveBeenCalledWith('/app/Library/LocalDatabase', { NSURLIsExcludedFromBackupKey: true });
    });

    test('iOS keeps using Library when the old library had fallen back to it', async () => {
      const name = `test-${dbCount + 1}.db`;
      RNFS.exists.mockImplementation(path => Promise.resolve(path === `/app/Library/${name}`));
      await exec(openDb(), 'SELECT 1');
      expect(mockState.opened[0]).toEqual({ name, location: '/app/Library' });
      expect(RNFS.mkdir).not.toHaveBeenCalled();
    });

    test('Android opens op-sqlite default, the databases folder react-native-sqlite-storage used', async () => {
      setPlatform('android');
      await exec(openDb(), 'SELECT 1');
      expect(mockState.opened[0]).toEqual({ name: `test-${dbCount}.db` });
    });

    test('two handles on one name share a single connection and queue, in order', async () => {
      const name = `shared-${++dbCount}.db`;
      const first = SQLite.openDatabase({ name, location: 'default' });
      const second = SQLite.openDatabase({ name, location: 'default' });
      await exec(first, 'CREATE TABLE log (n INTEGER)');
      const order = [];
      await Promise.all([
        runTx(first, tx => tx.executeSql('INSERT INTO log VALUES (1)', [], () => order.push(1))),
        runTx(second, tx => tx.executeSql('INSERT INTO log VALUES (2)', [], () => order.push(2))),
        runTx(first, tx => tx.executeSql('INSERT INTO log VALUES (3)', [], () => order.push(3))),
      ]);
      expect(mockState.opened).toHaveLength(1);
      expect(order).toEqual([1, 2, 3]);
    });
  });

  describe('number binding: whole numbers land in TEXT columns as "N" on both platforms', () => {
    const setup = async db =>
      exec(db, 'CREATE TABLE wo (id_text TEXT, id_int INTEGER, flag, note TEXT)');

    test('iOS: whole numbers (beyond 32 bits too) land in TEXT columns as "N", never "N.0"', async () => {
      const db = openDb();
      await setup(db);
      await exec(db, 'INSERT INTO wo VALUES (?, ?, ?, ?)', [401678, 401678, true, null]);
      await exec(db, 'INSERT INTO wo VALUES (?, ?, ?, ?)', [1732000000000, 1732000000000, false, null]);
      const [res, big, fraction] = await runTx(db, (tx, out) => {
        tx.executeSql('SELECT * FROM wo WHERE id_text = ?', [401678], (t, r) => out.push(r));
        tx.executeSql('SELECT id_text FROM wo WHERE id_text = ?', ['1732000000000'], (t, r) => out.push(r));
        tx.executeSql('SELECT CAST(? AS TEXT) AS d', [1.5], (t, r) => out.push(r));
      });
      expect(res.rows.item(0)).toEqual({ id_text: '401678', id_int: 401678, flag: 1, note: null });
      expect(big.rows.item(0)).toEqual({ id_text: '1732000000000' });
      expect(fraction.rows.item(0)).toEqual({ d: '1.5' });
    });

    test('Android: whole numbers (beyond 32 bits too) land in TEXT columns as "N", as before', async () => {
      setPlatform('android');
      const db = openDb();
      await setup(db);
      await exec(db, 'INSERT INTO wo VALUES (?, ?, ?, ?)', [401678, 1732000000000, false, 'x']);
      const [res] = await runTx(db, (tx, out) =>
        tx.executeSql('SELECT * FROM wo WHERE id_text = ?', [401678], (t, r) => out.push(r)),
      );
      expect(res.rows.item(0)).toEqual({ id_text: '401678', id_int: 1732000000000, flag: 0, note: 'x' });
    });

    test('Android: SELECT parameters are bound as strings and null as "", as rawQuery did', async () => {
      setPlatform('android');
      const [res] = await runTx(openDb(), (tx, out) =>
        tx.executeSql('SELECT ? AS n, typeof(?) AS t, ? AS d, ? AS z', [5, 5, 1.5, null], (t, r) => out.push(r)),
      );
      expect(res.rows.item(0)).toEqual({ n: '5', t: 'text', d: '1.5', z: '' });
    });

    test('iOS: SELECT parameters keep their types, whole numbers as integers', async () => {
      const [res] = await runTx(openDb(), (tx, out) =>
        tx.executeSql(
          'SELECT typeof(?) AS n, typeof(?) AS d, typeof(?) AS s, typeof(?) AS z',
          [5, 1.5, 'a', null],
          (t, r) => out.push(r),
        ),
      );
      expect(res.rows.item(0)).toEqual({ n: 'integer', d: 'real', s: 'text', z: 'null' });
    });
  });

  describe('result sets', () => {
    test('rows.item / rows.length / rows.raw, insertId and rowsAffected', async () => {
      const db = openDb();
      await exec(db, 'CREATE TABLE t (id INTEGER PRIMARY KEY, name TEXT)');
      const [insert, update, select] = await runTx(db, (tx, out) => {
        tx.executeSql('INSERT INTO t (name) VALUES (?)', ['a'], (t, r) => out.push(r));
        tx.executeSql('UPDATE t SET name = ? WHERE id = ?', ['b', 1], (t, r) => out.push(r));
        tx.executeSql('SELECT * FROM t', [], (t, r) => out.push(r));
      });
      expect(insert.insertId).toBe(1);
      expect(insert.rowsAffected).toBe(1);
      expect(update.rowsAffected).toBe(1);
      expect(select.rows.length).toBe(1);
      expect(select.rows.item(0)).toEqual({ id: 1, name: 'b' });
      expect(select.rows.raw()).toEqual([{ id: 1, name: 'b' }]);
      expect(select.rowsAffected).toBe(0);
    });

    test('a multi-row INSERT reports rowsAffected 1 on Android and the row count on iOS', async () => {
      for (const [os, expected] of [['android', 1], ['ios', 3]]) {
        setPlatform(os);
        const db = openDb();
        await exec(db, `CREATE TABLE t_${os} (n INTEGER)`);
        const res = await exec(db, `INSERT INTO t_${os} VALUES (1), (2), (3)`);
        expect(res.rowsAffected).toBe(expected);
      }
    });

    test('an INSERT OR IGNORE that adds nothing has no insertId', async () => {
      setPlatform('android');
      const db = openDb();
      await exec(db, 'CREATE TABLE t (id INTEGER PRIMARY KEY)');
      await exec(db, 'INSERT INTO t VALUES (7)');
      const res = await exec(db, 'INSERT OR IGNORE INTO t VALUES (7)');
      expect(res.rowsAffected).toBe(0);
      expect(res.insertId).toBeUndefined();
    });

    test('BLOB columns come back as base64 strings', async () => {
      const res = await exec(openDb(), "SELECT X'48656C6C6F' AS b");
      expect(res.rows.item(0).b).toBe('SGVsbG8=');
    });
  });

  describe('transactions', () => {
    test('a batch is one native call with executeMany, one per statement without it', async () => {
      const db = openDb();
      await exec(db, 'CREATE TABLE t (n INTEGER)');
      mockState.nativeCalls = 0;
      await runTx(db, tx => {
        for (let i = 0; i < 50; i++) {
          tx.executeSql('INSERT INTO t VALUES (?)', [i]);
        }
      });
      // BEGIN + 50 inserts + COMMIT. With no success callback to queue more,
      // COMMIT rides in the same batch.
      expect(mockState.nativeCalls).toBe(useExecuteMany ? 1 : 52);
      const res = await exec(db, 'SELECT COUNT(*) AS c FROM t');
      expect(res.rows.item(0).c).toBe(50);
    });

    test('mid-batch failure: earlier statements report success, the failing one its error, later ones nothing', async () => {
      const db = openDb();
      await exec(db, 'CREATE TABLE t (n INTEGER UNIQUE)');
      const events = [];
      const txError = await runTx(db, tx => {
        tx.executeSql('INSERT INTO t VALUES (1)', [], () => events.push('first ok'), () => events.push('first error'));
        tx.executeSql('INSERT INTO t VALUES (2)', [], () => events.push('second ok'), () => events.push('second error'));
        tx.executeSql(
          'INSERT INTO t VALUES (1)',
          [],
          () => events.push('third ok'),
          e => {
            events.push(`third error: ${e.message}`);
            return false;
          },
        );
        tx.executeSql('INSERT INTO t VALUES (4)', [], () => events.push('fourth ok'), () => events.push('fourth error'));
      }).then(
        () => null,
        e => e,
      );
      expect(events).toEqual(['first ok', 'second ok', 'third error: UNIQUE constraint failed: t.n']);
      expect(txError).not.toBeNull();
      const res = await exec(db, 'SELECT COUNT(*) AS c FROM t');
      expect(res.rows.item(0).c).toBe(0);
    });

    test('a transaction whose statements have success callbacks commits in its own batch', async () => {
      const db = openDb();
      await exec(db, 'CREATE TABLE t (n INTEGER)');
      mockState.nativeCalls = 0;
      const seen = await runTx(db, (tx, collected) => {
        tx.executeSql('INSERT INTO t VALUES (1)', [], () => collected.push('one'));
        tx.executeSql('INSERT INTO t VALUES (2)');
      });
      expect(seen).toEqual(['one']);
      expect(mockState.nativeCalls).toBe(useExecuteMany ? 2 : 4);
    });

    test('an async transaction function: statements queued after an await still commit', async () => {
      const db = openDb();
      await exec(db, 'CREATE TABLE t (n INTEGER)');
      await runTx(db, async tx => {
        tx.executeSql('INSERT INTO t VALUES (1)');
        await Promise.resolve();
        tx.executeSql('INSERT INTO t VALUES (2)');
      });
      const res = await exec(db, 'SELECT n FROM t ORDER BY n');
      expect(res.rows.raw()).toEqual([{ n: 1 }, { n: 2 }]);
    });

    test('a statement queued from a timer while the last batch runs is not lost', async () => {
      const db = openDb();
      await exec(db, 'CREATE TABLE t (n INTEGER)');
      await runTx(db, tx => {
        tx.executeSql('INSERT INTO t VALUES (1)');
        // Queued after the (non-async) transaction function returned, while
        // its batch is still running.
        Promise.resolve().then(() => tx.executeSql('INSERT INTO t VALUES (2)'));
      });
      const res = await exec(db, 'SELECT n FROM t ORDER BY n');
      expect(res.rows.raw()).toEqual([{ n: 1 }, { n: 2 }]);
    });

    test('a failing COMMIT reports the same error whether or not it rode in the last batch', async () => {
      const db = openDb();
      await exec(db, 'PRAGMA foreign_keys = ON');
      await exec(db, 'CREATE TABLE parent (id INTEGER PRIMARY KEY)');
      await exec(db, 'CREATE TABLE child (pid INTEGER REFERENCES parent(id) DEFERRABLE INITIALLY DEFERRED)');
      const commitFailure = fn =>
        runTx(db, fn).then(
          () => 'committed',
          e => e.message,
        );
      // Folded: no success callback, so COMMIT is in the batch.
      const folded = await commitFailure(tx => tx.executeSql('INSERT INTO child VALUES (99)'));
      await exec(db, 'ROLLBACK');
      // Not folded: the success callback could queue more, so COMMIT runs alone.
      const separate = await commitFailure(tx => tx.executeSql('INSERT INTO child VALUES (99)', [], () => {}));
      await exec(db, 'ROLLBACK');
      expect(folded).toMatch(/^error while trying to commit: .*FOREIGN KEY constraint failed/);
      expect(separate).toBe(folded);
      const res = await exec(db, 'SELECT COUNT(*) AS c FROM child');
      expect(res.rows.item(0).c).toBe(0);
    });

    test('statements queued from a success callback join the transaction, then it commits', async () => {
      const db = openDb();
      await exec(db, 'CREATE TABLE t (n INTEGER)');
      await runTx(db, tx =>
        tx.executeSql('INSERT INTO t VALUES (1)', [], t =>
          t.executeSql('INSERT INTO t VALUES (2)', [], t2 => t2.executeSql('INSERT INTO t VALUES (3)')),
        ),
      );
      const res = await exec(db, 'SELECT COUNT(*) AS c FROM t');
      expect(res.rows.item(0).c).toBe(3);
    });

    test('a failing statement rolls back the whole transaction, even if its error callback returns false', async () => {
      const db = openDb();
      await exec(db, 'CREATE TABLE t (n INTEGER UNIQUE)');
      const statementErrors = [];
      const txError = await runTx(db, tx => {
        tx.executeSql('INSERT INTO t VALUES (1)');
        tx.executeSql('INSERT INTO t VALUES (1)', [], null, (...args) => {
          statementErrors.push(args);
          return false;
        });
      }).catch(e => e);
      expect(statementErrors).toHaveLength(1);
      expect(statementErrors[0]).toHaveLength(1); // (error) only, no tx
      expect(statementErrors[0][0].message).toBe('UNIQUE constraint failed: t.n');
      expect(statementErrors[0][0].code).toBe(6); // WebSQL CONSTRAINT_ERR, as on iOS
      expect(txError.message).toBe('UNIQUE constraint failed: t.n');
      const res = await exec(db, 'SELECT COUNT(*) AS c FROM t');
      expect(res.rows.item(0).c).toBe(0);
    });

    test('Android statement errors carry no WebSQL code, as before', async () => {
      setPlatform('android');
      const error = await exec(openDb(), 'SELECT * FROM missing').catch(e => e);
      expect(error.message).toBe('no such table: missing');
      expect(error.code).toBe(0);
    });

    test('the transaction after a failed one still runs', async () => {
      const db = openDb();
      await exec(db, 'CREATE TABLE t (n INTEGER)');
      await runTx(db, tx => tx.executeSql('INSERT INTO nope VALUES (1)')).catch(() => {});
      await runTx(db, tx => tx.executeSql('INSERT INTO t VALUES (1)'));
      const res = await exec(db, 'SELECT COUNT(*) AS c FROM t');
      expect(res.rows.item(0).c).toBe(1);
    });

    test('an exception inside a statement callback is swallowed and the transaction commits', async () => {
      const db = openDb();
      await exec(db, 'CREATE TABLE t (n INTEGER)');
      await runTx(db, tx =>
        tx.executeSql('INSERT INTO t VALUES (1)', [], () => {
          throw new Error('bug in a callback');
        }),
      );
      const res = await exec(db, 'SELECT COUNT(*) AS c FROM t');
      expect(res.rows.item(0).c).toBe(1);
    });

    test('readTransaction refuses writes', async () => {
      const db = openDb();
      await exec(db, 'CREATE TABLE t (n INTEGER)');
      const seen = [];
      // On this one path react-native-sqlite-storage called the statement's
      // error callback with (tx, error) rather than (error); kept as it was.
      const error = await runTx(
        db,
        tx => tx.executeSql('DELETE FROM t', [], null, (t, e) => seen.push(e.message)),
        'readTransaction',
      ).catch(e => e);
      expect(seen).toEqual(['invalid sql for a read-only transaction']);
      expect(error.message).toMatch(/invalid sql for a read-only transaction/);
    });

    test('executeSql on a finished transaction throws InvalidStateError', async () => {
      const db = openDb();
      let saved;
      await runTx(db, tx => {
        saved = tx;
        tx.executeSql('SELECT 1');
      });
      expect(() => saved.executeSql('SELECT 1')).toThrow();
      try {
        saved.executeSql('SELECT 1');
      } catch (e) {
        expect(e.code).toBe(11);
      }
    });

    test('an empty readTransaction still calls its success callback', async () => {
      await expect(runTx(openDb(), () => {}, 'readTransaction')).resolves.toEqual([]);
    });
  });

  describe('open failure', () => {
    test('queued work fails with "Invalid database handle", later work with "database not open"', async () => {
      mockState.failOpen = true;
      const openErrors = [];
      const db = SQLite.openDatabase({ name: `broken-${++dbCount}.db`, location: 'default' }, null, e =>
        openErrors.push(e.message),
      );
      const queued = await runTx(db, tx => tx.executeSql('SELECT 1')).catch(e => e);
      expect(queued.message).toBe('Invalid database handle');
      expect(openErrors).toEqual(['Could not open database']);
      const later = await runTx(db, tx => tx.executeSql('SELECT 1')).catch(e => e);
      expect(later.message).toBe('database not open');
    });
  });
});

describe('Android rawQuery string conversion', () => {
  test.each([
    [401678, '401678'],
    [-3, '-3'],
    [2 ** 60, '1152921504606846976'],
    [1.5, '1.5'],
    [0.001, '0.001'],
    [0.0001, '1.0E-4'],
    [12345678.5, '1.23456785E7'],
    [null, ''],
    [undefined, ''],
    ['WO-1', 'WO-1'],
  ])('%p -> %p', (value, expected) => {
    expect(androidRawQueryArg(value)).toBe(expected);
  });

  test('javaDoubleToString matches java.lang.Double.toString for non-integers', () => {
    expect(javaDoubleToString(1e21 + 0.5)).toBe('1.0E21');
    expect(javaDoubleToString(-2.5e-7)).toBe('-2.5E-7');
    expect(javaDoubleToString(NaN)).toBe('NaN');
  });
});
