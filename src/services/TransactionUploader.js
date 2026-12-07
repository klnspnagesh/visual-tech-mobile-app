import { MathTruncHandler, MathTruncStringHandler } from '../components/MathTruncHandler';
import { GconsoleLog } from '../Helpers/Helpers';
import { useTabData } from '../navigation/CreateTopTabContext/TabDataContext';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import { fetchOpenWoList } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { setIsOfflineSyncing, useLoginDetailsStore } from '../store/globalStore';
import {
  action,
  APIMETHODS,
  LINK_RELATION_BULK,
  notesTagsTypes,
  referenceType,
  tableName,
  transactionType,
} from '../utils/constants';
import Strings from '../utils/Strings';
import {
  DeleteTransactionTransactionUploader,
  getTransactions,
  UpdateTransactionFunOfflineDelete,
    updateMobileClientOnSuccessfulServerRequest,
} from './DbInteractor';
import { syncPendingRename, uploadPendingBlobAttachment } from './AttachmentServices';
import NetInfo from '@react-native-community/netinfo';
import apiClient, { middlewareApi } from './ApiClient';
import {
  getWorkOrderIdForWorkflowActivity,
  resyncActivityLinesForWorkOrder,
} from '../sqlDatabase/LocalDbComponents/localdbTimeSheet';
import {
  getQueuedLinkRelationTransactions,
  isLinkPayloadReady,
} from '../sqlDatabase/LocalDbComponents/DbLinkRelation';

import { resolveOfflineIds } from './OfflineIdResolver';
import { buildCreateTaskBody } from './TaskService';
import { getWorkOrderInterfaceNumber } from '../sqlDatabase/LocalDbComponents/DbTask';
import { hasAlphabets } from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import { apiErrorMessage, setWoStatusSync, WO_STATUS_SYNC } from '../store/WoStatusSyncStore';

// The work order a queued status change is for (transaction_data { work_order, status }, from wostatusasync).
const queuedStatusWorkOrder = transaction => {
  try {
    const data = typeof transaction?.transaction_data === 'string'
      ? JSON.parse(transaction.transaction_data)
      : transaction?.transaction_data;
    return data?.work_order ?? null;
  } catch {
    return null;
  }
};

const isNetworkError = err => {
  const msg = String(err?.message || err || '');
  return /network request failed|failed to fetch|unable to resolve host|no address associated with hostname|timed? ?out/i.test(msg);
};

// The work order whose activity_line timeline BE changed when it applied this transaction,
// or null. Lunch-task labor calls are skipped: they carry the task number, not a work order.
const laborTimelineWorkOrderId = async transaction => {
  let data = null;
  try { data = JSON.parse(transaction.transaction_data); } catch { }
  switch (transaction.table_name) {
    case tableName?.labor_status_change:
      return data?.reference_type === notesTagsTypes.unapplied_time ? null : data?.workorder_id ?? null;
    case tableName?.workflow_complete:
      return String(data?.Type) === '1' ? getWorkOrderIdForWorkflowActivity(data?.woWorkflowid) : null;
    case tableName?.workorder_workflow_Delete:
      return transaction.request_uri?.match(/[?&]work_order_id=([^&]+)/)?.[1] ?? null;
    default:
      return null;
  }
};

// A queued link change whose equipment ids are all server ids (not offline uuids).
const isLinkTransactionReady = transaction => {
  try {
    return isLinkPayloadReady(JSON.parse(transaction.transaction_data || '{}'));
  } catch {
    return false;
  }
};

