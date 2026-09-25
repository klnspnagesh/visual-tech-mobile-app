import {Alert, Share} from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import {
  CONTENT_TYPE,
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  tableName,
  transactionType,
} from '../utils/constants';
import CryptoJS from 'crypto-js';

import NetInfo from '@react-native-community/netinfo';

import {fetchDetails} from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {
  insertTransactionFromObject,
  priorityValc,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import {attachmentIdMatchVariants, attachmentIdPlaceholders} from '../sqlDatabase/LocalDbComponents/DbAttachments';
import {addTransactionInUUID} from './uuidOperations';
import db from '../sqlDatabase/SqliteMainDb';
import Environment, { secretKeys } from '../config/Environment';
import insertOrReplaceBulkObjects, { WritePriority } from '../sqlDatabase/DownloadWoData';
import {MathTruncHandler, MathTruncStringHandler} from '../components/MathTruncHandler';
import { UseAppContext } from '../screens/AppContextLogin/LoginAppContext';

import { getToken, setPrefrences, useLoginDetailsStore } from '../store/globalStore';
import { safeParse } from '../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import { generateUuiduuidv4 } from './Uuid';
import Strings from '../utils/Strings';
import { getLicense } from '../screens/login/pinStore';

export const getWorkorderDetailsasync = async (
  sono,
  user,
  custNo,
) => {
  try {
    // Check if there is an internet connection
    const res = {
      WorkOrderDetails: await fetchDetails(
        sono,
        custNo,
      ),
    };
    return res;
  } catch (error) {
    throw error;
  }
};

export const getWorkorderAttachments = async (
  imageId,
  wos_id,
  wowf_id,
  custNum,
  woId,
  eqptId,
  user,
) => {
  try {
  
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${getToken()}`,
    };
    const url =
      Environment.ninePackUrl +
      `/attachment/${imageId}?workorder_step=${wos_id}&workorder_workflow=${wowf_id}&customer=${custNum}&workorder=${woId}&equipment=${eqptId}&technician=${user}`;

    const res = await ReactNativeBlobUtil.fetch(APIMETHODS.GET, url, headers)
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};

export const shareFun = async (item, custId, equipObj = null) => {
  const User = useLoginDetailsStore.getState()?.[Strings.EMPID];
  const Password = useLoginDetailsStore.getState()?.[Strings.PSWD];
  const Company = useLoginDetailsStore.getState()?.[Strings.COMPANYID];
  const enableTrainingValue = useLoginDetailsStore.getState()?.enabled_training;
  const pdfSecretPin = getLicense('pdF_SECRET_PIN');
    // const secretKeyforPin = pdfSecretPin;
  const secretKeyforPin = secretKeys?.secretPin;
  const encryptedPin = CryptoJS.AES.encrypt(Password, secretKeyforPin).toString();
  const encryptedUserName = CryptoJS.AES.encrypt(User, secretKeyforPin).toString();

  const encodedPass = encryptedPin.replace(/\//g, '_').replace(/\+/g, '-');
  const encodedUserName = encryptedUserName.replace(/\//g, '_').replace(/\+/g, '-');

  const enabledTraining =
    enableTrainingValue === true || enableTrainingValue === 'true' ? 1 : 0;

  if (equipObj) {
    const equipmentId = item?.equipmentId ?? item?.params?.equipmentId;
    const message =
      Environment.shareUrl +
      `#/AddEquipments/${MathTruncStringHandler(equipmentId)}/${equipObj?.customer_id}/${encodedUserName}/${encodedPass}/0/1/${enabledTraining}`;
    Share.share({ message }).catch();
    return;
  }

  const assignIdValue =
    item?.assignment_id ??
    item?.assignId ??
    item?.assignmentId;

  const woidAndAssign = encodeURIComponent(
    `woid=${item?.id}&assign_id=${assignIdValue}`
  );

  const customerId = item?.Customer?.id ? item.Customer.id : custId;
  const message =
    Environment.shareUrl +
    `#/WoDetails/${woidAndAssign}/${customerId}/${encodedUserName}/${encodedPass}/${Company}/1/${enabledTraining}`;

  Share.share({ message }).catch();
};



export const wostatusasync = async (sono, status) => {
  try {
    const uuid = await generateUuiduuidv4();
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const requestUrl = Environment.ninePackUrl + `/workorder/update/${MathTruncStringHandler(sono)}/${status}`;
    const actionType = 'Edit'
    const transactionData = {
      work_order: sono,
      status: status
    }
    const transaction_object = {
      table_name: tableName?.update_workorder_status,
      transaction_type: actionType,
      server_sync: false,
      client_id: uuid,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(transactionData),
      priority: priorityValc(actionType),
    }
    if (isConnected) {
      const res = await ReactNativeBlobUtil.fetch(
        'PUT',
        Environment.ninePackUrl +
        `/workorder/update/${MathTruncStringHandler(sono)}/${status}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
        )

        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson.success) {
            await insertTransactionFromObject({
              ...transaction_object,
              server_sync: true,
              server_id: resJson?.data?.wrk_ord_nbr,
            }, null, isConnected);
          }else{
            insertTransactionFromObject(transaction_object, null, isConnected);
          }

          return resJson;
        })
        .catch(_err => {
          throw new Error('Failed to update work order status online');
        });

      return res;
    } else {
      insertTransactionFromObject(transaction_object, null, isConnected);
      return {};
    }
  } catch (error) {
    throw error;
  }
};

export const deleteTagAsync = async (tagId, isConnected, tagData, uuidNo) => {
  try {
    const requestUrl = Environment.ninePackUrl + `/tag/${MathTruncHandler(tagId)}/${uuidNo}`;
    const actionType = transactionType.TYPE_DELETE
    const transactionData = {Tag: `Delete${tagId}`}
    const transaction_object = {
      table_name: tableName?.tag_delete,
      transaction_type: actionType,
      server_sync: false,
      client_id: uuidNo,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(transactionData),
      priority: priorityValc(actionType),
    }
    if (isConnected) {
      // Online mode
      const headers = {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${getToken()}`,
      };
      const res = await ReactNativeBlobUtil.fetch(APIMETHODS.DELETE, requestUrl, headers)
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson.success) {
            await insertTransactionFromObject({
              ...transaction_object,
              server_sync: true,
              transaction_data: JSON.stringify(resJson)
            }, null, isConnected);
          }else{
            insertTransactionFromObject(transaction_object, null, isConnected);
          }
          return resJson;
        })
        .catch(_err => {
          throw new Error('Failed to delete tag online');
        });

      return res;
    } else {
      // Assuming you have a function to handle offline delete operations
      insertTransactionFromObject(transaction_object, null, isConnected);
      return {success: true, offline: true};
    }
  } catch (error) {
    return {success: false, error: error.message};
  }
};

