import InternetConnectionCheck from "../components/molecules/InternetConnectionCheck";
import Environment from "../config/Environment";
import db from "../sqlDatabase/SqliteMainDb";
import { ACCEPT, APIMETHODS, BEARER_VALUE, CONTENT_TYPE, TOKEN } from "../utils/constants";
import { getUserFromStorageAsync } from "./LocalStorage";

export const statusChangeApi = async inpObj => {
  try {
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
console.log('Status Change Response api call:', rawText);

    // Handle no-content responses
    if (!rawText || !rawText.trim()) {
      return {
        success: false,
        message: 'Empty response from server',
      };
    }

    // Handle HTTP errors
    if (!response.ok) {
      console.error('Add part failed:', response.status, rawText);
      return {
        success: false,
        message: rawText,
      };
    }

    // Safe JSON parsing
    try {
      return JSON.parse(rawText);
    } catch (parseError) {
      console.error('Invalid JSON:', rawText);
      return {
        success: false,
        message: 'Invalid server response',
      };
    }
  } catch (error) {
    console.error('STATUS crashed:', error);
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
      return resJson;
   
  } catch (error) {
    throw error;
  }
};



export const fetchLabourTimeSheetFromdb = async (sono) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT *
         FROM time_sheet
         WHERE work_order_id = ?
         ORDER BY work_order_timesheet_id DESC`,
        [sono],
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



// export const updateTimeSheetStatus = async ({
//   work_order_timesheet_id,
//   end_time,
//   status,
// }) => {
//   console.log(work_order_timesheet_id, end_time, status, 'updateTimeSheetStatusparams?????????')
//   return new Promise((resolve, reject) => {
//     db.transaction(tx => {
//       tx.executeSql(
//         `UPDATE time_sheet
//          SET end_time = ?,
//              status = ?
//          WHERE work_order_timesheet_id = ?`,
//         [end_time, status, work_order_timesheet_id],
//         (_, result) => {
//           resolve(result.rowsAffected);
//         },
//         (_, error) => {
//           reject(error);
//           return false;
//         }
//       );
//     });
//   });
// };


export const updateTimeSheetStatus = (workOrderId,newStatus) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE time_sheet
         SET status = ?
         WHERE work_order_id = ?`,
        [newStatus, workOrderId]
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


export const setActiveWorkflow = async (
  referenceId,
  sono
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      // 1. Get the work_order_id for this reference_id
      tx.executeSql(
        `
          SELECT work_order_id 
          FROM time_sheet 
          WHERE reference_id = ?
          LIMIT 1
        `,
        [referenceId],
        (_, { rows }) => {
          if (rows.length === 0) {
            reject(new Error(`No time_sheet found for reference_id ${referenceId}`));
            return;
          }


          // 2. Update: this one → true, others in same work order → false
          tx.executeSql(
            `
              UPDATE time_sheet
              SET is_started_workflow = CASE 
                WHEN reference_id = ? THEN 1
                ELSE 0
              END
              WHERE work_order_id = ?
            `,
            [referenceId, sono],
            (_, { rowsAffected }) => {
              resolve(rowsAffected > 0);
            },
            (_, error) => {
              reject(error);
              return false;
            }
          );
        },
        (_, error) => {
          console.error(error, 'flvrjkdvnjd>>>>>')
          reject(error);
          return false;
        }
      );
    });
  });
};

/**
 * Just reads the current status of a specific reference
 */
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




export const updateStatusForWorkOrderAndAssignment = (workOrderId, woStatus,assignStatus) => {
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
         WHERE work_order_id = ?`,
        [assignStatus, workOrderId]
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