// Sends queued link_relation changes in one /Maintenance/LinkRelation/Bulk request and
// applies each response item (matched by `index`) to its transaction. An item the server
// turned down is dropped: it would fail on every retry, and the next Equipment Info refresh
// puts the server's links back. Returns {refused} when the server refused the whole
// request (HTTP error with a response), and the ids of transactions the response left
// out, which stay queued. A request that never reached the server throws.
// OLD: each change was POSTed on its own to request_uri (/Maintenance/linkrelation/add).
const uploadLinkRelationBatch = async batch => {
  const prepared = [];
  for (const transaction of batch) {
    prepared.push(await buildPayload(transaction));
  }
  let resJson;
  try {
    const response = await middlewareApi.post(
      LINK_RELATION_BULK,
      prepared.map(p => p.bodyData),
    );
    resJson = response.data;
  } catch (err) {
    if (err.response) {
      return { refused: true, leftIds: [] };
    }
    throw err;
  }
  const rows = Array.isArray(resJson?.data) ? resJson.data : [];
  const leftIds = [];
  for (let i = 0; i < batch.length; i++) {
    const transaction = batch[i];
    const { transType, clientUuid } = prepared[i];
    const row = rows.find(r => Number(r?.index) === i);
    if (!row) {
      leftIds.push(transaction.transaction_id);
      continue;
    }
    try {
      if (row.success && row.result?.success) {
        await updateMobileClientOnSuccessfulServerRequest(
          transaction.transaction_id,
          clientUuid,
          row.result?.data ?? null,
          clientUuid,
          transType,
          transaction.table_name,
          transaction.transaction_data,
          transaction.request_uri,
        );
      } else {
        await UpdateTransactionFunOfflineDelete(
          transaction.transaction_id,
          transaction.transaction_data,
        );
      }
    } catch (err) {
      console.error(
        'Error occurred while processing transaction:',
        { transaction_id: transaction.transaction_id, table_name: transaction.table_name, transType },
        err?.message,
        err?.stack,
      );
    }
  }
  return { refused: false, leftIds };
};

// One upload run at a time. Callers (reconnect, Settings sync, work order
// create) can fire together, and two loops reading the same queue both send
// the oldest unsynced row before either marks it synced, so the server gets
// that change twice. A call made while a run is in flight shares that run;
// it also asks for one more pass afterwards, so a change queued during the
// run is not left behind until the next trigger.
let inFlightUpload = null;
let uploadRequestedAgain = false;

export const uploadTransactions = () => {
  if (inFlightUpload) {
    uploadRequestedAgain = true;
    return inFlightUpload;
  }
  inFlightUpload = (async () => {
    try {
      do {
        uploadRequestedAgain = false;
        await runUploadTransactions();
      } while (uploadRequestedAgain);
    } finally {
      inFlightUpload = null;
      uploadRequestedAgain = false;
    }
  })();
  return inFlightUpload;
};

