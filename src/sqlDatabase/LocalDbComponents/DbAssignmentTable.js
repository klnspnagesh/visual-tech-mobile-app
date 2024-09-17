import {Alert} from 'react-native';
import db from '../SqliteMainDb';

export const insertWOinAssignmentTable = (
  presentWorkOrder,
  scheduled,
  scheduled_time,
) => {
  console.log(presentWorkOrder, scheduled, scheduled_time, 'assignmente');
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT COUNT(*) AS count FROM assignment WHERE work_order_id = ?',
        [presentWorkOrder?.work_order_id],
        async (_tx, result) => {
          const count = result.rows.item(0).count;

          if (count > 0) {
            tx.executeSql(
              'UPDATE assignment SET sponsor_id = ?, status = ?, note = ?, scheduled = ?, scheduled_time = ?, transaction_id = ?, uuid_id = ?, technician_code = ?, interface_number = ? WHERE work_order_id = ?',
              [
                presentWorkOrder.sponsor_id,
                presentWorkOrder.status,
                presentWorkOrder.description,
                scheduled,
                scheduled_time,
                presentWorkOrder.transaction_id,
                'test', // Assuming uuid_id is a fixed value 'test'
                presentWorkOrder.technician_code,
                presentWorkOrder.interface_number,
                presentWorkOrder.work_order_id,
              ],
              async (innertx, updateResults) => {
                if (updateResults.rowsAffected > 0) {
                  innertx.executeSql(
                    'SELECT * FROM assignment WHERE work_order_id = ?',
                    [presentWorkOrder.work_order_id],
                    (_tx, tes) => {
                      const dataObj = {
                        data: {
                          workOrderResponse: {
                            data: tes.rows.item(0),
                          },
                        },
                        success: true,
                      };
                      console.log(dataObj, 'line87867686');
                      resolve(dataObj);
                    },
                    error => {
                      console.error('Error selecting updated record:', error);
                      reject(error);
                    },
                  );
                } else {
                  reject(new Error('Update failed, no rows affected.'));
                }
              },
              error => {
                console.error('Error updating record:', error);
                reject(error);
              },
            );
          } else {
            tx.executeSql(
              'INSERT INTO assignment (assignment_id, sponsor_id, work_order_id, status, note, scheduled, scheduled_time, transaction_id, uuid_id, technician_code, interface_number) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [
                0, // This should ideally be a unique value or auto-generated ID
                presentWorkOrder.sponsor_id,
                presentWorkOrder.work_order_id,
                presentWorkOrder.status,
                presentWorkOrder.description,
                scheduled,
                scheduled_time,
                presentWorkOrder.transaction_id,
                'test',
                presentWorkOrder.technician_code,
                presentWorkOrder.interface_number,
              ],
              (innertx, results) => {
                console.log(results, 'lime08899');
                console.log(presentWorkOrder.work_order_id, 'line96');
                if (results.rowsAffected > 0) {
                  innertx.executeSql(
                    'SELECT * FROM assignment WHERE work_order_id = ?',
                    [presentWorkOrder.work_order_id],
                    (_tx, tes) => {
                      console.log(tes.rows.item(0), 'hsagdjhg');
                      const dataObj = {
                        data: {
                          workOrderResponse: {
                            data: tes.rows.item(0),
                          },
                        },
                        success: true,
                      };
                      console.log(dataObj, 'line9999999999');
                      resolve(dataObj);
                    },
                    error => {
                      console.error('Error selecting inserted record:', error);
                      reject(error);
                    },
                  );
                } else {
                  reject(new Error('Insert failed, no rows affected.'));
                }
              },
              error => {
                console.error('Error inserting record:', error);
                reject(error);
              },
            );
          }
        },
        error => {
          console.error('Error checking if record exists:', error);
          reject(error);
        },
      );
    });
  });
};
