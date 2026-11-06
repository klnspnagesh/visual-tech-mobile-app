import db from '../SqliteMainDb';
import Strings from '../../utils/Strings';
import { generateUuidV32 } from '../../services/Uuid';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import { useLoginDetailsStore } from '../../store/globalStore';
import { useWorkOrderListStore } from '../../screens/workorder/Store/WorkOrderListStore';
import { fetchDetails } from './DbWorkOrderoffline';
import { MathTruncStringHandler, idVariants } from '../../components/MathTruncHandler';

export const insertWOinAssignmentTable = async (
  presentWorkOrder,
  scheduled,
  scheduled_time,
  technician,
  assignment_id,
  assignmentData,
) => {
  const isConnected = await InternetConnectionCheck();
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const assignmentPromises = technician.map(async (techCode) => {
    const assignment = assignmentData?.find((item) => item?.technician_code == techCode);
    const offlineAssignmentId = await generateUuidV32();

    return new Promise((resolve, reject) => {
      db.transaction(
        (tx) => {
          tx.executeSql(
            'SELECT COUNT(*) AS count FROM assignment WHERE work_order_id = ? AND technician_code = ?',
            [presentWorkOrder.work_order_id, techCode],
            (innertx, result) => {
              const techCount = result.rows.item(0).count;

              if (techCount > 0) {
                innertx.executeSql(
                  'SELECT * FROM assignment WHERE work_order_id = ? AND technician_code = ?',
                  [presentWorkOrder.work_order_id, techCode],
                  (updatetx, selectResult) => {
                    const techAssignmentId = selectResult.rows.item(0).assignment_id;
                    updatetx.executeSql(
                      'UPDATE assignment SET sponsor_id = ?, status = ?, note = ?, scheduled = ?, scheduled_time = ?, transaction_id = ?, uuid_id = ?, interface_number = ? WHERE work_order_id = ? AND assignment_id = ?',
                      [
                        loggedInSponsor,
                        presentWorkOrder.status,
                        presentWorkOrder.description,
                        scheduled,
                        scheduled_time,
                        presentWorkOrder.transaction_id,
                        assignment?.uuid_id,
                        presentWorkOrder.interface_number,
                        presentWorkOrder.work_order_id,
                        assignment?.assignment_id || techAssignmentId,
                      ],
                      (updateinnertx, updateResults) => {
                        handlePostUpdate(updateinnertx, updateResults, techCode);
                      },
                      (error) => {
                        console.error(`Error updating assignment for ${techCode}:`, error);
                        reject(error);
                      },
                    );
                  },
                  (error) => {
                    console.error(`Error selecting assignment for update:`, error);
                    reject(error);
                  },
                );
              } else {
                const resolvedAssignmentId = isConnected ? assignment?.assignment_id : offlineAssignmentId;
                innertx.executeSql(
                  'INSERT INTO assignment (sponsor_id, status, note, scheduled, scheduled_time, transaction_id, uuid_id, technician_code, interface_number, work_order_id, assignment_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                  [
                    loggedInSponsor,
                    presentWorkOrder.status,
                    presentWorkOrder.description,
                    scheduled,
                    scheduled_time,
                    presentWorkOrder.transaction_id,
                    assignment?.uuid_id,
                    techCode,
                    presentWorkOrder.interface_number,
                    presentWorkOrder.work_order_id,
                    resolvedAssignmentId,
                  ],
                  (insertTx, insertResults) => {
                    handlePostUpdate(insertTx, insertResults, techCode);
                  },
                  (error) => {
                    console.error(`Error inserting assignment for ${techCode}:`, error);
                    reject(error);
                  },
                );
              }
            },
            (error) => {
              reject(error);
            },
          );

          function handlePostUpdate(innertx, result, techCode) {
            if (result.rowsAffected > 0) {
              const assignments = [];
              innertx.executeSql(
                'SELECT * FROM assignment WHERE work_order_id = ? AND technician_code = ?',
                [presentWorkOrder.work_order_id, techCode],
                (_tx, tes) => {
                  for (let i = 0; i < tes.rows.length; i++) {
                    assignments.push(tes.rows.item(i));
                  }
                  resolve(assignments);
                },
                (error) => {
                  console.error(`Error fetching assignment for ${techCode}:`, error);
                  reject(error);
                },
              );
            } else {
              resolve([]);
            }
          }
        },
        (error) => {
          reject(error);
        },
      );
    });
  });

  const results = await Promise.all(assignmentPromises);
  const assignmentsData = results.flat();

  return {
    data: { workOrderResponse: { data: assignmentsData } },
    success: true,
  };
};

