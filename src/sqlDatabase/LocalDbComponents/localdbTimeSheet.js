import moment from 'moment';
import db from '../SqliteMainDb';
import { getTimeSheetService } from '../../services/StatusChangeService';
import { MathTruncStringHandler } from '../../components/MathTruncHandler';
import { tableName as transactionTables } from '../../utils/constants';

// Matches the "HH:MM:SS" shape the server already fills in for total_time online.
const formatDurationHHMMSS = (startTime, endTime) => {
  const totalSeconds = Math.max(0, moment(endTime).diff(moment(startTime), 'seconds'));
  const pad = n => String(n).padStart(2, '0');
  return `${pad(Math.floor(totalSeconds / 3600))}:${pad(Math.floor((totalSeconds % 3600) / 60))}:${pad(totalSeconds % 60)}`;
};

export const localdbTimeSheet = async (woId) => {
  // Alert.alert('entered')
  const allRecords = await getTimeSheetService(woId);
  //  if (!allRecords) return;
  try {
    // Handle timesheet table
    if (allRecords?.timesheet?.objects) {
      allRecords.timesheet.objects.forEach(async (item) => {
        await insertOrUpdateTimeSheetFromStatusChange(item, 'timesheet');
      });
    }

    // Handle activity_line table
    if (allRecords?.activity_line?.objects) {
      allRecords.activity_line.objects.forEach(async (item) => {
        await insertOrUpdateTimeSheetFromStatusChange(item, 'activity_line');
      });
    }
  } catch (error) {
    console.error('Error in localdbTimeSheet:', error);
  }
};

export const resyncActivityLinesForWorkOrder = async (woId) => {
  const allRecords = await getTimeSheetService(woId);
  for (const item of allRecords?.activity_line?.objects ?? []) {
    await upsertTimeSheet({ activity_line: item });
  }
  await deleteUnmatchedOfflineActivityLines(woId);
};


