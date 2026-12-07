import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import Environment from '../config/Environment';
import {getToken, useLoginDetailsStore} from '../store/globalStore';
import {generateUuidGlobal} from './Uuid';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  action,
  referenceType,
  tableName,
  transactionType,
} from '../utils/constants';
import Strings from '../utils/Strings';
import {insertTransactionFromObject, priorityValc} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import {storeOfflineTask} from '../screens/task/utils/taskLocalData';
import {TASK_LOOKUP, getTaskLookup, saveTaskLookup} from '../sqlDatabase/LocalDbComponents/DbTask';

// The rows of a dropdown response, whichever wrapper it comes in.
const toLookupRows = res =>
  Array.isArray(res) ? res : res?.data ?? res?.Data ?? res?.result ?? res?.Result ?? [];

// Online: the API's rows, saved for offline use. Offline, or when the request
// fails: the rows saved at the last login / passcode unlock.
const fetchTaskLookup = async (lookupType, request) => {
  const network = await InternetConnectionCheck();
  if (network) {
    try {
      const rows = toLookupRows(await request());
      // In the background: the copy is for the next offline use, and the
      // dropdown shouldn't wait behind other database writes (e.g. login sync).
      saveTaskLookup(lookupType, rows).catch(error =>
        console.warn(`[TaskService] saving ${lookupType} failed:`, error?.message),
      );
      return rows;
    } catch (error) {
      console.warn(`[TaskService] ${lookupType} request failed, using saved list:`, error?.message);
    }
  }
  return getTaskLookup(lookupType);
};

export const getTaskLandMarksAddressAync = async () => {
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  return fetchTaskLookup(TASK_LOOKUP.LANDMARK_ADDRESSES, async () => {
    const response = await fetch(
      Environment.middleWareUrl + `/WorkOrder/GetTaskLandMarksAddress?sponsorId=${sponsorId}`,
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
      throw new Error('Failed to fetch task landmarks address');
    }
    return response.json();
  });
};

export const CREATE_TASK_PATH = '/CommonIntegrations/CreateTask';

/**
 * The CreateTask request body. Shared with the offline queue
 * (TransactionUploader), which sends the same body once back online.
 */
export const buildCreateTaskBody = (taskData, uuid, deviceLocalDbId = 0) => ({
  device_local_db_id: deviceLocalDbId,
  device_id: referenceType?.device_id,
  action: action?.POST,
  uuid,
  sponsor_id: useLoginDetailsStore.getState()?.[Strings.SPONSOR],
  reference_type: Number(taskData?.reference_type) || 0,
  data: {
    ...taskData,
    // Keep empty on create: sending a uuid_id here made AddTask look for an
    // existing task ("task not found for given task_id/sponsor_id").
    uuid_id: taskData?.uuid_id || '',
  },
});

// Offline: the CreateTask call goes into Transactions (sent by
// TransactionUploader once back online, like an offline work order) and the
// task into the local table so it shows in the list meanwhile.
const queueCreateTask = async taskData => {
  const uuid = await generateUuidGlobal();
  await insertTransactionFromObject(
    {
      table_name: tableName.task,
      transaction_type: transactionType.TYPE_ADD,
      server_sync: false,
      client_id: uuid,
      request_uri: Environment.middleWareUrl + CREATE_TASK_PATH,
      transaction_data: JSON.stringify(taskData),
      priority: priorityValc(transactionType.TYPE_ADD),
    },
    null,
    false,
  );
  // The call is queued from here on: report the save as done even if the
  // local copy fails, or a second Save would queue (and send) the task twice.
  // It then shows in the list once it has synced.
  try {
    await storeOfflineTask(taskData, uuid);
  } catch (error) {
    console.error('[TaskService] saving the offline task locally failed:', error);
  }
  return {offline: true, uuid};
};

/**
 * Online: the server's CreateTask JSON. Offline: {offline: true, uuid}, the
 * call queued to sync later.
 */
export const createTaskAsync = async taskData => {
  const network = await InternetConnectionCheck();
  if (!network) {
    return queueCreateTask(taskData);
  }
  const uuid = await generateUuidGlobal();
  const obj = buildCreateTaskBody(taskData, uuid);
  const requestHeaders = {
    'Content-Type': CONTENT_TYPE,
    Accept: ACCEPT,
    Authorization: `${BEARER_VALUE} ${getToken()}`,
  };
  const requestBody = JSON.stringify(obj);
  const response = await fetch(
    Environment.middleWareUrl + CREATE_TASK_PATH,
    {
      method: APIMETHODS.POST,
      headers: requestHeaders,
      body: requestBody,
    },
  );
  const resJson = await response.json();
  if (!response.ok || resJson?.success === false) {
    throw new Error(resJson?.reason || resJson?.message || 'Failed to create task');
  }
  return resJson;
};

export const getTaskScheduleTypesAync = async () => {
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  return fetchTaskLookup(TASK_LOOKUP.SCHEDULE_TYPES, async () => {
    // Endpoint moved from GET ?sponsorId= to POST with a JSON body (same as web)
    const response = await fetch(
      Environment.middleWareUrl + '/Maintenance/get/scheduletypes',
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
        body: JSON.stringify({SponsorId: Number(sponsorId) || null}),
      },
    );
    if (!response.ok) {
      throw new Error('Failed to fetch task schedule types');
    }
    return response.json();
  });
};

/**
 * Saves Create Task's dropdown lists for offline use; run at login and
 * passcode unlock, like the maintenance data. Never throws.
 */
export const syncTaskDropdowns = async () => {
  await Promise.all([
    getTaskScheduleTypesAync().catch(() => null),
    getTaskLandMarksAddressAync().catch(() => null),
  ]);
};
