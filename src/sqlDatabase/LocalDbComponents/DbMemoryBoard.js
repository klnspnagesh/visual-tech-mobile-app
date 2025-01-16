import db from '../SqliteMainDb';
import {getTechnicianAync} from '../../services/TechnicianService';
import {Alert} from 'react-native';

export const localdbAllMemoryBoardData = async result => {
  console.log(result, 'linerererere');
  let item = result.data.message;
  console.log(item, 'line9898');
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
                technician_code = ?,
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
                item.technician_code,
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
                  // Alert.alert('updated success fully');
                }
              },
              (_tx, error) => {},
            );
          } else {
            // If record doesn't exist, perform insert
            tx.executeSql(
              'INSERT INTO recent_view (recent_view_id, created_date, modified_date, created_by, modified_by, sponsor_id, technician_code, view_type, reference_type, reference_id, resolve, note,work_order_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?)',
              [
                item.recent_view_id,
                item.created_date,
                item.modified_date,
                item.created_by,
                item.modified_by,
                item.sponsor_id,
                item.technician_code,
                item.view_type,
                item.reference_type,
                item.reference_id,
                item.resolve,
                item.note,
                item.work_order_id,
              ],
              (_tx, insertResults) => {
                console.log(insertResults, 'lineaksjdjashgd');
                if (insertResults.rowsAffected > 0) {
                  // Alert.alert('inserted success fully');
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