const runUploadTransactions = async () => {
  try {
    const isConnected = await NetInfo.fetch().then(
      state => state.isConnected,
    );

    if (!isConnected) {
      GconsoleLog('No Internet Connection');
      return;
    }
    setIsOfflineSyncing(true);
    const failedTransactionIds = [];
    let laborLaneBlocked = false;
    // Set when the server refuses a multi-change link request; the rest of this run's
    // link changes then go one per request, so only the bad one is dropped.
    let linkBulkRefused = false;
    let heldInRun = false;
    let syncedInRun = 0;
    const laborTimelineWorkOrderIds = new Set();
    while (true) {
      let transaction = await getTransactions(failedTransactionIds);
      transaction = transaction[0] ? transaction[0] : null;
      // console.log(transaction,`process 1` )
      if (!transaction) {
        break;
      }

      // WO status updates are held too: Departed's status change is refused by BE while the
      // assignment's schedule record is still open, which the held Departed call would close.
      if (
        laborLaneBlocked &&
        (transaction.table_name === tableName?.labor_status_change ||
          transaction.table_name === tableName?.update_workorder_status)
      ) {
        failedTransactionIds.push(transaction.transaction_id);
        continue;
      }

      try {
        // Link changes go up together in one bulk request. One whose equipment is still an
        // offline uuid goes alone (as before, the server refuses it and it is dropped).
        if (transaction.table_name === tableName?.link_relation) {
          let batch = [transaction];
          if (!linkBulkRefused && isLinkTransactionReady(transaction)) {
            const queued = await getQueuedLinkRelationTransactions(failedTransactionIds);
            const ready = queued.filter(isLinkTransactionReady);
            if (ready.length) {
              batch = ready;
            }
          }
          try {
            const { refused, leftIds } = await uploadLinkRelationBatch(batch);
            if (refused && batch.length > 1) {
              linkBulkRefused = true;
            } else if (refused) {
              await UpdateTransactionFunOfflineDelete(
                transaction.transaction_id,
                transaction.transaction_data,
              );
            }
            failedTransactionIds.push(...leftIds);
          } catch (err) {
            failedTransactionIds.push(...batch.map(t => t.transaction_id));
            throw err;
          }
          continue;
        }

        // Blob attachment — needs SAS upload flow, cannot use normal fetch.
        if (transaction.table_name === tableName?.attachment) {
          const txData = transaction.transaction_data
            ? JSON.parse(transaction.transaction_data)
            : {};
          if (txData?.is_rename) {
            await syncPendingRename(transaction);
            continue;
          }
          if (txData?.local_uri) {
            await uploadPendingBlobAttachment(transaction);
            continue;
          }
        }

        if (transaction.table_name === tableName?.workflow_complete) {
          let woWorkflowid;
          try {
            woWorkflowid = JSON.parse(transaction.transaction_data || '{}')?.woWorkflowid;
          } catch {}
          if (
            woWorkflowid === null ||
            woWorkflowid === undefined ||
            String(woWorkflowid).trim() === '' ||
            String(MathTruncStringHandler(String(woWorkflowid).trim())) === '0'
          ) {
            await UpdateTransactionFunOfflineDelete(
              transaction.transaction_id,
              transaction.transaction_data,
            );
            continue;
          }
        }

        const {
          bodyData,
          transType,
          clientUuid,
          fetchOptions,
        } = await buildPayload(transaction);

        // console.log(transType,
        //   clientUuid,
        //   fetchOptions,`process 2 ${transaction.transaction_id}`)
        const resolved = await resolveOfflineIds(transaction, fetchOptions.body);
        if (resolved.held) {
          heldInRun = true;
          failedTransactionIds.push(transaction.transaction_id);
          continue;
        }
        let response;
        try {
          response = await apiClient({
            url: resolved.url,
            method: fetchOptions.method,
            data: resolved.body,
            _offlineResolved: true,
          });
          syncedInRun++;
        } catch (err) {
          if (err.response) {
            if (transaction.table_name === tableName?.attachment) {
              // Server rejected the attachment (e.g. 500 duplicate UUID).
              // Remove it from the queue so it doesn't block other syncs.
              await DeleteTransactionTransactionUploader(transaction.client_id);
              continue;
            }
            if (transaction.table_name === tableName?.link_relation) {
              // Server refused the link change (BadRequest): it would fail on every retry.
              // Drop it; the next Equipment Info refresh puts the server's links back.
              await UpdateTransactionFunOfflineDelete(
                transaction.transaction_id,
                transaction.transaction_data,
              );
              continue;
            }
            if (transaction.table_name === tableName?.update_workorder_status) {
              // A queued status change the ERP refused: red sync icon with the ERP's own text.
              setWoStatusSync(queuedStatusWorkOrder(transaction), WO_STATUS_SYNC.ERROR, apiErrorMessage(err));
            }
            throw new Error(
              `API failed for ${transaction.transaction_id}`,
            );
          }
          throw err;
        }
        const result = response.data;
        const notesResponse = result?.data?.notesResponse;
        if (
          transaction.table_name === tableName?.Notes &&
          (!notesResponse || typeof notesResponse !== 'object')
        ) {
          throw new Error(
            `Note rejected for ${transaction.transaction_id}: ${notesResponse}`,
          );
        }
        // The middleware answers a refused customer edit with success: false;
        // keep it queued rather than marking the edit synced.
        if (transaction.table_name === tableName?.customer && result?.success === false) {
          throw new Error(
            `Customer edit rejected for ${transaction.transaction_id}: ${result?.reason}`,
          );
        }
        // Same for a refused task (CreateTask answers success: false, as online).
        if (transaction.table_name === tableName?.task && result?.success === false) {
          throw new Error(
            `Task create rejected for ${transaction.transaction_id}: ${result?.reason || result?.message}`,
          );
        }
        // A queued status change: green when the ERP took it, red (its text) when it answered with a refusal.
        if (transaction.table_name === tableName?.update_workorder_status) {
          const refused = result?.success === false || (result?.success && !result?.data?.status);
          setWoStatusSync(
            queuedStatusWorkOrder(transaction),
            refused ? WO_STATUS_SYNC.ERROR : WO_STATUS_SYNC.SYNCED,
            refused ? result?.message : '',
          );
        }
        const timelineWoId = await laborTimelineWorkOrderId(transaction).catch(() => null);
        if (timelineWoId != null) {
          laborTimelineWorkOrderIds.add(String(timelineWoId));
        }
        // console.log(result, `process 3 `);
        try{

        const baseData = result?.data ?? result ?? null;
        const isStepComplete =
          transType === transactionType?.TYPE_ADD_STEP_COMPLETE ||
          transType === transactionType?.TYPE_ADD_AUTOMATION_STEP_COMPLETE;
        const dataToPass =
          isStepComplete && (result?.workflow_response?.length || result?.steps?.length)
            ? {
                ...baseData,
                ...(result?.workflow_response?.length && { workflow_response: result.workflow_response, updated_workflows: result.updated_workflows }),
                ...(result?.steps?.length && { steps: result.steps }),
              }
            : transaction?.table_name === tableName.equipment
            ? result
            : baseData;

        await updateMobileClientOnSuccessfulServerRequest(
          transaction.transaction_id,
          clientUuid,
          dataToPass,
          clientUuid,
          transType,
          transaction.table_name,
          transaction?.transaction_data,
          transaction?.request_uri,
        );
        // console.log(`process 4 ${transaction.transaction_id}`)
      }catch(err){
        // console.log(err,'transactionUploader_console')
        console.error(
          'Error occurred while processing transaction:',
          {transaction_id: transaction?.transaction_id, table_name: transaction?.table_name, transType},
          err?.message,
          err?.stack,
        );
      }

      } catch (err) {
        console.error(
          'Skipping transaction due to failure:',
          transaction.transaction_id,
          err,
        );

        const netState = await NetInfo.fetch();
        const networkDown = !netState.isConnected || netState.isInternetReachable === false || isNetworkError(err);
        if (networkDown) {
          break;
        }

        // Leave the transaction in the queue for the next sync attempt, but
        // don't retry it in this run so one bad transaction can't block
        // (or infinite-loop) the rest of the queue.
        failedTransactionIds.push(transaction.transaction_id);
        if (transaction.table_name === tableName?.labor_status_change) {
          laborLaneBlocked = true;
        }
      }
    }

    if (heldInRun && syncedInRun > 0) {
      uploadRequestedAgain = true;
    }

    // Some of BE's timeline writes only arrive over the socket; pull them in case it was down.
    for (const woId of laborTimelineWorkOrderIds) {
      try {
        await resyncActivityLinesForWorkOrder(woId);
      } catch (err) {
        console.error('Activity line resync failed for work order', woId, err);
      }
    }

  } catch (error) {
    GconsoleLog('Sync error:', error);
    console.error('Sync error:', error);
  } finally {
    // resetAllWorkOrdersFromStore();
    // await fetchOpenWoList()
    setIsOfflineSyncing(false);
    // transactionProcessFunctionComplete?.();
    // EventRegister.emit('check-sync-status');
  }
};

