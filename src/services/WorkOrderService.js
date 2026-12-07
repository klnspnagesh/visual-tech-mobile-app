import {Alert, Share} from 'react-native';
import {
  APIMETHODS,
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
import Environment from '../config/Environment';
import insertOrReplaceBulkObjects, { WritePriority } from '../sqlDatabase/DownloadWoData';
import {MathTruncHandler, MathTruncStringHandler} from '../components/MathTruncHandler';
import { UseAppContext } from '../screens/AppContextLogin/LoginAppContext';

import { setPrefrences, useLoginDetailsStore, getToken } from '../store/globalStore';
import { safeParse } from '../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import { generateUuiduuidv4 } from './Uuid';
import Strings from '../utils/Strings';
import { getSharePin, initLicenseCache } from '../screens/login/pinStore';
import { ninePackApi, middlewareApi } from './ApiClient';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import { setWoStatusSync, WO_STATUS_SYNC, apiErrorMessage } from '../store/WoStatusSyncStore';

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

    const path = `/attachment/${imageId}?workorder_step=${wos_id}&workorder_workflow=${wowf_id}&customer=${custNum}&workorder=${woId}&equipment=${eqptId}&technician=${user}`;

    const res = await ninePackApi.get(path)
      .then(resp => resp.data)
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {
    console.error('[WorkOrderService] getWorkorderAttachments failed:', error);
  }
};