export const insertWOinAssignmentTableOffline = async (
  presentWorkOrder,
  scheduled,
  scheduled_time,
  technician,
  assignment_id
) => {
  const isConnected = await InternetConnectionCheck();
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const assignmentsData = [];

  for (const techCode of technician) {
    const offlineAssignmentId = await generateUuidV32();
    const techAssignments = await new Promise((resolve, reject) => {
      db.transaction(
        tx => {
          tx.executeSql(
            'SELECT COUNT(*) AS count FROM assignment WHERE work_order_id IN (?, ?) AND technician_code = ?',
            [...idVariants(presentWorkOrder.work_order_id), techCode],
            (innertx, result) => {
              const techCount = result.rows.item(0).count;
              if (techCount > 0) {
                innertx.executeSql(
                  'SELECT * FROM assignment WHERE work_order_id IN (?, ?) AND technician_code = ?',
                  [...idVariants(presentWorkOrder.work_order_id), techCode],
                  (updatetx, selectResult) => {
                    const callerAssignmentBase = idVariants(assignment_id)[0];
                    let techassignmentId = selectResult.rows.item(0).assignment_id;
                    for (let i = 0; i < selectResult.rows.length; i++) {
                      const rowAssignmentId = selectResult.rows.item(i).assignment_id;
                      if (callerAssignmentBase !== null && idVariants(rowAssignmentId)[0] === callerAssignmentBase) {
                        techassignmentId = rowAssignmentId;
                        break;
                      }
                    }
                    updatetx.executeSql(
                      'UPDATE assignment SET sponsor_id = ?, status = ?, note = ?, scheduled = ?, scheduled_time = ?, transaction_id = ?, uuid_id = ?, interface_number = ? WHERE work_order_id IN (?, ?) AND assignment_id IN (?, ?)',
                      [
                        loggedInSponsor,
                        presentWorkOrder.status,
                        presentWorkOrder.description,
                        scheduled,
                        scheduled_time,
                        presentWorkOrder.transaction_id,
                        'test',
                        presentWorkOrder.interface_number,
                        ...idVariants(presentWorkOrder.work_order_id),
                        ...idVariants(techassignmentId),
                      ],
                      (updateinnertx, updateResults) => {
                        handlePostUpdate(updateinnertx, updateResults, techCode);
                      },
                      error => {
                        console.error(` Error updating assignment for ${techCode}:`, error);
                        reject(error);
                      },
                    );
                  },
                  error => {
                    console.error(` Error selecting assignment for update:`, error);
                    reject(error);
                  },
                );
              } else {
                const resolvedAssignmentId = isConnected ? assignment_id : offlineAssignmentId;
                innertx.executeSql(
                  'SELECT COUNT(*) AS count FROM assignment WHERE assignment_id = ?',
                  [resolvedAssignmentId],
                  (checkTx, checkResult) => {
                    // If assignment_id is already taken by another row, use a fresh local UUID
                    // to avoid replacing the existing technician's record
                    const insertId = checkResult.rows.item(0).count > 0 ? offlineAssignmentId : resolvedAssignmentId;
                    checkTx.executeSql(
                        'INSERT INTO assignment (sponsor_id, status, note, scheduled, scheduled_time, transaction_id, uuid_id, technician_code, interface_number, work_order_id, assignment_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                        [
                          loggedInSponsor,
                          presentWorkOrder.status,
                          presentWorkOrder.description,
                          scheduled,
                          scheduled_time,
                          presentWorkOrder.transaction_id,
                          'test',
                          techCode,
                          presentWorkOrder.interface_number,
                          presentWorkOrder.work_order_id,
                          insertId,
                        ],
                        (insertTx, insertResults) => {
                          handlePostUpdate(insertTx, insertResults, techCode);
                        },
                        error => {
                          console.error(` Error inserting assignment for ${techCode}:`, error);
                          reject(error);
                        },
                      );
                  },
                  error => {
                    console.error(` Error checking assignment_id for ${techCode}:`, error);
                    reject(error);
                  },
                );
              }
            },
            error => {
              reject(error);
            },
          );

          function handlePostUpdate(innertx, result, techCode) {
            if (result.rowsAffected > 0) {
              let assignments = [];
              innertx.executeSql(
                'SELECT * FROM assignment WHERE work_order_id IN (?, ?) AND technician_code = ?',
                [...idVariants(presentWorkOrder.work_order_id), techCode],
                (_tx, tes) => {
                  for (let i = 0; i < tes.rows.length; i++) {
                    assignments.push(tes.rows.item(i));
                  }
                  resolve(assignments);
                },
                error => {
                  console.error(` Error fetching inserted assignment for ${techCode}:`, error);
                  reject(error);
                },
              );
            } else {
              resolve([]);
            }
          }
        },
        error => {
          reject(error);
        },
      );
    });
    assignmentsData.push(...techAssignments);
  }

  return assignmentsData;
};

export const deleteWoAssignment = async (technician, woId) => {
  if (!technician) {
    return;
  }

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      // Delete the assignment based on technician_code and work_order_id
      tx.executeSql(
        'DELETE FROM assignment WHERE technician_code = ? AND work_order_id = ?',
        [technician, MathTruncStringHandler(woId)],
        (_, result) => {
          if (result.rowsAffected > 0) {
            resolve(result.rowsAffected); // Return the number of rows deleted
          } else {
            resolve(0); // No assignment found to delete
          }
        },
        txError => {
          reject(txError); // Handle error
        },
      );
    });
  });
};