const deleteUnmatchedOfflineActivityLines = (woId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM activity_line
         WHERE work_order_id = ?
           AND length(CAST(workflow_activity_id AS TEXT)) >= 20
           AND NOT EXISTS (
             SELECT 1 FROM Transactions
             WHERE server_sync = 0 AND table_name IN (?, ?, ?)
           )`,
        [
          MathTruncStringHandler(woId),
          transactionTables.labor_status_change,
          transactionTables.workflow_complete,
          transactionTables.workorder_workflow_Delete,
        ],
        (_, result) => resolve(result.rowsAffected),
        (error) => {
          reject(error);
          return false;
        }
      );
    });
  });
};


export const getWorkOrderIdForWorkflowActivity = (workOrderWorkflowId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT work_order_id FROM activity_line WHERE work_order_workflow_id = ? LIMIT 1',
        [MathTruncStringHandler(workOrderWorkflowId)],
        (_, results) => resolve(results.rows.length > 0 ? results.rows.item(0).work_order_id : null),
        (error) => {
          reject(error);
          return false;
        }
      );
    });
  });
};

export const insertOrUpdateTimeSheetFromStatusChange = async (item, tableName = 'activity_line') => {
  const primaryKey = tableName === 'activity_line' ? 'workflow_activity_id' : 'work_order_timesheet_id';
  const primaryKeyValue = item[primaryKey];

  if (!primaryKeyValue) return;

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      if (tableName === 'timesheet') {
        // timesheet: no is_started_workflow field
        tx.executeSql(
          `
          INSERT INTO timesheet (
            work_order_timesheet_id,
            assignment_id,
            work_order_id,
            sponsor_id,
            start_time,
            end_time,
            created_date,
            manual_start_time,
            manual_end_time,
            status,
            technician_code,
            reference_id,
            reference_type,
            uuid_id,
            is_departed
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(work_order_timesheet_id)
          DO UPDATE SET
            assignment_id         = excluded.assignment_id,
            work_order_id         = excluded.work_order_id,
            sponsor_id            = excluded.sponsor_id,
            start_time            = excluded.start_time,
            end_time              = excluded.end_time,
            created_date          = excluded.created_date,
            manual_start_time     = excluded.manual_start_time,
            manual_end_time       = excluded.manual_end_time,
            status                = excluded.status,
            technician_code       = excluded.technician_code,
            reference_id          = excluded.reference_id,
            reference_type        = excluded.reference_type,
            uuid_id               = excluded.uuid_id,
            is_departed           = excluded.is_departed
          `,
          [
            item.work_order_timesheet_id,
            Number(item.assignment_id),
            item.work_order_id,
            item.sponsor_id,
            item.start_time,
            item.end_time,
            item.created_date,
            item.manual_start_time ?? null,
            item.manual_end_time ?? null,
            item.status || item.timesheet_status,
            item.technician_code,
            item.reference_id,
            item.reference_type,
            item.uuid_id,
            String(item.is_departed ?? '0'),
          ],
          (_, result) => {
            resolve(result.rowsAffected);
          },
          (error) => {
            reject(error);
            return false;
          }
        );
      } else if (tableName === 'activity_line') {
        if (item.work_order_id == null || item.sponsor_id == null) {
          console.warn('Skipping activity_line upsert — missing work_order_id/sponsor_id:', item);
          resolve(0);
          return;
        }

        tx.executeSql(
          `SELECT MAX(local_seq) as maxSeq FROM activity_line`,
          [],
          (_, seqResult) => {
            const maxSeq = seqResult.rows.length > 0 ? (seqResult.rows.item(0).maxSeq || 0) : 0;
            const localSeq = Math.max(Date.now(), maxSeq + 1);
            tx.executeSql(
              `
              INSERT INTO activity_line (
                workflow_activity_id,
                work_order_workflow_id,
                work_order_id,
                sponsor_id,
                start_time,
                end_time,
                status,
                total_time,
                assignment_id,
                work_order_timesheet_id,
                is_started_workflow,
                activity_id,
                technician_code,
                is_manual,
                local_seq
              )
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(workflow_activity_id)
              DO UPDATE SET
                work_order_workflow_id    = excluded.work_order_workflow_id,
                work_order_id             = excluded.work_order_id,
                sponsor_id                = excluded.sponsor_id,
                start_time                = excluded.start_time,
                end_time                  = excluded.end_time,
                status                    = excluded.status,
                total_time                = excluded.total_time,
                assignment_id             = excluded.assignment_id,
                work_order_timesheet_id   = excluded.work_order_timesheet_id,
                is_started_workflow       = excluded.is_started_workflow,
                activity_id               = excluded.activity_id,
                technician_code           = excluded.technician_code,
                is_manual                 = excluded.is_manual
              `,
              [
                item.workflow_activity_id,
                item.work_order_workflow_id ?? 0,
                item.work_order_id,
                item.sponsor_id,
                item.start_time,
                item.end_time,
                item.status,
                item.total_time ?? null,
                MathTruncStringHandler(item.assignment_id),
                item.work_order_timesheet_id,
                item.is_started_workflow ? 1 : 0,
                item.activity_id,
                item.technician_code,
                item.is_manual,
                localSeq,
              ],
              (_, result) => {
                resolve(result.rowsAffected);
              },
              (error) => {
                reject(error);
                return false;
              }
            );
          },
          (error) => {
            reject(error);
            return false;
          }
        );
      }
    }, (error) => {
      reject(error);
    });
  });
};




// Offline counterpart of getActivityLines (/PartsAndLabour/ActivityLine/Get): today's rows for
// the technician, with the work order / workflow display fields the API joins in.
export const getLocalActivityLinesForToday = (technicianCode) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT al.*,
                al.status AS assignment_status,
                COALESCE(wo.interface_number, asg.interface_number) AS work_order_interface_number,
                wo.name AS work_order_name,
                COALESCE(wow.label_workflow, wf.workflow_name) AS workflow_name
         FROM activity_line al
         LEFT JOIN work_order wo ON wo.work_order_id = al.work_order_id
         LEFT JOIN assignment asg ON asg.assignment_id = al.assignment_id
         LEFT JOIN work_order_workflow wow ON wow.work_order_workflow_id = al.work_order_workflow_id
         LEFT JOIN work_Flows wf ON wf.workflow_id = wow.workflow_id
         WHERE al.technician_code = ?
         ORDER BY al.start_time ASC, al.local_seq ASC`,
        [String(technicianCode)],
        (_, results) => {
          const rows = [];
          for (let i = 0; i < results.rows.length; i++) {
            const row = results.rows.item(i);
            if (row.start_time && moment(row.start_time).isSame(moment(), 'day')) rows.push(row);
          }
          resolve(rows);
        },
        (error) => {
          reject(error);
          return false;
        }
      );
    });
  });
};

