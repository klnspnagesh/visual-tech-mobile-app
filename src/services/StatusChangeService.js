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



export const fetchLabourTimeSheetFromdb = async(sono) => {
    return new Promise((resolve, reject) => {
        db.transaction((tx) => {
            tx.executeSql(
                `SELECT * FROM time_sheet where work_order_id =? `,
                [sono],
                (_, results) => {
                    if (results.rows.length > 0) {
                        const dbStatus = results.rows.item(0);
                        console.log(dbStatus,'dbStatusdbStatus')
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
      console.log(resJson,'resJsonrasdasdesJson')
      return resJson;
    } else {
    }
  } catch (error) {
    console.log(error,'errror')
    throw error;
  }
};