export const deleteTagOffline = async tagId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM Transactions
         WHERE server_sync = 0 
           AND client_id = ?`,
        [tagId], // Pass the clientId as a parameter
        async (tx, result) => {
          if (result.rowsAffected > 0) {
            // Rows were successfully deleted
            await DeleteTagFromDb(tagId);
            resolve({
              success: true,
              message: `${result.rowsAffected} rows deleted.`,
            });
          } else {
            // No rows matched the condition
            resolve({
              success: false,
              message: 'No rows were deleted. Check the conditions or tagId.',
            });
          }
        },
        (tx, error) => {
          reject({
            success: false,
            message: 'Error occurred while deleting records.',
            error,
          });
        },
      );
    });
  });
};

export const deleteTagByIdLocal = tagId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'DELETE FROM tag WHERE tag_id = ?',
          [tagId],
          (_tx, results) => {
            if (results.rowsAffected > 0) {
              resolve({success: true});
            } else {
              resolve({success: false, message: 'Tag not found'});
            }
          },
          (_tx, error) => {
            reject({success: false, error: error.message});
          },
        );
      });
    });
  };

const DeleteTagFromDb = tagId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'DELETE FROM tag WHERE tag_id = ?', // SQL query to delete a note by its ID
        [tagId], // Replace the placeholder with the actual tagId
        async (innertx, results) => {
          if (results && results.rowsAffected > 0) {
            resolve(true); // Successfully deleted
          } else {
            resolve(false); // No rows were deleted (note might not exist)
          }
        },
        error => {
          reject(error); // Reject the promise if there is an error
        },
      );
    });
  });
};


export const initialBrowseData = async () => {
  try {

    const response = await fetch(
      `${Environment.middleWareUrl}/CommonData/GetBrowseDetails`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
      },
    );

    if (!response.ok) {
      throw new Error('Network response was not ok');
    }

    const responseData = await response.json();

    await localdbBrowse(responseData);
    return responseData;
  } catch (error) {
    throw error;
  }
};

export const localdbBrowse = async (responseData) => {
  if (!responseData?.[0]?.objects?.length) {
    return;
  }

  const browseItems = responseData[0].objects;

  // Prepare formatted data
  const formattedItems = browseItems.map(item => ({
    browse_id: item.browse_id ?? 0,
    browse_details: JSON.stringify(item.browse_details ?? [])
  }));

  const columns = ['browse_id', 'browse_details'];

  // Build placeholders and params
  const placeholders = formattedItems.map(() => `(${columns.map(() => '?').join(', ')})`).join(', ');
  const params = formattedItems.flatMap(item => columns.map(col => item[col]));

  // Single transaction / single executeSql
  db.transaction(
    tx => {
      tx.executeSql(
        `INSERT INTO browse (${columns.join(', ')})
          VALUES ${placeholders}
          ON CONFLICT (browse_id) DO UPDATE SET browse_details = excluded.browse_details`,
        params
      );
    },
    error => {},
    () =>{}
  );
};


export const downloadPreferences = async () => {
  try {
    const response = await getPreferenceAync();
    const insert_body = {
      objects: response?.data?.objects,
      tableName: response?.data?.tableName,
    };
    await insertOrReplaceBulkObjects(insert_body);

    const obj = insert_body?.objects?.[0];
    if (!obj) return;
    setPrefrences({
      work_order: safeParse(obj.work_order_preferences),
      equipment: safeParse(obj.equipment_preferences),
      customer: safeParse(obj.customer_preferences),
      contact: safeParse(obj.contact_preferences),
    });
  } catch (error) {
    console.error('Error in localdbAllTechnicians:', error.message);
  }
};

const getPreferenceAync = async () => {
  try {
    const response = await fetch(
      Environment.middleWareUrl + `/Maintenance/GetDivisionPreferences`,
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

export const downloadMasterFields = async () => {
  try {
    const response = await getMasterFields();
    const insert_body = {
      objects: response?.objects,
      tableName: response?.tableName,
    };

    await insertOrReplaceBulkObjects(insert_body);
  } catch (error) {
    console.error('Error in localdbAllTechnicians:', error.message);
  }
};

export const getMasterFields = async () => {
  try {
    const response = await fetch(
      Environment.middleWareUrl + `/Maintenance/Download/Master_fields`,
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

export const getWoCaliculations = async (interfacenumber,column_values) => {
  try {
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${getToken()}`,
    };

    const url =
      Environment.middleWareUrl +
      `/CommonData/GetCalculation?interface_number=${interfacenumber}&columns=${column_values}`;

    const res = await ReactNativeBlobUtil.fetch(APIMETHODS.GET, url, headers)
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};


