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
    let processedCount = 0; // Counter to track processed technicians
    let assignmentsData = []; // Store all the assignment data for all technicians

    technician.forEach((techCode, index) => {
      console.log(techCode, 'techhhhhhh');
      db.transaction(
        tx => {
          // Check if the record already exists for the technician and work order
          tx.executeSql(
            'SELECT COUNT(*) AS count FROM assignment WHERE work_order_id = ? AND technician_code = ?',
            [presentWorkOrder.work_order_id, techCode],
            (innertx, result) => {
              const techCount = result.rows.item(0).count;
              console.log(techCount, 'techcountt');
              if (techCount > 0) {
                innertx.executeSql(
                  'SELECT * FROM assignment WHERE work_order_id = ? AND technician_code = ?',
                  [presentWorkOrder.work_order_id, techCode],
                  (updatetx, result) => {
                    console.log(result.rows.item(0), 'sjdfjskdh');
                    let techassignmentId = result.rows.item(0).assignment_id;
                    updatetx.executeSql(
                      'UPDATE assignment SET sponsor_id = ?, status = ?, note = ?, scheduled = ?, scheduled_time = ?, transaction_id = ?, uuid_id = ?, interface_number = ? WHERE assignment_id =?',
                      [
                        presentWorkOrder.sponsor_id,
                        presentWorkOrder.status,
                        presentWorkOrder.description,
                        scheduled,
                        scheduled_time,
                        presentWorkOrder.transaction_id,
                        'test', // Assuming uuid_id is a fixed value 'test'
                        presentWorkOrder.interface_number,
                        techassignmentId,
                        // presentWorkOrder.work_order_id,
                        // techCode, // Assign each individual technician code
                      ],
                      (updateinnertx, updateResults) => {
                        handlePostUpdate(
                          updateinnertx,
                          updateResults,
                          techCode,
                        );
                      },
                      error => {
                        console.error('Error updating record:', error);
                        reject(error);
                      },
                    );
                  },
                );
                // Update existing record
              } else {
                // Insert new record if not existing
                innertx.executeSql(
                  'INSERT INTO assignment (sponsor_id, status, note, scheduled, scheduled_time, transaction_id, uuid_id, technician_code, interface_number, work_order_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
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
                  (innertx, insertResults) => {
                    handlePostUpdate(innertx, insertResults, techCode);
                  },
                  error => {
                    console.error('Error inserting new record:', error);
                    reject(error);
                  },
                );
              }
            },
            error => {
              console.error('Error checking for existing record:', error);
              reject(error);
            },
          );

          function handlePostUpdate(innertx, result, techCode) {
            if (result.rowsAffected > 0) {
              let assignments = [];
              innertx.executeSql(
                'SELECT * FROM assignment WHERE work_order_id = ? AND technician_code = ?',
                [presentWorkOrder.work_order_id, techCode],
                (_tx, tes) => {
                  for (let i = 0; i < tes.rows.length; i++) {
                    assignments.push(tes.rows.item(i));
                  }

                  assignmentsData = assignmentsData.concat(assignments); // Append to the final array

                  // Increment the counter and check if all are done
                  processedCount++;
                  if (processedCount === technician.length) {
                    const dataObj = {
                      data: {
                        workOrderResponse: {
                          data: assignmentsData,
                        },
                      },
                      success: true,
                    };
                    console.log(dataObj, 'asjdhkj');
                    resolve(dataObj); // Resolve the promise when all are done
                  }
                },
                error => {
                  console.error('Error fetching updated record:', error);
                  reject(error);
                },
              );
            }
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

// export const deleteWoAssignment = async technician => {

//   const {techid} = technician;

//   if (!techid) {
//     console.error('Technician ID is required to delete the assignment');
//     return;
//   }

//   // return new Promise((resolve, reject) => {
//   db.transaction(tx => {
//     tx.executeSql(
//       'DELETE FROM assignment WHERE technician_code = ?',
//       [techid],
//       (_, result) => {
//         console.log('Rows affected:', result.rowsAffected);
//         resolve(result.rowsAffected); // Returns how many rows were affected
//       },
//       txError => {
//         console.error('Error deleting technician assignment:', txError);
//         reject(txError);
//       },
//     );
//     // });
//   });
// };

export const deleteWoAssignment = async (technician, woId) => {
  // const {techid} = technician;
  console.log(technician, 'linetechnidai', woId);
  if (!technician) {
    console.error('Technician ID is required to delete the assignment');
    return;
  }
  db.transaction(tx => {
    // Delete the assignment based on technician_id and work_order_id
    tx.executeSql(
      'DELETE FROM assignment WHERE technician_code = ? AND work_order_id = ?',
      [technician, woId], // Correctly pass parameters as an array
      (_, result) => {
        console.log('Rows affected:', result.rowsAffected); // Check how many rows were deleted
        if (result.rowsAffected > 0) {
          console.log('Assignment deleted successfully.');
          Alert.alert('deleted successfully');
          resolve(result.rowsAffected); // Return the number of rows deleted
        } else {
          console.log('No assignment found for the technician and work order.');
          resolve(0); // No assignment found to delete
        }
      },
      txError => {
        console.error('Error deleting assignment:', txError);
        reject(txError); // Handle error
      },
    );
  });

  // Start a transaction to first select and then delete the assignment
  // db.transaction(tx => {
  //   // First, select the assignment based on technician_id
  //   tx.executeSql(
  //     'DELETE FROM assignment WHERE technician_code = ? AND work_order_id = ?'[
  //       (techid, woId)
  //     ],
  //     (_, result) => {
  //       if (result.rows.length > 0) {
  //         // Log all matching assignments before deletion
  //         for (let i = 0; i < result.rows.length; i++) {
  //           const assignment = result.rows.item(i); // Get each assignment
  //           console.log('Assignment to be deleted:', assignment); // Log complete assignment data
  //         }
  //       } else {
  //         console.log('No assignment found for the technician');
  //         resolve(0); // No assignment found
  //       }
  //     },
  //     txError => {
  //       console.error('Error selecting technician assignment:', txError);
  //       reject(txError);
  //     },
  //   );
  // });
};
