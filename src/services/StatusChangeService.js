import moment from "moment";
import 'react-native-get-random-values'; // crypto.getRandomValues for uuid
import { v4 as uuidv4 } from 'uuid';
import { MathTruncHandler, MathTruncStringHandler, numericIdOrRaw } from "../components/MathTruncHandler";
import InternetConnectionCheck from "../components/molecules/InternetConnectionCheck";
import { useWorkOrderListStore } from "../screens/workorder/Store/WorkOrderListStore";
import db from "../sqlDatabase/SqliteMainDb";
import { useLoginDetailsStore } from "../store/globalStore";
// OLD: import { ALLOWED_STATUSES, BACKEND_TO_UI, ... } -- ALLOWED_STATUSES was a hardcoded Departure list; Departure
// statuses are now the local status rows with status_type = 'D'.
import { BACKEND_TO_UI, getRoundedHHMM, notesTagsTypes, STATUS_FLOW } from "../utils/constants";
import { departureStatusLookup } from "../utils/statusReferenceTypes";
import Strings from "../utils/Strings";
import { generateUUID } from "./uuidOperations";
import { middlewareApi, ninePackApi } from "./ApiClient";
import { workflowFeature } from '../screens/workflow/WorkflowParent';

export const statusChangeApi = async inpObj => {
  try {
    const technician_code = String(useLoginDetailsStore.getState()?.[Strings.TECH_ID]);
    const payload = { ...inpObj, technician_code };
    const response = await middlewareApi.post('/PartsAndLabour/Addlabourlines', payload);
    return response.data;
  } catch (error) {
    console.error('Error in status change API:', error);
    throw error;
  }
};

export const clockInOut = async laborstatus => {
  const uuid = await generateUUID();
  const apiObj = {
    workorder_id: null,
    laborstatus: laborstatus,
    starttime: getRoundedHHMM(),
    stoptime: '',
    reference_id: 0,
    reference_type: notesTagsTypes.unapplied_time,
    uuid: uuid,
    assignmentid: null,
  };
  return statusChangeApi(apiObj);
};


export const getTimeSheetService = async (item) => {
  try {
      const response = await middlewareApi.get(`/PartsAndLabour/GetTimeSheet?workorder_id=${item}`);
      return response.data;
  } catch (error) {
    throw error;
  }
};

export const createAssignmentSchedule = async payload => {
  try {
    const response = await ninePackApi.post('/workorder/add/assignment', payload);
    return response.data;
  } catch (error) {
    console.error('Error creating assignment schedule:', error);
    throw error;
  }
};