export const searchWorkordersBasedCustomerApi = async ({custInterfaceId, pageNo=1, pageSize=10, searchTerm}) => {
  try {
    const query = searchTerm
      ? `custNo=${custInterfaceId}&Search=${encodeURIComponent(searchTerm)}`
      : `custNo=${custInterfaceId}&pageNumber=${pageNo}&pageSize=${pageSize}`;
    const response = await fetch(
      Environment.middleWareUrl +
      `/CommonData/WorkOrder/List/Customer?${query}`,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
      },
    );
    
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    const responseData = await response.json(); // Parse response data
    return responseData
  } catch (error) {
    throw error;
  }
}

export const ProcessTechDataApi = async (data) => {
  try {
    const response = await fetch(
      Environment.middleWareUrl + `/CommonData/ProcessTechData`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(data)
      },
    );

    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    const responseData = await response.json(); // Parse response data

    if (responseData?.length > 0) {
      return responseData
    }
  } catch (error) {
    throw error;
  }
}

export const ProcessTechEnrichedDataApi = async (data) => {

  try {
    const response = await fetch(
      Environment.middleWareUrl + `/CommonData/ProcessTechDataSync`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(data)
      },
    );

    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    const responseData = await response.json(); // Parse response data
console.log(responseData, 'fjgddrhg', response);
    return responseData
  } catch (error) {
    throw error;
  }
}

