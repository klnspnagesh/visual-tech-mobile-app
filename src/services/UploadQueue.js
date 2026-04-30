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

export const enqueueUpload = async (localUri, meta) => {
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
  try {
    const result = await exec('SELECT uuid, local_uri, meta_json FROM pending_uploads ORDER BY id ASC');
    const rows = result.rows.raw();
    return rows.map(row => ({
      localUri: row.local_uri,
      meta: JSON.parse(row.meta_json),
    }));
  } catch (e) {
    console.error('[UploadQueue] getUploadQueue error:', e);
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