const buildPayload = async (transaction) => {
  let bodyData;
  let transType;
  let clientUuid = transaction.client_id;

  const jsonData = transaction.transaction_data
    ? JSON.parse(transaction.transaction_data)
    : null;

  /* ===============================
     TABLE CONDITIONS
  ================================ */

  if (transaction.table_name === tableName?.Notes) {
    bodyData = {
      device_local_db_id: transaction.transaction_id,
      device_id: referenceType?.device_id,
      action: action.POST,
      uuid: transaction.client_id,
      reference_type: referenceType?.NOTE,
      data: jsonData,
    };

    transType =
      transaction.transaction_type === transactionType?.TYPE_ADD
        ? transactionType?.TYPE_ADD_NOTES
        : transactionType?.TYPE_EDIT_NOTES;

  } else if (transaction.table_name === tableName?.work_order) {

    bodyData = {
      device_local_db_id: transaction.transaction_id,
      device_id: referenceType?.device_id,
      action: action.POST,
      uuid: transaction.client_id,
      reference_type: notesTagsTypes?.work_order,
      data: {...jsonData, work_order_id: transaction.transaction_type === transactionType?.TYPE_ADD ? 0 : jsonData?.work_order_id},
    };

    transType =
      transaction.transaction_type === transactionType?.TYPE_ADD
        ? transactionType?.TYPE_ADD_WORK_ORDER
        : transactionType?.TYPE_EDIT_WORK_ORDER;

  } else if (transaction.table_name === tableName?.equipment) {

    bodyData = {
      device_local_db_id: transaction.transaction_id,
      device_id: jsonData?.device_id,
      action: action.POST,
      uuid: transaction.client_id,
      reference_type: referenceType.EQUIPMENT,
      data: {...jsonData?.data, equipment_id: transaction.transaction_type === transactionType?.TYPE_ADD ? 0 : jsonData?.data?.equipment_id},
      work_order_id: jsonData?.work_order_id,
      work_order_workflow_id: jsonData?.work_order_workflow_id,
    };

    transType =
      transaction.transaction_type === transactionType?.TYPE_ADD
        ? transactionType?.TYPE_ADD_EQUIPMENT
        : transactionType?.TYPE_EDIT_EQUIPMENT;

  } else if (transaction.table_name === tableName?.work_order_equipment) {

    bodyData = { ...jsonData };

    transType =
      transaction.transaction_type === transactionType?.TYPE_ADD
        ? transactionType?.TYPE_ADD_WORKORDER_EQUIPMENT
        : transactionType?.TYPE_DELETE_WORKORDER_EQUIPMENT;

  } else if (transaction.table_name === tableName?.tags) {

    bodyData = {
      device_local_db_id: transaction.transaction_id,
      device_id: referenceType?.device_id,
      action: action?.POST,
      uuid: transaction.client_id,
      reference_type: jsonData?.referenceType,
      data: {
        work_order_id: jsonData?.work_order_id,
        referenceType: jsonData?.referenceType,
        referenceId: jsonData?.referenceId,
        name: jsonData?.name,
        color: jsonData?.color,
      },
    };

    transType =
      transaction.transaction_type === transactionType?.TYPE_ADD
        ? transactionType?.TYPE_ADD_TAGS
        : transactionType?.TYPE_EDIT_TAGS;

  } else if (transaction.table_name === tableName?.link_relation) {

    // Same payload as the online call (action 'A', 'U' or 'D'), POSTed as-is.
    bodyData = jsonData;

    transType =
      transaction.transaction_type === transactionType?.TYPE_ADD
        ? transactionType?.TYPE_ADD_LINK_RELATION
        : transaction.transaction_type === transactionType?.TYPE_EDIT
        ? transactionType?.TYPE_UPDATE_LINK_RELATION
        : transactionType?.TYPE_DELETE_LINK_RELATION;

  } else if (transaction.table_name === tableName?.parts_cart) {

    bodyData = jsonData;

    transType = transactionType?.TYPE_ADD_PARTS_CART;

  } else if (transaction.table_name === tableName?.parts_cart_delete) {

    transType =
      transaction.transaction_type === transactionType?.TYPE_DELETE
        ? transactionType?.TYPE_DELETE_PARTS_CART
        : transactionType?.TRANSACTION_UNKNOWN;

  } else if (transaction.table_name === tableName?.work_order_workflow) {

    bodyData = jsonData;

    transType =
      transaction.transaction_type === transactionType?.TYPE_ADD
        ? transactionType?.TYPE_ADD_WORK_FLOW
        : transactionType?.TYPE_EDIT_WORK_FLOW;

  } else if (transaction.table_name === tableName?.work_order_workflow_steps) {

    bodyData = jsonData;

    transType =
      transaction.transaction_type === transactionType?.TYPE_ADD
        ? transactionType?.TYPE_ADD_WORK_FLOW_STEPS
        : transactionType?.TYPE_EDIT_WORK_FLOW_STEPS;

  } else if (transaction.table_name === tableName?.attachment) {

    bodyData = jsonData;

    transType =
      transaction.transaction_type === transactionType?.TYPE_ADD
        ? transactionType?.TYPE_ADD_ATTACHMENT
        : transactionType?.TYPE_EDIT_ATTACHMENT;

  } else if (transaction.table_name === tableName?.automation_step_complete) {
    bodyData = jsonData;
    transType = transactionType?.TYPE_ADD_AUTOMATION_STEP_COMPLETE;
  } else if (transaction.table_name === tableName?.step_complete) {

    bodyData = jsonData;

    transType =
      transaction.transaction_type === transactionType?.TYPE_ADD
        ? transactionType?.TYPE_ADD_STEP_COMPLETE
        : transactionType?.TYPE_Edit_STEP_COMPLETE;

  } else if (transaction.table_name === tableName?.workflow_complete) {

    bodyData = jsonData;

    transType = transactionType?.TYPE_ADD_WORKFLOW_COMPLETE;

  }
  else if (transaction.table_name === tableName?.work_order_workflow_note) {

    bodyData = jsonData;

    transType = transactionType?.TYPE_ADD_WORKORDER_WORKFLOW_NOTE;

  }else if (transaction.table_name === tableName?.update_workorder_status) {

    bodyData = null;

    transType = transactionType?.UPDATE_WO_STATUS;

  } else if (transaction.table_name === tableName?.labor_status_change) {

    bodyData = { ...jsonData };

    transType = transactionType?.TYPE_ADD_LABOR_STATUS_CHANGE;

  } else if (transaction.table_name === tableName?.contact) {
    
    bodyData = jsonData;
    transType = transaction.transaction_type === transactionType?.TYPE_ADD
      ? transactionType?.TYPE_ADD_CONTACT
      : transactionType?.TYPE_EDIT_CONTACT;

  } else if (transaction.table_name === tableName?.task) {

    // Same body as the online CreateTask call (TaskService.createTaskAsync).
    // A task on a work order created offline was saved with that work order's
    // uuid: resolveOfflineIds swaps in its server id, and its interface number
    // is read here once the work order has synced.
    let taskData = jsonData;
    if (taskData?.reference_type === 'wo' && hasAlphabets(taskData?.reference_id)) {
      // Until the work order syncs its row holds no number, or the uuid itself;
      // a real number may contain letters (e.g. "WO-1023").
      const interfaceNumber = String(await getWorkOrderInterfaceNumber(taskData.reference_id) ?? '');
      if (interfaceNumber && interfaceNumber !== String(taskData.reference_id)) {
        taskData = {...taskData, interface_number: interfaceNumber};
      }
    }
    bodyData = buildCreateTaskBody(taskData, transaction.client_id, transaction.transaction_id);
    transType = transactionType?.TYPE_ADD_TASK;

  } else if (transaction.table_name === tableName?.customer) {

    bodyData = jsonData;
    transType = transactionType?.TYPE_EDIT_CUSTOMER;

  } else if (transaction.table_name === tableName?.update_workorder_primary_contact) {

    transType = transactionType?.UPDATE_WO_PRIMARY_CONTACT;

  } else if (transaction.table_name === tableName?.update_customer_primary_contact) {

    bodyData = jsonData;
    transType = transactionType?.UPDATE_CUSTOMER_PRIMARY_CONTACT;

  } else if (transaction.table_name === tableName?.memory_board_note) {

    bodyData = jsonData;

    transType =
      transaction.transaction_type === transactionType?.TYPE_ADD
        ? transactionType?.TYPE_ADD_MEMORY_BOARD_NOTE
        : transactionType?.TYPE_EDIT_MEMORY_BOARD_NOTE;

  } else if (transaction.table_name === tableName?.note_delete) {

    transType =
      transaction.transaction_type === transactionType?.TYPE_DELETE
        ? transactionType?.TYPE_DELETE_NOTES
        : transactionType?.TRANSACTION_UNKNOWN;

  } else if (transaction.table_name === transactionType?.TYPE_DELETE_TAG) {

    transType =
      transaction.transaction_type === transactionType?.TYPE_DELETE
        ? transactionType?.TYPE_DELETE_TAG
        : transactionType?.TRANSACTION_UNKNOWN;

  } else if (transaction.table_name === tableName?.workorder_workflow_Delete) {

    transType =
      transaction.transaction_type === transactionType?.TYPE_DELETE
        ? transactionType?.TYPE_DELETE_WORKFLOW
        : transactionType?.TRANSACTION_UNKNOWN;

    bodyData = jsonData;
  } else if (
    transaction.table_name === transactionType?.TYPE_DELETE_MEMORY_BOARD_NOTE
  ) {

    transType =
      transaction.transaction_type === transactionType?.TYPE_DELETE
        ? transactionType?.TYPE_DELETE_MEMORY_BOARD_NOTE
        : transactionType?.TRANSACTION_UNKNOWN;

  } else if (
    transaction.table_name === transactionType?.TYPE_DELETE_ATTACHMENT
  ) {

    transType =
      transaction.transaction_type === transactionType?.TYPE_DELETE
        ? transactionType?.TYPE_DELETE_ATTACHMENT
        : transactionType?.TRANSACTION_UNKNOWN;

  } else if (
    transaction.table_name === transactionType?.TYPE_DELETE_EQUIPMENT
  ) {

    transType =
      transaction.transaction_type === transactionType?.TYPE_DELETE
        ? transactionType?.TYPE_DELETE_EQUIPMENT
        : transactionType?.TRANSACTION_UNKNOWN;

  } else if (
    transaction.table_name === transactionType?.TYPE_UPDATE_WORKORDER_WORKFLOW
  ) {

    bodyData = jsonData;

    transType =
      transaction.transaction_type === transactionType?.TYPE_PUT
        ? transactionType?.TYPE_UPDATE_EQUIPMENT_WORKLFLOW
        : transactionType?.TRANSACTION_UNKNOWN;

  } else if (transaction.table_name === tableName?.update_workflow_step_contact) {

    bodyData = jsonData;

    transType = transactionType?.TYPE_UPDATE_WORKFLOW_STEP_CONTACT;

  } else if (
    transaction.table_name === transactionType?.TYPE_WORKFLOW_ORDER
  ) {

    bodyData = jsonData;

    transType =
      transaction.transaction_type === transactionType?.TYPE_EDIT
        ? transactionType?.TYPE_WORKFLOW_ORDER
        : transactionType?.TRANSACTION_UNKNOWN;
  }

  /* ===============================
     API METHOD
  ================================ */

  let apiMethod = APIMETHODS.POST;

  if (
    transType === transactionType?.TYPE_DELETE_NOTES ||
    transType === transactionType?.TYPE_DELETE_TAG ||
    transType === transactionType?.TYPE_DELETE_WORKFLOW ||
    transType === transactionType?.TYPE_DELETE_MEMORY_BOARD_NOTE ||
    transType === transactionType?.TYPE_DELETE_WORKORDER_EQUIPMENT ||
    transType === transactionType?.TYPE_DELETE_ATTACHMENT ||
    transType === transactionType?.TYPE_DELETE_EQUIPMENT ||
    transType === transactionType?.TYPE_DELETE_PARTS_CART
  ) {
    apiMethod = APIMETHODS.DELETE;
  } else if (
    transType === transactionType?.TYPE_UPDATE_EQUIPMENT_WORKLFLOW ||
    transType === transactionType?.UPDATE_WO_STATUS ||
    transType === transactionType?.UPDATE_WO_PRIMARY_CONTACT ||
    transType === transactionType?.TYPE_UPDATE_WORKFLOW_STEP_CONTACT
  ) {
    apiMethod = APIMETHODS.PUT;
  }

  const fetchOptions = {
    method: apiMethod,
  };

  if (
    apiMethod === APIMETHODS.DELETE &&
    transaction.table_name === tableName?.work_order_equipment
  ) {
    fetchOptions.body = JSON.stringify(bodyData);
    fetchOptions.method = APIMETHODS.POST;
  } else if (apiMethod === APIMETHODS.DELETE && transaction?.table_name === tableName?.workorder_workflow_Delete) {
    fetchOptions.body = JSON.stringify(bodyData);
  } else if (apiMethod !== APIMETHODS.DELETE && bodyData) {
    fetchOptions.body = JSON.stringify(bodyData);
  }

  return {
    bodyData,
    transType,
    clientUuid,
    fetchOptions,
  };
};




