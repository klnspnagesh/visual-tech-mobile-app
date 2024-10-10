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
        'SELECT  technician_code, COUNT(*) OVER () AS count FROM assignment WHERE work_order_id = ?',
        [presentWorkOrder?.work_order_id],
        async (_tx, result) => {
          console.log(result?.rows?.item(0), 'kubrssdfsdf');
          const count = result?.rows?.item(0)?.count;
          const techcount = result?.rows?.item(0)?.technician_code;
          console.log(count, 'kubrs', techcount);
          let assignmentsrcrds = [];
          for (let i = 0; i < result.rows.length; i++) {
            assignmentsrcrds.push(result.rows.item(i));
          }
          console.log(assignmentsrcrds, 'Alsaasal assignment data with count');
          technician.forEach((techCode, index) => {
            if (count > 0 && techCode === techcount) {
              // technician.map(it => {
              //   console.log(it, 'skjdfh');
              // Assuming 'technician' is an array of technician codes

              // if (techCode === techcount) {
              console.log(techCode, 'Technician code at indeassx', techcount);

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
                  techCode, // Assign each individual technician code
                  presentWorkOrder.interface_number,
                  presentWorkOrder.work_order_id,
                ],
                (innertx, updateResults) => {
                  if (updateResults.rowsAffected > 0) {
                    // Fetch the updated data for verification
                    innertx.executeSql(
                      'SELECT * FROM assignment WHERE work_order_id = ?',
                      [presentWorkOrder.work_order_id],
                      (_tx, tes) => {
                        let assignments = [];
                        for (let i = 0; i < tes.rows.length; i++) {
                          assignments.push(tes.rows.item(i));
                        }
                        console.log(
                          assignments,
                          'All usaspdated assignment data',
                        );
                        const dataObj = {
                          data: {
                            workOrderResponse: {
                              data: assignments,
                            },
                          },
                          success: true,
                        };
                        resolve(dataObj); // Resolve the promise with updated data
                      },
                      error => {
                        console.error('Error fetching updated record:', error);
                        reject(error);
                      },
                    );
                  }
                },
                error => {
                  console.error('Error updating record:', error);
                  reject(error);
                },
              );
              // }
              // else {
              //   technician.map(it => {
              //     console.log(it, 'line9888');
              //     tx.executeSql(
              //       'INSERT INTO assignment (assignment_id, sponsor_id, work_order_id, status, note, scheduled, scheduled_time, transaction_id, uuid_id, technician_code, interface_number) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
              //       [
              //         0, // This should ideally be a unique value or auto-generated ID
              //         presentWorkOrder.sponsor_id,
              //         presentWorkOrder.work_order_id,
              //         presentWorkOrder.status,
              //         presentWorkOrder.description,
              //         scheduled,
              //         scheduled_time,
              //         presentWorkOrder.transaction_id,
              //         'test',
              //         it,
              //         presentWorkOrder.interface_number,
              //       ],
              //       (innertx, results) => {
              //         console.log(results, 'lime08899');
              //         console.log(presentWorkOrder.work_order_id, 'line96');
              //         if (results.rowsAffected > 0) {
              //           innertx.executeSql(
              //             'SELECT * FROM assignment WHERE work_order_id=?',
              //             [presentWorkOrder.work_order_id],
              //             (_tx, tes) => {
              //               let assignments = [];
              //               for (let i = 0; i < tes.rows.length; i++) {
              //                 assignments.push(tes.rows.item(i));
              //               }
              //               console.log(
              //                 assignments,
              //                 'All assignments data line126',
              //               );
              //               const dataObj = {
              //                 data: {
              //                   workOrderResponse: {
              //                     data: assignments,
              //                   },
              //                 },
              //                 success: true,
              //               };
              //               console.log(dataObj, 'line9999999999');
              //               resolve(dataObj);
              //             },
              //             error => {
              //               console.error(
              //                 'Error selecting inserted record:',
              //                 error,
              //               );
              //               reject(error);
              //             },
              //           );
              //         } else {
              //           reject(new Error('Insert failed, no rows affected.'));
              //         }
              //       },
              //       error => {
              //         console.error('Error inserting record:', error);
              //         reject(error);
              //       },
              //     );
              //   });
              // }
            }

            // });
            else {
              // technician.map(it => {
              tx.executeSql(
                'INSERT INTO assignment ( sponsor_id, work_order_id, status, note, scheduled, scheduled_time, transaction_id, uuid_id, technician_code, interface_number) VALUES ( ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                  // 0, // This should ideally be a unique value or auto-generated ID
                  presentWorkOrder.sponsor_id,
                  presentWorkOrder.work_order_id,
                  presentWorkOrder.status,
                  presentWorkOrder.description,
                  scheduled,
                  scheduled_time,
                  presentWorkOrder.transaction_id,
                  'test',
                  techCode,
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
              // });
            }
          });
        },
        error => {
          console.error('Error checking if record exists:', error);
          reject(error);
        },
      );
    });
  });
};

export const deleteWoAssignment = async technician => {
  const {techid} = technician;

  if (!techid) {
    console.error('Technician ID is required to delete the assignment');
    return;
  }

  // return new Promise((resolve, reject) => {
  db.transaction(tx => {
    tx.executeSql(
      'DELETE FROM assignment WHERE technician_code = ?',
      [techid],
      (_, result) => {
        console.log('Rows affected:', result.rowsAffected);
        resolve(result.rowsAffected); // Returns how many rows were affected
      },
      txError => {
        console.error('Error deleting technician assignment:', txError);
        reject(txError);
      },
    );
    // });
  });
};