export const getLoggedInStatusForClockIn = async (techId) => {
  try {
    const request_body = {
      TechnicianCode: techId
    }
    const response = await middlewareApi.post('/PartsAndLabour/Technician/LoginStatus', request_body);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const isCurrentTimeWithinSchedule = (schedule) => {
  if (!schedule?.autoClockInEnabled) return false;

  const dayName = moment().format('dddd').toLowerCase();
  const dayShifts = schedule?.[dayName];
  if (!Array.isArray(dayShifts) || dayShifts.length === 0) return false;

  const now = moment();
  return dayShifts.some(shift => {
    if (!shift?.startTime || !shift?.stopTime) return false;
    const start = moment(shift.startTime, 'HH:mm');
    const stop = moment(shift.stopTime, 'HH:mm');
    return now.isBetween(start, stop, undefined, '[]');
  });
};

export const createActivityLine = async (workOrderId, status, workOrderWorkflowId) => {
  try {

    const payload = {
      work_order_id: Number(workOrderId),
      status: status,
      work_order_workflow_id: workOrderWorkflowId,
    };

    const response = await middlewareApi.post('/PartsAndLabour/ActivityLine/Create', payload);
    return response.data;
  } catch (error) {
    console.error('Error creating activity line:', error);
    throw error;
  }
};

export const getActivityLines = async () => {
  const currentTechCode = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const payload = {
    TechnicianCode: String(currentTechCode),
    SponsorId: sponsor_id,
    WorkOrderId: 0,
    FromDate: new Date().toISOString(),
    ToDate: new Date().toISOString(),
    // HasActivity: true,
  }
  try {

    const response = await middlewareApi.post('/PartsAndLabour/ActivityLine/Get', payload);
    return response.data;

  } catch (error) {
    throw error;
  }
};

/* Hand-added time lines from the Time Log "+" overlay. One middleware
   /PartsAndLabour/LaborLine/Create call per line; the middleware forwards it to
   the sponsor ERP's /PartsAndLabor/CreateLaborLine. Times are stored as local wall-clock in UTC form,
   so they're read back with moment.utc. */
export const toCreateLaborLinePayload = (line) => {
  const start = moment.utc(line.start_time);
  const end = moment.utc(line.end_time);
  const hours = Math.max(0, end.diff(start, 'seconds')) / 3600;
  return {
    technician_code: String(line.technician_code ?? useLoginDetailsStore.getState()?.[Strings.TECH_ID] ?? ''),
    work_order_id: Number(line.work_order_id),
    // the technician's assignment on the work order, 0 when there isn't one
    assignment_id: Number(line.assignment_id) || 0,
    // picked from the Activity Code dropdown (getActivityCodes)
    actcode: String(line.activity_code ?? ''),
    billstarttime: start.format('HH:mm'),
    billstoptime: end.format('HH:mm'),
    billhrs: hours.toFixed(2),
    userid: String(useLoginDetailsStore.getState()?.[Strings.USER_ID] ?? ''),
    lineno: 0,
    work_order_workflow_id: Number(line.work_order_workflow_id) || 0,
    sheetdate: start.format('YYYY-MM-DD'),
    uuid: line.uuid || uuidv4(),
    reference_type: 0,
  };
};

/* Activity codes for the Time Log "+" overlay's Activity Code dropdown. The middleware returns the
   jsonb from vt_get_activity_code as is, so the list and field names are read leniently and
   normalised to { code, description }. */
const firstArray = (data) => {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  const preferred = data.data ?? data.records ?? data.result ?? data.activity_codes;
  if (Array.isArray(preferred)) return preferred;
  return Object.values(data).find(Array.isArray) ?? [];
};

export const getActivityCodes = async () => {
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const response = await middlewareApi.get('/Maintenance/ActivityCode', {
    params: { sponsor_id: sponsorId },
  });
  const seen = new Set();
  return firstArray(response?.data)
    .map((item) => ({
      code: String(item?.actcode ?? item?.activity_code ?? item?.code ?? item?.activity_id ?? '').trim(),
      description: String(
        item?.activity_description ?? item?.description ?? item?.actdesc ?? item?.name ?? ''
      ).trim(),
    }))
    .filter((item) => item.code && !seen.has(item.code) && seen.add(item.code));
};

/* The server's reason a labor line wasn't created (e.g. it overlaps existing time), read from
   an error body or a 200 body that reports failure. Field names are read leniently. */
const laborLineMessage = (body) => {
  if (!body) return '';
  if (typeof body === 'string') return body.trim();
  // LaborLine/Create: { success: false, reason: "...", data: { overlap: {...} } }
  const direct =
    body.reason ?? body.Reason ?? body.message ?? body.Message ?? body.error ?? body.Error ??
    body.detail ?? body.title;
  if (typeof direct === 'string' && direct.trim()) return direct.trim();
  if (direct && typeof direct === 'object') return laborLineMessage(direct);
  // ASP.NET validation shape: { errors: { field: ["..."] } } or a plain list
  const errors = body.errors ?? body.Errors;
  if (Array.isArray(errors)) return errors.map(laborLineMessage).filter(Boolean).join('\n');
  if (errors && typeof errors === 'object') return Object.values(errors).flat().filter(Boolean).join('\n');
  // no reason text: describe the overlap the server returned
  const overlap = body.data?.overlap;
  if (overlap?.bill_start && overlap?.bill_stop) {
    const time = (value) => moment(value, 'YYYY-MM-DD HH:mm').format('h:mm A');
    return `Overlaps your time on work order #${overlap.work_order_number ?? ''} ` +
      `(${time(overlap.bill_start)} - ${time(overlap.bill_stop)}).`;
  }
  return '';
};

const reportsFailure = (body) =>
  !!body && typeof body === 'object' &&
  (body.success === false || body.Success === false || body.isSuccess === false ||
    body.IsSuccess === false || body.status === false);

/* Resolves with the ids that were and weren't created, so a failed line can be kept for a retry,
   and the server's message for each failed id. Online, the server is what rejects overlaps. */
export const ActivityLineCreate = async (lines = []) => {
  const results = await Promise.allSettled(
    lines.map((line) =>
      middlewareApi.post('/PartsAndLabour/LaborLine/Create', toCreateLaborLinePayload(line))
    )
  );
  const created = [];
  const failed = [];
  const errors = {};
  results.forEach((result, i) => {
    const id = lines[i]?.workflow_activity_id;
    const body = result.status === 'fulfilled' ? result.value?.data : result.reason?.response?.data;
    if (result.status === 'fulfilled' && !reportsFailure(body)) {
      created.push(id);
      return;
    }
    failed.push(id);
    errors[id] =
      laborLineMessage(body) ||
      (result.reason?.response ? '' : "Couldn't reach the server.");
    console.error('CreateLaborLine failed:', body || result.reason?.message);
  });
  return { created, failed, errors };
};

export const ActivityLineUpdate = async (payload) => {
  try {
      const response = await middlewareApi.post('/PartsAndLabour/ActivityLine/Update', payload);
      return response.data;

  } catch (error) {
    throw error;
  }
};


// Prefer the assignment table's own status when it is a labour status in STATUS_FLOW;
// activity_line can be missing for some assignments, so only fall back to it otherwise.
// The server and the depart flow put the work order status (COMPL, ...) on a departed
// assignment, so an assignment carrying one is Departure. A Departure status is a local

export const resolveLabourUiStatus = (labourTimeSheetRow) => {
  const assignmentStatus = labourTimeSheetRow?.assignment_status?.toUpperCase();
  if (labourTimeSheetRow?.is_departure_status) return 'Departure';
  const assignmentUiStatus = BACKEND_TO_UI[assignmentStatus];
  const isFlowStatus = assignmentUiStatus === 'Open' || Boolean(STATUS_FLOW[assignmentUiStatus]);
  return (isFlowStatus ? assignmentUiStatus : BACKEND_TO_UI[labourTimeSheetRow?.status?.toUpperCase()]) || 'Open';
};

export const fetchLabourTimeSheetFromdb = async (sono, assignmentId, isLunchTaskLocal) => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT *
           FROM assignment
           WHERE work_order_id = ? and assignment_id = ?`,
          [isLunchTaskLocal ? 0 : sono, assignmentId],
          (_, results) => {
            if (results.rows.length === 0) {
              resolve([]);
              return;
            }
            const assignmentRow = results.rows.item(0);
            tx.executeSql(
              `SELECT is_started_workflow, status
               FROM activity_line
               WHERE work_order_id = ? and assignment_id = ?
               ORDER BY local_seq DESC
               LIMIT 1`,
              [isLunchTaskLocal ? 0 : sono, assignmentId],
              (__, activityResults) => {
                const activityRow = activityResults.rows.length > 0 ? activityResults.rows.item(0) : null;
                const departureLookup = departureStatusLookup(assignmentRow.status);
                const resolveRow = (isDepartureStatus) => {
                  const status = isDepartureStatus
                    ? activityRow?.status == 'Departed' ? activityRow.status : assignmentRow.status
                    : assignmentRow.status;
                  resolve([{
                    reference_id: assignmentRow.reference_id,
                    status,
                    assignment_status: assignmentRow.status,
                    technician_code: assignmentRow.technician_code,
                    manual_start_time: null,
                    created_date: null,
                    end_time: null,
                    sponsor_id: assignmentRow.sponsor_id,
                    manual_end_time: null,
                    work_order_timesheet_id: null,
                    reference_type: assignmentRow.reference_type,
                    work_order_id: assignmentRow.work_order_id,
                    uuid_id: assignmentRow.uuid_id,
                    start_time: assignmentRow.scheduled_time,
                    is_departed: null,
                    assignment_id: assignmentRow.assignment_id,
                    is_started_workflow: activityRow?.is_started_workflow ?? 0,
                    is_departure_status: isDepartureStatus,
                  }]);
                };
                // Departure = the assignment's status is a local status row with status_type = 'D'.
                tx.executeSql(
                  departureLookup.sql,
                  departureLookup.params,
                  (___, statusResults) => resolveRow(statusResults.rows.length > 0),
                  // No status_type column yet (table not re-synced): not Departure.
                  () => {
                    resolveRow(false);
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
      }, (error) => {
        reject(error);
      });
    });
  

  // return new Promise((resolve, reject) => {
  //   db.transaction(tx => {
  //     tx.executeSql(
  //       `SELECT *
  //        FROM timesheet
  //        WHERE work_order_id = ? and assignment_id = ?
  //        ORDER BY work_order_timesheet_id DESC`,
  //       [sono, assignmentId],
  //       (_, results) => {
  //         const rows = [];
  //         for (let i = 0; i < results.rows.length; i++) {
  //           rows.push(results.rows.item(i));
  //         }
  //         resolve(rows);
  //       },
  //       (_, error) => {
  //         reject(error);
  //         return false;
  //       }
  //     );
  //   });
  // });
};


// export const updateTimeSheetStatus = (workOrderId,newStatus) => {
//   return new Promise((resolve, reject) => {
//     db.transaction(tx => {
//       tx.executeSql(
//         `UPDATE time_sheet
//          SET status = ?
//          WHERE work_order_id = ?`,
//         [newStatus, workOrderId]
//       );
//     },
//     (error) => {
//       reject(error);
//     },
//     () => {
//       resolve(true);
//     });
//   });
// };

export const getIsStartedWfByWoWfId = async (work_order_id, woWfId, assignmentId) => {
  // activity lines (workflow timers) only exist for work orders
  if (!workflowFeature('timer')) {
    return false;
  }
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT is_started_workflow
          FROM activity_line
          WHERE work_order_workflow_id = ? AND assignment_id = ? AND work_order_id = ? ORDER BY local_seq DESC LIMIT 1`,
        [woWfId, assignmentId, work_order_id],
        (_, results) => {
          if (results.rows.length > 0) {
            const isStartedWorkflow = results.rows.item(0)?.is_started_workflow || 0;
            resolve(isStartedWorkflow);
          } else {
            resolve(false); // No record found, assume not started
          }
        },
        (_, error) => {
          reject(error);
          return false;
        }
      );
    });
  });
};




export const updateStatusForWorkOrderAndAssignment = (
  workOrderId, woStatus, assignStatus, assignmentId
) => {
  const updateWorkOrderField = useWorkOrderListStore.getState().updateWorkOrderField;

  if (woStatus == null && assignStatus == null) {
    return Promise.resolve(true);
  }

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      if (woStatus != null) {
        tx.executeSql(
          `UPDATE work_order
           SET status = ?
           WHERE work_order_id = ?`,
          [woStatus, numericIdOrRaw(workOrderId)],
          () => {
            updateWorkOrderField(assignmentId, 'status', woStatus);
          },
          (error) => {
            console.error('Work order update failed:', error);
            return false;
          }
        );
      }
      if (assignStatus != null) {
        tx.executeSql(
          `UPDATE assignment
           SET status = ?
           WHERE work_order_id = ? AND assignment_id = ?`,
          [assignStatus, numericIdOrRaw(workOrderId), MathTruncStringHandler(assignmentId)],
          () => {
            updateWorkOrderField(assignmentId, 'assignStatus', assignStatus);
          },
          (error) => {
            console.error('Assignment update failed:', error);
            return false;
          }
        );
      }
    },
    (error) => {
      reject(error);
    },
    () => {
      resolve(true);
    });
  });
};



export const fetchAssignmentStatusFromdb = async(sono, assignmentId) => {
    return new Promise((resolve, reject) => {
        db.transaction((tx) => {
            tx.executeSql(
                `SELECT status FROM assignment WHERE work_order_id = ? AND assignment_id = ?`,
                [sono, assignmentId],
                (_, results) => {
                    if (results.rows.length > 0) {
                        const dbStatus = results.rows.item(0)?.status;
                        resolve(dbStatus); // return value
                    } else {
                        resolve(null); // or "To Do"
                    }
                },
                (_, error) => {
                    reject(error);
                }
            );
        });
    });
};

export const getActivityLineStatus = async (workOrderId, assignmentId) => {
  return new Promise((resolve, reject) => {
    db.transaction((tx) => {
      tx.executeSql(
        `SELECT status
         FROM activity_line
         WHERE work_order_id = ? AND assignment_id = ?
         ORDER BY local_seq DESC
         LIMIT 1`,
        [workOrderId, assignmentId],
        (_, results) => {
          const activityRow = results.rows.length > 0 ? results.rows.item(0) : null;
          resolve(activityRow?.status ?? null);
        },
        (_, error) => {
          reject(error);
        }
      );
    });
  });
};

export const checkIfAssignmentDeparted = async (workOrderId, assignmentId) => {
  const status = await getActivityLineStatus(workOrderId, assignmentId);
  return status === 'Departed';
};


export const getTimeSheetAync = async () => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await middlewareApi.get('/PartsAndLabour/GetTimeSheet');
      return response.data;
    } else {
    }
  } catch (error) {
    throw error;
  }
};


export const updateTimeSheetasync = async (inputObj) => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await middlewareApi.post('/Maintenance/update/timesheet', inputObj);
      return response.data;
    }
  } catch (error) {
    throw error;
  }
};

// export const updateStartEndTimeinLocalDb = (obj) => {
//   return new Promise((resolve, reject) => {
//     const newStartTime = obj?.start_time;
//     const newEndTime = obj?.end_time;
//     const timeSheetId = obj?.work_order_timesheet_id;

//     db.transaction((tx) => {
//       tx.executeSql(
//         `UPDATE time_sheet
//          SET start_time = ?, end_time = ?
//          WHERE work_order_timesheet_id = ?`,
//         [newStartTime, newEndTime, timeSheetId],
//         (_, result) => {
//           resolve(result);
//         },
//         (_, error) => {
//           reject(error);
//         }
//       );
//     });
//   });
// };



export const getCurrentStartedTimesheetWoAndAssignment = (assignmentId, workOrderId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      // 1) Get latest status of the clicked assignment/workorder
      tx.executeSql(
        `
        SELECT status
        FROM activity_line
        WHERE assignment_id = ?
          AND work_order_id = ?
        ORDER BY local_seq DESC
        LIMIT 1
        `,
        [assignmentId, workOrderId],
        (_, res1) => {
          const clickedStatus = res1.rows.length > 0 ? res1.rows.item(0).status : null;
          const clickedUpper = (clickedStatus || '').toUpperCase();
          // If clicked one is currently STARTED -> return null
          if (clickedUpper === Strings.STARTED) {
            resolve(null);
            return;
          }

          const shouldReturnActiveStarted =
            clickedStatus == null ||
            clickedUpper === Strings.TRAVELLING ||
            clickedUpper === Strings.ACKNOWLEDGE;

          if (!shouldReturnActiveStarted) {
            resolve(null);
            return;
          }

          // 2) Find the assignment/workorder whose LATEST row is still STARTED
          // Join assignment for interface_number, join work_order for customer_id
          const currentTechCode = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
          tx.executeSql(
            `
            SELECT
              t.assignment_id,
              t.work_order_id,
              a.interface_number AS assignment_interface_number,
              wo.customer_id AS customer_id
            FROM  activity_line t
            LEFT JOIN assignment a
              ON a.assignment_id = t.assignment_id
             AND a.work_order_id = t.work_order_id
            LEFT JOIN work_order wo
              ON wo.work_order_id = t.work_order_id
            WHERE t.local_seq = (
                SELECT MAX(t2.local_seq)
                FROM activity_line t2
                WHERE t2.assignment_id = t.assignment_id
                  AND t2.work_order_id = t.work_order_id
              )
              AND UPPER(t.status) = 'STARTED'
              AND t.technician_code = ?
            ORDER BY t.local_seq DESC
            LIMIT 1
            `,
            [currentTechCode],
            (_, res2) => {
              if (res2.rows.length > 0) {
                const row = res2.rows.item(0);
                resolve({
                  assignment_id: row.assignment_id,
                  work_order_id: row.work_order_id,
                  interface_number: row.assignment_interface_number || null,
                  customer_id: row.customer_id ?? null,
                });
              } else {
                resolve(null);
              }
            },
            (err2) => {
              reject(err2);
              return false;
            }
          );
        },
        (err1) => {
          reject(err1);
          return false;
        }
      );
    }, (error) => {
      reject(error);
    });
  });
};

export const getUsersActiveWo = async () => {
  try {
    const response = await middlewareApi.get('/Maintenance/User/Clock');
    return response.data;
  } catch (error) {
    throw error;
  }
};


export const getTimeSheetServiceBySponser = async (item) => {
    const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  try {
      const response = await middlewareApi.get(`/PartsAndLabour/WorkOrder/GetTimeSheet?workorder_id=${item}&sponsor_id=${sponsor_id}`);
      return response.data;

  } catch (error) {
    throw error;
  }
};

export const getWorkOrderTimeSheetAsync = async workOrderId => {
  const network = await InternetConnectionCheck();
  if (!network) return [];
  try {
    const response = await middlewareApi.get(`/Maintenance/TimeSheet?work_order_id=${workOrderId}`);
    return response.data;
  } catch (error) {
    throw new Error('Failed to fetch timesheet');
  }
};