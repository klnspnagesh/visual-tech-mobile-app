import {Alert} from 'react-native';
import db from '../SqliteMainDb';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';

export const insertWOinAssignmentTable = async (
  presentWorkOrder,
  scheduled,
  scheduled_time,
  technician,
) => {
  console.log(
    presentWorkOrder,
    scheduled,
    scheduled_time,
    technician,
    'assignmente',
  );
  const techId = await getUserFromStorageAsync(Strings.TECH_ID);
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT COUNT(*) AS count FROM assignment WHERE work_order_id = ?',
        [presentWorkOrder?.work_order_id],
        async (_tx, result) => {
          const count = result.rows.item(0).count;
          console.log(count, 'kubrs');
          if (count > 0) {
            technician.map(it => {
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
                  // presentWorkOrder.technician_code,
                  it,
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
            });
          } else {
            technician.map(it => {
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
                  it,
                  presentWorkOrder.interface_number,
                ],
                (innertx, results) => {
                  console.log(results, 'lime08899');
                  console.log(presentWorkOrder.work_order_id, 'line96');
                  if (results.rowsAffected > 0) {
                    innertx.executeSql(
                      'SELECT * FROM assignment WHERE work_order_id=?',
                      [presentWorkOrder.work_order_id],
                      (_tx, tes) => {
                        let assignments = [];
                        for (let i = 0; i < tes.rows.length; i++) {
                          assignments.push(tes.rows.item(i));
                        }
                        console.log(assignments, 'All assignments data');
                        const dataObj = {
                          data: {
                            workOrderResponse: {
                              data: assignments,
                            },
                          },
                          success: true,
                        };
                        console.log(dataObj, 'line9999999999');
                        resolve(dataObj);
                      },
                      error => {
                        console.error(
                          'Error selecting inserted record:',
                          error,
                        );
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
            });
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
