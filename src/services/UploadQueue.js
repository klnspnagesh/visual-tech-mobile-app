import db from '../sqlDatabase/SqliteMainDb';

const exec = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        sql,
        params,
        (_, result) => resolve(result),
        (_, error) => { reject(error); return true; },
      );
    });
  });

const ensureTable = () =>
  exec(
    'CREATE TABLE IF NOT EXISTS pending_uploads(id INTEGER PRIMARY KEY AUTOINCREMENT, uuid TEXT NOT NULL UNIQUE, local_uri TEXT NOT NULL, meta_json TEXT NOT NULL, queued_at TEXT NOT NULL)',
  ).catch(() => {});

