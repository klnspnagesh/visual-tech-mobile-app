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
  const techId = await getUserFromStorageAsync(Strings.TECH_ID);

  return new Promise((resolve, reject) => {
    let processedCount = 0; // Counter to track processed technicians
    let assignmentsData = []; // Store all the assignment data for all technicians

    technician.forEach((techCode, index) => {
      db.transaction(
        tx => {
          // Check if the record already exists for the technician and work order
          tx.executeSql(
            'SELECT COUNT(*) AS count FROM assignment WHERE work_order_id = ? AND technician_code = ?',
            [presentWorkOrder.work_order_id, techCode],
            (innertx, result) => {
              const techCount = result.rows.item(0).count;

              if (techCount > 0) {
                innertx.executeSql(
                  'SELECT * FROM assignment WHERE work_order_id = ? AND technician_code = ?',
                  [presentWorkOrder.work_order_id, techCode],
                  (updatetx, result) => {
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

export const deleteWoAssignment = async (technician, woId) => {
  if (!technician) {
    console.error('Technician ID is required to delete the assignment');
    return;
  }

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      // Delete the assignment based on technician_code and work_order_id
      tx.executeSql(
        'DELETE FROM assignment WHERE technician_code = ? AND work_order_id = ?',
        [technician, woId],
        (_, result) => {
          if (result.rowsAffected > 0) {
            resolve(result.rowsAffected); // Return the number of rows deleted
          } else {
            resolve(0); // No assignment found to delete
          }
        },
        txError => {
          console.error('Error deleting assignment:', txError);
          reject(txError); // Handle error
        },
      );
    });
  });
};

export const insertAssignments = async asigData => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        // Iterate over the asigData array to insert each record
        asigData.forEach(assignment => {
          tx.executeSql(
            'INSERT INTO assignment (assignment_id , sponsor_id, status, note, scheduled, scheduled_time, transaction_id, uuid_id, technician_code, interface_number, work_order_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ? , ?)',
            [
              assignment.assignment_id,
              assignment.sponsor_id,
              assignment.status,
              assignment.note,
              assignment.scheduled, // Assuming each assignment object has 'scheduled'
              assignment.scheduled_time, // Assuming each assignment object has 'scheduled_time'
              assignment.transaction_id,
              'test', // Assuming uuid_id is a fixed value 'test'
              assignment.technician_code,
              assignment.interface_number,
              assignment.work_order_id,
            ],
            () => {
              // Success callback (optional, handle as needed)
            },
            error => {
              console.error('Error inserting record:', error);
              reject(error);
            },
          );
        });
        resolve(); // Resolve promise after all inserts
      },
      error => {
        console.error('Transaction error:', error);
        reject(error);
      },
    );
  });
};



export const updateAssignments = async (asigData, client_id) => {
  console.log(asigData, "habibi");
  console.log(client_id, "habibi");
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        // Ensure asigData is handled as an array
        const assignments = Array.isArray(asigData) ? asigData : [asigData];

        // Iterate over the asigData array to update each record
        assignments.forEach((assignment) => {
          tx.executeSql(
            `UPDATE assignment 
             SET 
               assignment_id = ?, 
               sponsor_id = ?, 
               status = ?, 
               note = ?, 
               scheduled = ?, 
               scheduled_time = ?, 
               transaction_id = ?, 
               uuid_id = ?, 
               technician_code = ?, 
               interface_number = ?, 
               work_order_id = ?
             WHERE 
               work_order_id = ?`,
            [
              assignment.assignment_id,
              assignment.sponsor_id,
              assignment.status,
              assignment.note,
              assignment.scheduled, // Assuming each assignment object has 'scheduled'
              assignment.scheduled_time, // Assuming each assignment object has 'scheduled_time'
              assignment.transaction_id,
              'test', // Assuming uuid_id is a fixed value 'test'
              assignment.technician_code,
              assignment.interface_number,
              assignment.work_order_id,
              client_id, // WHERE condition
            ],
            () => {
              // Success callback (optional, handle as needed)
            },
            (error) => {
              console.error('Error updating record:', error);
              reject(error);
            }
          );
        });
        resolve(); // Resolve promise after all updates
      },
      (error) => {
        console.error('Transaction error:', error);
        reject(error);
      }
    );
  });
};