// The web link that opens this work order (or, with `equipObj`, this piece
// of equipment) signed in as the current user. Null when it cannot be built
// yet (the share key is still loading); the user has been told.
export const buildShareUrl = async (item, custId, equipObj = null) => {
  const User = useLoginDetailsStore.getState()?.[Strings.EMPID];
  const Password = useLoginDetailsStore.getState()?.[Strings.PSWD];
  const Company = useLoginDetailsStore.getState()?.[Strings.COMPANYID];
  const enableTrainingValue = useLoginDetailsStore.getState()?.enabled_training;
  let secretKeyforPin = getSharePin();
  if (!secretKeyforPin) {
    // License cache may still be loading (e.g. right after login); give it
    // one chance to finish instead of failing silently.
    await initLicenseCache();
    secretKeyforPin = getSharePin();
  }
  if (!secretKeyforPin) {
    console.error('Secret key missing');
    Alert.alert('Unable to Share', 'Please try again in a moment.');
    return null;
  }
  const encryptedPin = CryptoJS.AES.encrypt(Password, secretKeyforPin).toString();
  const encryptedUserName = CryptoJS.AES.encrypt(User, secretKeyforPin).toString();

  const encodedPass = encryptedPin.replace(/\//g, '_').replace(/\+/g, '-');
  const encodedUserName = encryptedUserName.replace(/\//g, '_').replace(/\+/g, '-');

  const enabledTraining =
    enableTrainingValue === true || enableTrainingValue === 'true' ? 1 : 0;

  if (equipObj) {
    const equipmentId = item?.equipmentId ?? item?.params?.equipmentId;
    return (
      Environment.shareUrl +
      `#/AddEquipments/${MathTruncStringHandler(equipmentId)}/${equipObj?.customer_id}/${encodedUserName}/${encodedPass}/0/1/${enabledTraining}`
    );
  }

  const assignIdValue =
    item?.assignment_id ??
    item?.assignId ??
    item?.assignmentId;

  const woidAndAssign = encodeURIComponent(
    `woid=${item?.id}&assign_id=${assignIdValue}`
  );

  const customerId = item?.Customer?.id ? item.Customer.id : custId;
  return (
    Environment.shareUrl +
    `#/WoDetails/${woidAndAssign}/${customerId}/${encodedUserName}/${encodedPass}/${Company}/1/${enabledTraining}`
  );
};

// The system share sheet with that link (Quick Share).
export const shareFun = async (item, custId, equipObj = null) => {
  const message = await buildShareUrl(item, custId, equipObj);
  if (!message) return;
  Share.share({ message }).catch((error) => {
    console.error('[WorkOrderService] shareFun Share.share failed:', error);
    Alert.alert('Unable to Share', 'Please try again.');
  });
};



export const wostatusasync = async (sono, status) => {
  try {
    const uuid = await generateUuiduuidv4();
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const requestPath = `/workorder/update/${MathTruncStringHandler(sono)}/${status}`;
    const requestUrl = Environment.ninePackUrl + requestPath;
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
    // Sync icon beside the status: yellow while sending (or queued offline), green when the ERP
    // accepts, red with the ERP's text when it refuses.
    setWoStatusSync(sono, WO_STATUS_SYNC.PENDING);
    if (isConnected) {
      const res = await ninePackApi.put(requestPath)
        .then(resp => resp.data)
        .then(async resJson => {
          // The API answers a refused change ("Open schedule record exists...",
          // "Status X is not a valid service order status.") with success: true
          // but no updated record in data. Report it as rejected and queue
          // nothing - retrying a refused change can't succeed, and callers must
          // not apply it locally.
          if (resJson?.success && !resJson?.data?.status) {
            setWoStatusSync(sono, WO_STATUS_SYNC.ERROR, resJson?.message);
            return {...resJson, success: false, rejected: true};
          }
          // The ERP refused the change: vtapi now answers HTTP 200 with { success: false, message: <ERP text>,
          // log_id } (it used to be a 400, handled in the catch below). Final, like that case: red icon with the
          // ERP's text, rejected, nothing queued - a retry can't succeed.
          if (resJson?.success === false) {
            setWoStatusSync(sono, WO_STATUS_SYNC.ERROR, resJson?.message);
            return {...resJson, rejected: true};
          }
          setWoStatusSync(
            sono,
            resJson.success ? WO_STATUS_SYNC.SYNCED : WO_STATUS_SYNC.ERROR,
            resJson.success ? '' : resJson?.message,
          );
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
        .catch(async _err => {
          // A non-2xx response now rejects here too (axios, unlike the old
          // fetch-based call, throws on non-2xx) - it must still queue the
          // transaction for retry, same as the falsy-success branch above,
          // or the status update is silently lost instead of retried.
          // The ERP refused it (HTTP 400 with its text): red; no answer at all: still waiting (yellow).
          const erpText = apiErrorMessage(_err);
          // A 4xx refusal with the ERP's text ({ success: false, message: "Open schedule record
          // exists. Change to COMPL not allowed." }) is final: retrying can't succeed. Report it as
          // rejected like the success-without-data case above - red icon carrying that text, nothing
          // queued - instead of throwing, which left the status modal's spinner running.
          const httpStatus = _err?.response?.status;
          if (httpStatus >= 400 && httpStatus < 500 && _err?.response?.data?.success === false) {
            setWoStatusSync(sono, WO_STATUS_SYNC.ERROR, erpText);
            return {..._err.response.data, success: false, rejected: true};
          }
          setWoStatusSync(sono, _err?.response ? WO_STATUS_SYNC.ERROR : WO_STATUS_SYNC.PENDING, erpText);
          await insertTransactionFromObject(transaction_object, null, isConnected);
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
    const requestPath = `/tag/${MathTruncHandler(tagId)}/${uuidNo}`;
    const requestUrl = Environment.ninePackUrl + requestPath;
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
      const res = await ninePackApi.delete(requestPath)
        .then(resp => resp.data)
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
        .catch(async _err => {
          // Same reasoning as wostatusasync above - a non-2xx response now
          // rejects here too, so it must still queue the transaction for
          // retry instead of silently dropping the delete.
          await insertTransactionFromObject(transaction_object, null, isConnected);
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
    const response = await middlewareApi.get('/CommonData/GetBrowseDetails');
    const responseData = response.data;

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
    // console.log('work_order_preferences raw:', obj.work_order_preferences);
    // console.log('work_order_preferences parsed:', JSON.stringify(safeParse(obj.work_order_preferences), null, 2));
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
    const response = await middlewareApi.get('/Maintenance/GetDivisionPreferences');
    return response.data;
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
    const response = await middlewareApi.get('/Maintenance/Download/Master_fields');
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getWoCaliculations = async (interfacenumber,column_values) => {
  try {
    const path = `/CommonData/GetCalculation?interface_number=${interfacenumber}&columns=${column_values}`;

    const res = await middlewareApi.get(path)
      .then(resp => resp.data)
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {
    console.error('[WorkOrderService] getWoCaliculations failed:', error);
  }
};


export const searchWorkordersBasedCustomerApi = async ({custInterfaceId, pageNo=1, pageSize=10, searchTerm}) => {
  try {
    const query = searchTerm
      ? `custNo=${custInterfaceId}&Search=${encodeURIComponent(searchTerm)}`
      : `custNo=${custInterfaceId}&pageNumber=${pageNo}&pageSize=${pageSize}`;
    const response = await middlewareApi.get(`/CommonData/WorkOrder/List/Customer?${query}`);
    return response.data;
  } catch (error) {
    throw error;
  }
}

export const ProcessTechDataApi = async (data) => {
  try {
    const response = await middlewareApi.post('/CommonData/ProcessTechData', data);
    const responseData = response.data;

    if (responseData?.length > 0) {
      return responseData
    }
  } catch (error) {
    throw error;
  }
}

// Workflows and their steps are the bulk of a work order download; they load after the details screen
// opens (downloadMissingWorkflows) instead of holding it up.
export const WORKFLOW_TABLES = ['work_order_workflow', 'work_order_workflow_step'];

// includeData: the response also carries the saved work order in `data` (GetTechData shape, without
// WORKFLOW_TABLES), so callers don't need a follow-up GetTechData call.
export const ProcessTechEnrichedDataApi = async (data, { includeData = false } = {}) => {
  const query = includeData ? `?includeData=true&exclude=${WORKFLOW_TABLES.join(',')}` : '';

  try {
    const response = await fetch(
      Environment.middleWareUrl + `/CommonData/ProcessTechDataSync${query}`,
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
    return responseData
  } catch (error) {
    throw error;
  }
}

export const processWoAttachmentApi = async (workorderNo) => {
  try {
    const response = await middlewareApi.get(`/CommonData/Workorders/ProcessAttachments?woNo=${workorderNo}`);
    const responseData = response.data;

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

    const response = await middlewareApi.post('/CommonData/GetTechData', inpObj);
    const responseData = response.data;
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


// Same result as getTechDataApi, but reuses the data a ProcessTechEnrichedDataApi(item, { includeData: true })
// call already returned; only goes back to GetTechData when that response carried no data.
export const getTechDataFromSync = async (enrichedData, workOrderNum, Tech_Id, techDate) => {
  if (!enrichedData?.data?.length) {
    return getTechDataApi(workOrderNum, Tech_Id, techDate);
  }
  await insertOrReplaceBulkObjects(enrichedData.data, {
    priority: WritePriority.HIGH,
  });
  downloadMissingWorkflows(enrichedData.data, workOrderNum);
  return enrichedData;
};

// In-flight workflow downloads by interface number, so the background download and the
// Workflows screen share one request.
const workflowDownloads = new Map();

// Downloads the work order's workflows + steps into SQLite and refreshes the card's workflow count.
export const downloadWorkOrderWorkflows = (interfaceNumber, workOrderId) => {
  const key = String(interfaceNumber ?? '');
  if (!key) return Promise.resolve(false);
  if (workflowDownloads.has(key)) return workflowDownloads.get(key);

  const download = (async () => {
    const response = await middlewareApi.post(
      `/CommonData/GetTechData?tables=${WORKFLOW_TABLES.join(',')}`,
      {
        TechCode: useLoginDetailsStore.getState()?.[Strings.TECH_ID],
        TechDate: new Date().toISOString().split('T')[0],
        CallingType: 'TechCall',
        SponsorId: useLoginDetailsStore.getState()?.[Strings.SPONSOR],
        WoNo: interfaceNumber,
      },
    );
    const tables = response?.data?.data;
    if (!tables?.length) return false;

    await insertOrReplaceBulkObjects(tables);
    if (workOrderId) {
      useWorkOrderListStore.getState().getWoStatsBasedOnId(MathTruncStringHandler(workOrderId), { workflow: true });
    }
    return true;
  })().finally(() => workflowDownloads.delete(key));

  workflowDownloads.set(key, download);
  return download;
};

// The in-flight workflow download for this work order, if any (null when none is running).
export const getPendingWorkflowDownload = interfaceNumber =>
  workflowDownloads.get(String(interfaceNumber ?? '')) ?? null;

// Starts the background workflow download when a slim (ProcessTechDataSync includeData) payload
// was saved; a full GetTechData payload already carries the workflows.
export const downloadMissingWorkflows = (tables, interfaceNumber) => {
  if (tables?.some(table => WORKFLOW_TABLES.includes(table?.tableName))) return;
  const workOrderId = tables?.find(table => table?.tableName === 'work_order')?.objects?.[0]?.work_order_id;
  downloadWorkOrderWorkflows(interfaceNumber, workOrderId).catch(error =>
    console.error('[downloadMissingWorkflows] error:', error),
  );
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
            [Number(woRow?.work_order_id), woRow?.interface_number],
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
        `SELECT a.assignment_id, a.work_order_id, a.interface_number, wo.customer_id
         FROM assignment a
         LEFT JOIN work_order wo ON wo.work_order_id = a.work_order_id
         WHERE a.reference_id IN (${attachmentIdPlaceholders(variants)})
         LIMIT 1`,
        variants,
        (_, results) => {
          resolve(results.rows.length ? results.rows.item(0) : null);
        },
        (_, error) => {
          console.error('[getLocalAssignmentDetails] SQL error:', error, 'variants:', variants);
          reject(error);
          return false;
        }
      );
    });
  });
};