export const processWoAttachmentApi = async (workorderNo) => {
  try {
    const response = await fetch(
      Environment.middleWareUrl + `/CommonData/Workorders/ProcessAttachments?woNo=${workorderNo}`,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
      },
    );

    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    const responseData = await response.json(); // Parse response data
      console.log('processWoAttachmentApi response:', responseData); // Debug log

    if (responseData?.length > 0) {
      return responseData
    }
  } catch (error) {
    throw error;
  }
}

export const getTechDataApi = async (workOrderNum, Tech_Id, techDate) => {
  const Sponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR]
  const formattedDate = techDate.split("T")[0];

  const inpObj = {
    TechCode: Tech_Id,
    TechDate: formattedDate,
    CallingType: 'TechCall',
    SponsorId: Sponsor,
    WoNo: workOrderNum,
  };
  try {

    const response = await fetch(
      Environment.middleWareUrl + `/CommonData/GetTechData`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },

        body: JSON.stringify(inpObj), // Convert input object to JSON string
      },
    );

    if (!response.ok) {
      throw new Error('Network response was not ok');
    }

    const responseData = await response.json(); // Parse response data
    // return
    if (!responseData?.data) throw new Error('workorder list async returned no data');

    // The caller navigates as soon as this resolves, so it goes in ahead of any
    // background sync already sitting in the write queue.
    await insertOrReplaceBulkObjects(responseData?.data, {
      priority: WritePriority.HIGH,
    });

    return responseData; // Return parsed data
  } catch (error) {
    throw error; // Propagate the error
  }
};


export const getHighestAssignment = assignments =>
  Array.isArray(assignments) && assignments.length
    ? assignments.reduce((highest, current) =>
        Number(current?.assignment_id) > Number(highest?.assignment_id) ? current : highest,
      )
    : null;

// Given a search-result work order id and its raw assignments array, looks up the
// matching local work_order/assignment rows so callers can navigate with real local ids.
export const fetchLocalWorkOrderAndAssignment = async (workOrderId, assignments) => {
  const assignment = getHighestAssignment(assignments);
  const woRow = await new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM work_order WHERE interface_number = ? LIMIT 1',
        [workOrderId],
        (_tx, res) => resolve(res.rows.length ? res.rows.item(0) : null),
        () => resolve(null),
      );
    });
  });

  const assignmentRow = assignment?.assignment_id
    ? await new Promise(resolve => {
        db.transaction(tx => {
          tx.executeSql(
            'SELECT * FROM assignment WHERE work_order_id = ? AND interface_number = ? LIMIT 1',
            [Number(woRow?.work_order_id), Number(woRow?.interface_number)],
            (_tx, res) => resolve(res.rows.length ? res.rows.item(0) : null),
            () => resolve(null),
          );
        });
      })
    : null;

  return {assignment, woRow, assignmentRow};
};

export const checkRecordExists = async (interfaceNumber) => {

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT
            EXISTS (
              SELECT 1 FROM work_order WHERE interface_number = ?
            ) AS work_order_exists`,
        [interfaceNumber],
        (_, results) => {
          const row = results.rows.item(0);
          resolve({
            workOrderExists: !!row.work_order_exists,
          });
        },
        (_, error) => {
          reject(error);
          return false;
        }
      );
    });
  });
};


export const getLocalAssignmentDetails = async (referenceId) => {
  if (referenceId == null) return null;

  const variants = attachmentIdMatchVariants(referenceId);
  if (!variants.length) return null;

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT a.work_order_id, a.interface_number, wo.customer_id
         FROM assignment a
         LEFT JOIN work_order wo ON wo.work_order_id = a.work_order_id
         WHERE a.reference_id IN (${attachmentIdPlaceholders(variants)})
         LIMIT 1`,
        variants,
        (_, results) => {
          resolve(results.rows.length ? results.rows.item(0) : null);
        },
        (_, error) => {
          console.log('[getLocalAssignmentDetails] SQL error:', error, 'variants:', variants);
          reject(error);
          return false;
        }
      );
    });
  });
};