export const getAssignmentById = assignmentId =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM assignment WHERE assignment_id = ?',
        [MathTruncStringHandler(assignmentId)],
        (_, results) => resolve(results.rows.length > 0 ? results.rows.item(0) : null),
        (_, error) => {
          reject(error);
          return false;
        },
      );
    });
  });

export const insertAssignments = async asigData => {
  const addAssignmentWithDetails = useWorkOrderListStore.getState().addAssignmentWithDetails;

  return new Promise((resolve, reject) => {
    const fetchPromises = [];

    db.transaction(
      tx => {
        asigData.forEach(assignment => {
          tx.executeSql(
            'INSERT OR REPLACE INTO assignment (assignment_id, sponsor_id, status, note, scheduled, scheduled_time, transaction_id, technician_code, interface_number, work_order_id, reference_id, reference_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
              assignment.assignment_id,
              assignment.sponsor_id,
              assignment.status,
              assignment.note,
              assignment.scheduled,
              assignment.scheduled_time,
              assignment.transaction_id,
              assignment.technician_code,
              assignment.interface_number,
              assignment.work_order_id,
              assignment.reference_id,
              assignment.reference_type,
            ],
            () => {
              const fetchPromise = fetchDetails(
                assignment?.work_order_id === 0 ? null : assignment?.work_order_id,
                assignment?.customer_id,
                assignment?.interface_number,
                assignment?.status || '',
                assignment?.assignment_id,
                assignment?.reference_type
              )
                .then(workorder => {
                  if (workorder) {
                    const assignmentKey = MathTruncStringHandler(workorder?.assignmentId ?? assignment?.assignment_id);
                    const alreadyInStore = !!useWorkOrderListStore.getState().assignments[assignmentKey];
                    if (!alreadyInStore) {
                      addAssignmentWithDetails(workorder);
                    }
                    return workorder;
                  }
                  return null;
                })
                .catch(err => {
                  console.error('fetchDetails failed:', err);
                  return null; // don't block Promise.all on failure
                });

              fetchPromises.push(fetchPromise);
            },
            (_, error) => {
              reject(error);
              return true; // rollback transaction
            },
          );
        });
      },
      error => {
        reject(error);
      },
      async () => {
        const results = await Promise.all(fetchPromises);
        resolve(results[0] ?? null);
      },
    );
  });
};

export const updateAssignments = async (asigData, client_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        // Ensure asigData is handled as an array
        const assignments = Array.isArray(asigData) ? asigData : [asigData];

        // Iterate over the asigData array to update each record
        assignments.forEach(assignment => {
          if (assignment?.assignment_id != null) {
            tx.executeSql(
              `DELETE FROM assignment
               WHERE assignment_id = ?
                 AND EXISTS (
                   SELECT 1 FROM assignment
                   WHERE work_order_id = ? AND technician_code = ? AND assignment_id != ?
                     AND assignment_id NOT IN (
                       SELECT client_id FROM Transactions
                       WHERE server_sync = 0 AND table_name = 'labor_status_change'
                     )
                 )`,
              [
                assignment.assignment_id,
                client_id,
                String(assignment.technician_code ?? ''),
                assignment.assignment_id,
              ],
            );
          }
          tx.executeSql(
            `UPDATE assignment
             SET
               sponsor_id = ?,
               status = ?,
               note = ?,
               scheduled = ?,
               scheduled_time = ?,
               transaction_id = ?,
               uuid_id = ?,
               technician_code = ?,
               interface_number = ?,
               work_order_id = ?,
               assignment_id = ?
             WHERE
               work_order_id = ? AND technician_code = ?
               -- Skip offline placeholder assignments (Suspend follow-up / lunch task): their id
               -- is a still-pending labor call's client_id, and that call's own sync re-keys them.
               -- Matching them too gives two rows the same assignment_id and the UPDATE fails.
               AND assignment_id NOT IN (
                 SELECT client_id FROM Transactions
                 WHERE server_sync = 0 AND table_name = 'labor_status_change'
               )`,
            [
              assignment.sponsor_id,
              assignment.status,
              assignment.note,
              assignment.scheduled,
              assignment.scheduled_time,
              assignment.transaction_id,
              assignment.uuid_id ?? 'test',
              assignment.technician_code,
              assignment.interface_number,
              assignment.work_order_id,
              assignment.assignment_id,
              client_id,
              String(assignment.technician_code ?? ''),
            ],
            () => {
              // Success callback (optional, handle as needed)
            },
            error => {
              reject(error);
            },
          );
        });
      },
      error => {
        reject(error);
      },
      () => {
        resolve();
      },
    );
  });
};

export const updateAssignmentWorkorderIdOfflineDbInteractor = async (
  server_woId,
  client_woId,
) => {
  try {
    await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `UPDATE assignment
           SET work_order_id = ?
           WHERE work_order_id = ?`,
          [server_woId, client_woId],
          (_tx, _results) => {
            resolve();
          },
          (_tx, error) => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};
