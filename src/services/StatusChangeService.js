import moment from "moment";
import { MathTruncHandler } from "../components/MathTruncHandler";
import InternetConnectionCheck from "../components/molecules/InternetConnectionCheck";
import Environment from "../config/Environment";
import { useWorkOrderListStore } from "../screens/workorder/Store/WorkOrderListStore";
import db from "../sqlDatabase/SqliteMainDb";
import { getToken, useLoginDetailsStore } from "../store/globalStore";
import { ACCEPT, ALLOWED_STATUSES, APIMETHODS, BEARER_VALUE, CONTENT_TYPE, getRoundedHHMM, notesTagsTypes, STATUS_FLOW } from "../utils/constants";
import Strings from "../utils/Strings";
import { generateUUID } from "./uuidOperations";

export const statusChangeApi = async inpObj => {
  try {
    const technician_code = String(useLoginDetailsStore.getState()?.[Strings.TECH_ID]);
    const payload = { ...inpObj, technician_code };
    const response = await fetch(
      Environment.middleWareUrl + '/PartsAndLabour/Addlabourlines',
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(payload),
      },
    );

    if (!response.ok) {
      console.error('STATUS_DEBUG statusChangeApi HTTP not ok, status=' + response.status + ' payload=' + JSON.stringify(payload));
      throw new Error('Failed to update status');
    }
    const resJson = await response.json();
    console.error('STATUS_DEBUG statusChangeApi payload=' + JSON.stringify(payload) + ' response=' + JSON.stringify(resJson));
    return resJson;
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

      const response = await fetch(
        Environment.middleWareUrl + `/PartsAndLabour/GetTimeSheet?workorder_id=${item}`,
        {
          method: APIMETHODS.GET,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${getToken()}`,
          },
        },
      );
      if (!response.ok) {
        throw new Error('Failed to fetch contacts');
      }
      const resJson = await response.json();
      return resJson;

  } catch (error) {
    throw error;
  }
};

export const createAssignmentSchedule = async payload => {
  try {
    const response = await fetch(
      Environment.ninePackUrl + '/workorder/add/assignment',
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
        body: JSON.stringify(payload),
      },
    );
    if (!response.ok) {
      throw new Error('Failed to create assignment schedule');
    }
    return await response.json();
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
    const response = await fetch(
      Environment.middleWareUrl + `/PartsAndLabour/Technician/LoginStatus`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
        body: JSON.stringify(request_body)
      },
    );
    if (!response.ok) {
      throw new Error('Failed to fetch contacts');
    }
    const resJson = await response.json();
    return resJson;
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

    const response = await fetch(
      Environment.middleWareUrl + '/PartsAndLabour/ActivityLine/Create',
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(payload),
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to create activity line for workflow ${workOrderWorkflowId}`);
    }

    const result = await response.json();
    return result;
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

    const response = await fetch(
      Environment.middleWareUrl + `/PartsAndLabour/ActivityLine/Get`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
        body: JSON.stringify(payload),
      },
    );
    if (!response.ok) {
      throw new Error('Failed to fetch timeshet');
    }
    const resJson = await response.json();
    return resJson;

  } catch (error) {
    throw error;
  }
};

