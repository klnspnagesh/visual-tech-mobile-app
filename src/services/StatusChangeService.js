import { MathTruncHandler } from "../components/MathTruncHandler";
import InternetConnectionCheck from "../components/molecules/InternetConnectionCheck";
import Environment from "../config/Environment";
import db from "../sqlDatabase/SqliteMainDb";
import { ACCEPT, APIMETHODS, BEARER_VALUE, CONTENT_TYPE, TOKEN } from "../utils/constants";
import { getUserFromStorageAsync } from "./LocalStorage";

export const statusChangeApi = async inpObj => {
  try {
    console.log(inpObj, 'inpObj>>>>>>>')
    const token = await getUserFromStorageAsync(TOKEN);

    const response = await fetch(
      Environment.middleWareUrl + '/PartsAndLabour/Addlabourlines',
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(inpObj),
      },
    );

    // Read raw response
    const rawText = await response.text();

    // Handle no-content responses
    if (!rawText || !rawText.trim()) {
      return {
        success: false,
        message: 'Empty response from server',
      };
    }

    // Handle HTTP errors
    if (!response.ok) {
      return {
        success: false,
        message: rawText,
      };
    }
console.log(JSON.parse(rawText), 'rawText>>>>>>>')
    // Safe JSON parsing
    try {
      return JSON.parse(rawText);
    } catch (parseError) {
      return {
        success: false,
        message: 'Invalid server response',
      };
    }
  } catch (error) {
    return {
      success: false,
      message: 'Network or unexpected error',
    };
  }
};


export const getTimeSheetService = async (item) => { 
  try {
      const token = await getUserFromStorageAsync(TOKEN);

      const response = await fetch(
        Environment.middleWareUrl + `/PartsAndLabour/GetTimeSheet?workorder_id=${item}`,
        {
          method: APIMETHODS.GET,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${token}`,
          },
        },
      );
      if (!response.ok) {
        throw new Error('Failed to fetch contacts');
      }
      const resJson = await response.json();
      console.log(resJson, 'resJson>>>>>>>')
      return resJson;
   
  } catch (error) {
    throw error;
  }
};



export const fetchLabourTimeSheetFromdb = async (sono, assignmentId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT *
         FROM time_sheet
         WHERE work_order_id = ? and assignment_id = ?
         ORDER BY work_order_timesheet_id DESC`,
        [sono, assignmentId],
        (_, results) => {
          const rows = [];
          for (let i = 0; i < results.rows.length; i++) {
            rows.push(results.rows.item(i));
          }
          resolve(rows);
        },
        (_, error) => {
          reject(error);
          return false;
        }
      );
    });
  });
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
          FROM time_sheet
          WHERE reference_id = ? AND assignment_id = ? AND work_order_id = ?`,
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


export const getStartedWorkflowsByWorkOrderId = async (work_order_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `
        SELECT reference_id
        FROM time_sheet
        WHERE work_order_id = ?
          AND is_started_workflow = 1
        `,
        [work_order_id],
        (_, results) => {
          if (results.rows.length > 0) {
            const referenceId = results.rows.item(0).reference_id;
            resolve(referenceId);
          } else {
            resolve(null); // No active workflow found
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


export const updateStatusForWorkOrderAndAssignment = (workOrderId, woStatus,assignStatus, assignmentId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE work_order 
         SET status = ? 
         WHERE work_order_id = ?`,
        [woStatus, workOrderId]
      );

      tx.executeSql(
        `UPDATE assignment 
         SET status = ? 
         WHERE work_order_id = ? and assignment_id = ?`,
        [assignStatus, workOrderId, assignmentId]
      );
    },
    (error) => {
      reject(error);
    },
    () => {
      resolve(true);
    });
  });
};


export const fetchIsStartedbyRefId = async(sono, assignmentId) => {
    return new Promise((resolve, reject) => {
        db.transaction((tx) => {
            tx.executeSql(
                `SELECT is_started_workflow FROM time_sheet WHERE reference_id = ? and assignment_id = ? ORDER BY work_order_timesheet_id DESC LIMIT 1`,
                [Number(sono), Number(assignmentId)],
                (_, results) => {
                    if (results.rows.length > 0) {
                        const dbStatus = results.rows.item(0)?.is_started_workflow;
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

export const fetchAssignmentStatusFromdb = async(sono) => {
    return new Promise((resolve, reject) => {
        db.transaction((tx) => {
            tx.executeSql(
                `SELECT status FROM assignment WHERE work_order_id = ?`,
                [sono],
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


export const getTimeSheetAync = async () => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const token = await getUserFromStorageAsync(TOKEN);
      const response = await fetch(
         Environment.middleWareUrl + `/PartsAndLabour/GetTimeSheet`,
        {
          method: APIMETHODS.GET,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${token}`,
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
      const token = await getUserFromStorageAsync(TOKEN);
      const headers = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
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


export const getUpdatedDataTime = (obj) => {
  return new Promise((resolve, reject) => {
    db.transaction((tx) => {
      tx.executeSql(
        `select * from time_sheet
         WHERE work_order_timesheet_id = ?`,
        [obj],
        (_, result) => {
          resolve(result.rows.item(0));
        },
        (_, error) => {
          reject(error);
        }
      );
    });
  });
};