export const getOpenActivityLineForAssignment = (assignmentId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM activity_line WHERE assignment_id = ? AND end_time IS NULL ORDER BY local_seq DESC LIMIT 1`,
        [MathTruncStringHandler(assignmentId)],
        (_, results) => resolve(results.rows.length > 0 ? results.rows.item(0) : null),
        (error) => {
          reject(error);
          return false;
        }
      );
    });
  });
};



export const closeOpenActivityLinesForTechnician = (technicianCode, closeTime) => {
  let closedCount = 0;
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `SELECT workflow_activity_id, start_time FROM activity_line
           WHERE technician_code = ? AND end_time IS NULL`,
          [String(technicianCode)],
          (_, results) => {
            const openRows = results.rows.raw();
            closedCount = openRows.length;
            openRows.forEach(row => {
              tx.executeSql(
                `UPDATE activity_line SET end_time = ?, total_time = ?, is_started_workflow = 0
                 WHERE workflow_activity_id = ?`,
                [closeTime, formatDurationHHMMSS(row.start_time, closeTime), row.workflow_activity_id],
              );
            });
          },
        );
      },
      error => reject(error),
      () => resolve(closedCount),
    );
  });
};


export const closeRunningWorkflowActivityLine = (workOrderWorkflowId, endTime, uuid) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM activity_line
         WHERE work_order_workflow_id = ? AND end_time IS NULL AND is_started_workflow = 1
         ORDER BY local_seq DESC LIMIT 1`,
        [MathTruncStringHandler(workOrderWorkflowId)],
        (_, results) => {
          if (results.rows.length === 0) {
            resolve(false);
            return;
          }
          const running = results.rows.item(0);
          tx.executeSql(
            `UPDATE activity_line SET end_time = ?, total_time = ?, is_started_workflow = 0
             WHERE workflow_activity_id = ?`,
            [endTime, formatDurationHHMMSS(running.start_time, endTime), running.workflow_activity_id],
          );
          tx.executeSql(
            `SELECT MAX(local_seq) as maxSeq FROM activity_line`,
            [],
            (__, seqResult) => {
              const maxSeq = seqResult.rows.item(0)?.maxSeq || 0;
              tx.executeSql(
                `INSERT INTO activity_line (
                  workflow_activity_id, work_order_workflow_id, work_order_id, sponsor_id,
                  start_time, end_time, status, total_time, assignment_id, work_order_timesheet_id,
                  is_started_workflow, activity_id, technician_code, is_manual, local_seq
                ) VALUES (?, 0, ?, ?, ?, NULL, NULL, NULL, ?, NULL, 0, NULL, ?, ?, ?)`,
                [
                  uuid,
                  running.work_order_id,
                  running.sponsor_id,
                  endTime,
                  running.assignment_id,
                  running.technician_code,
                  running.is_manual,
                  Math.max(Date.now(), maxSeq + 1),
                ],
                () => resolve(true),
                (error) => {
                  reject(error);
                  return false;
                }
              );
            },
            (error) => {
              reject(error);
              return false;
            }
          );
        },
        (error) => {
          reject(error);
          return false;
        }
      );
    }, (error) => reject(error));
  });
};