export const ActivityLineUpdate = async (payload) => {
  try {
      const response = await fetch(
         Environment.middleWareUrl + `/PartsAndLabour/ActivityLine/Update`,
        {
          method: APIMETHODS.POST,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${getToken()}`,
          },
          body: JSON.stringify(payload),
        },
      );
      if (!response.ok) {
        throw new Error('Failed to fetch timeshet');
      }
      const resJson = await response.json();
      return resJson;
 
  } catch (error) {
    throw error;
  }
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
               ORDER BY workflow_activity_id DESC
               LIMIT 1`,
              [isLunchTaskLocal ? 0 : sono, assignmentId],
              (__, activityResults) => {
                const activityRow = activityResults.rows.length > 0 ? activityResults.rows.item(0) : null;
                const status = Object(ALLOWED_STATUSES).includes(assignmentRow.status.toUpperCase())
                  ? activityRow.status == 'Departed' ? activityRow.status : assignmentRow.status
                  : assignmentRow.status;
                resolve([{
                  reference_id: assignmentRow.reference_id,
                  status,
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
                }]);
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
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT is_started_workflow
          FROM activity_line
          WHERE work_order_workflow_id = ? AND assignment_id = ? AND work_order_id = ? ORDER BY workflow_activity_id DESC LIMIT 1`,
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

  console.error('STATUS_DEBUG updateStatusForWorkOrderAndAssignment workOrderId=' + workOrderId + ' woStatus=' + woStatus + ' assignStatus=' + assignStatus + ' assignmentId=' + assignmentId);

  if (woStatus == null && assignStatus == null) {
    console.error('STATUS_DEBUG updateStatusForWorkOrderAndAssignment -- both woStatus and assignStatus are null, WO status badge will NOT be updated');
    return Promise.resolve(true);
  }

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      if (woStatus != null) {
        tx.executeSql(
          `UPDATE work_order
           SET status = ?
           WHERE work_order_id = ?`,
          [woStatus, Number(workOrderId)],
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
          [assignStatus, Number(workOrderId), Number(assignmentId)],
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
         ORDER BY workflow_activity_id DESC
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
      const response = await fetch(
         Environment.middleWareUrl + `/PartsAndLabour/GetTimeSheet`,
        {
          method: APIMETHODS.GET,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${getToken()}`,
          },
        },
      );
      if (!response.ok) {
        throw new Error('Failed to fetch timeshet');
      }
      const resJson = await response.json();
      return resJson;
    } else {
    }
  } catch (error) {
    throw error;
  }
};


export const updateTimeSheetasync = async (inputObj) => {
  const network = await InternetConnectionCheck();
  try {

    const requestUrl = Environment.middleWareUrl + '/Maintenance/update/timesheet';
    if (network) {
      const headers = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${getToken()}`,
      };
      const response = await fetch(requestUrl, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(inputObj),
      });

      const responseData = await response.json();
      return responseData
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
        ORDER BY workflow_activity_id DESC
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
            WHERE t.workflow_activity_id = (
                SELECT MAX(t2.workflow_activity_id)
                FROM activity_line t2
                WHERE t2.assignment_id = t.assignment_id
                  AND t2.work_order_id = t.work_order_id
              )
              AND UPPER(t.status) = 'STARTED'
              AND t.technician_code = ?
            ORDER BY t.workflow_activity_id DESC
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
    const response = await fetch(
      Environment.middleWareUrl + `/Maintenance/User/Clock`,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
      },
    );
    if (!response.ok) {
      throw new Error('Failed to fetch userwo');
    }
    const resJson = await response.json();
    return resJson;
  } catch (error) {
    throw error;
  }
};


export const getTimeSheetServiceBySponser = async (item) => {
    const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  try {

      const response = await fetch(
        Environment.middleWareUrl + `/PartsAndLabour/WorkOrder/GetTimeSheet?workorder_id=${item}&sponsor_id=${sponsor_id}`,
        {
          method: APIMETHODS.GET,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${getToken()}`,
          },
        },
      );
      if (!response.ok) {
        throw new Error('Failed to fetch contacts');
      }
      const resJson = await response.json();
      return resJson;

  } catch (error) {
    throw error;
  }
};

export const getWorkOrderTimeSheetAsync = async workOrderId => {
  const network = await InternetConnectionCheck();
  if (!network) return [];
  const response = await fetch(
    Environment.middleWareUrl + `/Maintenance/TimeSheet?work_order_id=${workOrderId}`,
    {
      method: APIMETHODS.GET,
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${getToken()}`,
      },
    },
  );
  if (!response.ok) {
    throw new Error('Failed to fetch timesheet');
  }
  return response.json();
};