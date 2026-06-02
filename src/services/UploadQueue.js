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

export const enqueueUpload = async (localUri, meta) => {
  await ensureTable();
  try {
    await exec(
      'INSERT OR IGNORE INTO pending_uploads (uuid, local_uri, meta_json, queued_at) VALUES (?, ?, ?, ?)',
      [meta.uuid_uuid, localUri, JSON.stringify(meta), new Date().toISOString()],
    );
  } catch (e) {
    console.error('[UploadQueue] enqueue error:', e);
  }
};

export const getUploadQueue = async () => {
  await ensureTable();
  try {
    const result = await exec('SELECT uuid, local_uri, meta_json FROM pending_uploads ORDER BY id ASC');
    const items = [];
    for (let i = 0; i < result.rows.length; i++) {
      const row = result.rows.item(i);
      items.push({ localUri: row.local_uri, meta: JSON.parse(row.meta_json) });
    }
    return items;
  } catch (e) {
    console.error('[UploadQueue] getUploadQueue error:', e?.message ?? e);
    return [];
  }
};

export const removeFromQueue = async (uuid) => {
  try {
    await exec('DELETE FROM pending_uploads WHERE uuid = ?', [uuid]);
  } catch (e) {
    console.error('[UploadQueue] remove error:', e);
  }
};