export const stopAllRunningWorkflowTimers = (assignmentId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE activity_line
         SET is_started_workflow = 0
         WHERE assignment_id = ? AND is_started_workflow = 1`,
        [MathTruncStringHandler(assignmentId)],
        (_, result) => resolve(result.rowsAffected),
        (error) => {
          reject(error);
          return false;
        }
      );
    }, (error) => reject(error));
  });
};

export const upsertTimeSheet = async (responseData) => {
  // Handle nested structures from API response or direct data
  let data = responseData;
  let tableName = 'timesheet';

  // If timesheet exists in the response, use it
  if (responseData?.timesheet) {
    data = responseData.timesheet;
    tableName = 'timesheet';
  }
  // If activity_line exists in the response, use it
  else if (responseData?.activity_line) {
    data = responseData.activity_line;
    tableName = 'activity_line';
  }
  // Otherwise auto-detect based on presence of primary key
  else if (responseData?.workflow_activity_id) {
    tableName = 'activity_line';
  }

  const primaryKey = tableName === 'activity_line' ? 'workflow_activity_id' : 'work_order_timesheet_id';
  const primaryKeyValue = data[primaryKey];

  if (!primaryKeyValue) return;

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      if (tableName === 'timesheet') {
        // timesheet: no is_started_workflow field
        tx.executeSql(
          `
          INSERT INTO timesheet (
            work_order_timesheet_id,
            assignment_id,
            work_order_id,
            sponsor_id,
            start_time,
            end_time,
            created_date,
            manual_start_time,
            manual_end_time,
            status,
            technician_code,
            reference_id,
            reference_type,
            uuid_id,
            is_departed
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(work_order_timesheet_id)
          DO UPDATE SET
            assignment_id         = excluded.assignment_id,
            work_order_id         = excluded.work_order_id,
            sponsor_id            = excluded.sponsor_id,
            start_time            = excluded.start_time,
            end_time              = excluded.end_time,
            created_date          = excluded.created_date,
            manual_start_time     = excluded.manual_start_time,
            manual_end_time       = excluded.manual_end_time,
            status                = excluded.status,
            technician_code       = excluded.technician_code,
            reference_id          = excluded.reference_id,
            reference_type        = excluded.reference_type,
            uuid_id               = excluded.uuid_id,
            is_departed           = excluded.is_departed
          `,
          [
            data.work_order_timesheet_id,
            Number(data.assignment_id),
            data.work_order_id,
            data.sponsor_id,
            data.start_time,
            data.end_time,
            data.created_date,
            data.manual_start_time ?? null,
            data.manual_end_time ?? null,
            data.status || data.timesheet_status,
            data.technician_code,
            data.reference_id,
            data.reference_type,
            data.uuid_id,
            String(data.is_departed ?? '0'),
          ],
          (_, result) => {
            resolve(result.rowsAffected);
          },
          (error) => {
            reject(error);
            return false;
          }
        );
      } else if (tableName === 'activity_line') {

        if (data.work_order_id == null || data.sponsor_id == null) {
          console.warn('Skipping activity_line upsert — missing work_order_id/sponsor_id:', data);
          resolve(0);
          return;
        }
        // activity_line: includes is_started_workflow
        const isStartedWorkflow = data.is_started_workflow ? 1 : 0;
        const deactivateOthersQuery = `
          UPDATE activity_line
          SET is_started_workflow = 0
          WHERE assignment_id = ?
            AND work_order_workflow_id != ?
        `;

        const writeRow = () => {
        // Deactivate others ONLY if this one is started
        if (isStartedWorkflow === 1) {
          tx.executeSql(
            deactivateOthersQuery,
            [MathTruncStringHandler(data.assignment_id), data.work_order_workflow_id ?? 0],
            () => {},
            (error) => {
              console.error('Failed to deactivate other activity_line rows:', error);
              return false;
            }
          );
        }

        tx.executeSql(
          `SELECT MAX(local_seq) as maxSeq FROM activity_line`,
          [],
          (_, seqResult) => {
            const maxSeq = seqResult.rows.length > 0 ? (seqResult.rows.item(0).maxSeq || 0) : 0;
            const localSeq = Math.max(Date.now(), maxSeq + 1);
            tx.executeSql(
              `
              INSERT INTO activity_line (
                workflow_activity_id,
                work_order_workflow_id,
                work_order_id,
                sponsor_id,
                start_time,
                end_time,
                status,
                total_time,
                assignment_id,
                work_order_timesheet_id,
                is_started_workflow,
                activity_id,
                technician_code,
                is_manual,
                local_seq
              )
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(workflow_activity_id)
              DO UPDATE SET
                work_order_workflow_id    = excluded.work_order_workflow_id,
                work_order_id             = excluded.work_order_id,
                sponsor_id                = excluded.sponsor_id,
                start_time                = excluded.start_time,
                end_time                  = excluded.end_time,
                status                    = excluded.status,
                total_time                = excluded.total_time,
                assignment_id             = excluded.assignment_id,
                work_order_timesheet_id   = excluded.work_order_timesheet_id,
                is_started_workflow       = excluded.is_started_workflow,
                activity_id               = excluded.activity_id,
                technician_code           = excluded.technician_code,
                is_manual                 = excluded.is_manual
              `,
              [
                data.workflow_activity_id,
                data.work_order_workflow_id ?? 0,
                data.work_order_id,
                data.sponsor_id,
                data.start_time,
                data.end_time,
                data.status,
                data.total_time ?? null,
                MathTruncStringHandler(data.assignment_id),
                data.work_order_timesheet_id,
                isStartedWorkflow ? 1 : 0,
                data.activity_id,
                data.technician_code,
                data.is_manual,
                localSeq,
              ],
              (_, result) => {
                resolve(result.rowsAffected);
              },
              (error) => {
                reject(error);
                return false;
              }
            );
          },
          (error) => {
            reject(error);
            return false;
          }
        );
        };

        // A row created offline is keyed locally by its request uuid, which BE echoes back
        // as uuid_id. Re-key that local row to the real id first, so this socket push / API
        // response updates it instead of inserting a duplicate next to it.
        const offlineId = data.uuid_id;
        if (offlineId == null || String(offlineId) === String(data.workflow_activity_id)) {
          writeRow();
          return;
        }
        tx.executeSql(
          'SELECT end_time FROM activity_line WHERE workflow_activity_id = ?',
          [offlineId],
          (_, found) => {
            if (found.rows.length === 0) {
              writeRow();
              return;
            }
            const localEndTime = found.rows.item(0).end_time;
            // An earlier push without uuid_id may already have inserted this row under the
            // real id — drop that copy; the offline row keeps its original local_seq.
            tx.executeSql(
              'DELETE FROM activity_line WHERE workflow_activity_id = ?',
              [data.workflow_activity_id],
            );
            tx.executeSql(
              'UPDATE activity_line SET workflow_activity_id = ? WHERE workflow_activity_id = ?',
              [data.workflow_activity_id, offlineId],
              () => {
                // Closed locally already (a later offline status started) while this payload
                // still shows it open — it's older than local state, so don't reopen it. BE's
                // closing push for this row follows once that later status syncs.
                if (localEndTime && !data.end_time) {
                  resolve(0);
                  return;
                }
                writeRow();
              },
              (error) => {
                reject(error);
                return false;
              }
            );
          },
          (error) => {
            reject(error);
            return false;
          }
        );
      }
    }, (error) => {
      reject(error);
    });
  });
};


