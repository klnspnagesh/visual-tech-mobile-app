import { getUserFromStorageAsync } from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import db from '../SqliteMainDb';

export const localdbAllMemoryBoardData = async result => {
  let item = result.data.message;
  const user_id = await getUserFromStorageAsync(Strings.USER_ID);
  try {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM recent_view WHERE recent_view_id = ?',
        [item.id],
        (_tx, selectResults) => {
          if (selectResults.rows.length > 0) {
            // If record exists, perform update
            tx.executeSql(
              `UPDATE recent_view SET
                created_date = ?,
                modified_date = ?,
                created_by = ?,
                modified_by = ?,
                sponsor_id = ?,
                user_id = ?,
                view_type = ?,
                reference_type = ?,
                reference_id = ?,
                resolve = ?,
                note = ?,
                recent_view_id= ?,
              WHERE id = ?`,
              [
                item.created_date,
                item.modified_date,
                item.created_by,
                item.modified_by,
                item.sponsor_id,
                user_id,
                item.view_type,
                item.reference_type,
                item.reference_id,
                item.resolve,
                item.note,
                item.id,
                item.recent_view_id,
              ],
              (_tx, updateResults) => {
                if (updateResults.rowsAffected > 0) {
                }
              },
              (_tx, error) => {},
            );
          } else {
            // If record doesn't exist, perform insert
            tx.executeSql(
              'INSERT INTO recent_view (recent_view_id, created_date, modified_date, created_by, modified_by, sponsor_id, user_id, view_type, reference_type, reference_id, resolve, note,work_order_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?)',
              [
                item.recent_view_id,
                item.created_date,
                item.modified_date,
                item.created_by,
                item.modified_by,
                item.sponsor_id,
                user_id,
                item.view_type,
                item.reference_type,
                item.reference_id,
                item.resolve,
                item.note,
                item.work_order_id,
              ],
              (_tx, insertResults) => {
                if (insertResults.rowsAffected > 0) {
                }
              },
              (_tx, error) => {},
            );
          }
        },
        (_tx, error) => {},
      );
    });
  } catch (error) {}
};
