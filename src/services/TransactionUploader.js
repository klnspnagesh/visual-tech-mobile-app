import { MathTruncHandler } from '../components/MathTruncHandler';
import { GconsoleLog } from '../Helpers/Helpers';
import { useTabData } from '../navigation/CreateTopTabContext/TabDataContext';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import { fetchOpenWoList } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { getToken, setIsOfflineSyncing, useLoginDetailsStore } from '../store/globalStore';
import {
  ACCEPT,
  action,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  referenceType,
  tableName,
  transactionType,
} from '../utils/constants';
import Strings from '../utils/Strings';
import {
  checkAttachmentInLocalDb,
  checkEquipmentInLocalDb,
  checkNotesDb,
  checkRecentViewDb,
  checkTagDb,
  checkWorkFlowDb,
  checkWorkOrderEquipment,
  DeleteTransactionTransactionUploader,
  getTransactions,
  updateMobileClientOnSuccessfulServerRequest,
} from './DbInteractor';
import { uploadPendingBlobAttachment } from './AttachmentServices';
import NetInfo from '@react-native-community/netinfo';

export const uploadTransactions = async (
) => {
  
  try {
    const isConnected = await NetInfo.fetch().then(
      state => state.isConnected,
    );

    if (!isConnected) {
      GconsoleLog('No Internet Connection');
      return;
    }
    setIsOfflineSyncing(true);
    while (true) {
      let transaction = await getTransactions();
      transaction = transaction[0] ? transaction[0] : null;
      console.log(transaction, 'running transaction')
      if (!transaction) {
        console.log('All transactions synced');
        break;
      }

      try {
        console.log('Processing:1', transaction.transaction_id);

        // Blob attachment — needs SAS upload flow, cannot use normal fetch.
        if (transaction.table_name === tableName?.attachment) {
          const txData = transaction.transaction_data
            ? JSON.parse(transaction.transaction_data)
            : {};
          if (txData?.local_uri) {
            await uploadPendingBlobAttachment(transaction);
            continue;
          }
        }

        const {
          bodyData,
          transType,
          clientUuid,
          fetchOptions,
        } = await buildPayload(transaction, getToken());
        console.log(transType,
          clientUuid,
          fetchOptions,'api_body')
        console.log('Processing:2', transaction.transaction_id);
        
        const response = await fetch(
          transaction.request_uri,
          fetchOptions,
        );
        console.log('Processing:3', response, transaction.transaction_id);
        if (!response.ok) {
          if (transaction.table_name === tableName?.attachment) {
            // Server rejected the attachment (e.g. 500 duplicate UUID).
            // Remove it from the queue so it doesn't block other syncs.
            GconsoleLog(
              'Attachment upload rejected by server, removing from sync queue:',
              transaction.transaction_id,
            );
            await DeleteTransactionTransactionUploader(transaction.client_id);
            continue;
          }
          throw new Error(
            `API failed for ${transaction.transaction_id}`,
          );
        }
        // const isValid = await validateTransaction(transaction, transType);
        // console.log(isValid,'u4egfujbefugeuje')
        // if (!isValid) {
        //   continue; // Skip safely
        // }
console.log('Processing:4', transaction.transaction_id);
        const result = await response.json();
        try{

        const baseData = result?.data ?? result ?? null;
        const dataToPass =
          transType === transactionType?.TYPE_ADD_STEP_COMPLETE && result?.workflow_response?.length
            ? { ...baseData, workflow_response: result.workflow_response, updated_workflows: result.updated_workflows }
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
      }catch(err){
        console.log(err,'transactionUploader_console')
      }
        console.log('ProcessingCompleted:6', transaction.transaction_id);

      } catch (err) {
        GconsoleLog(
          'Stopping sync due to failure:',
          transaction.transaction_id,
          err,
        );

        break; // stop entire sync on failure
      }
    }

  } catch (error) {
    GconsoleLog('Sync error:', error);
  } finally {
    console.log('Processing:finally')

    // resetAllWorkOrdersFromStore();
    // await fetchOpenWoList()

    
    setIsOfflineSyncing(false);
    // transactionProcessFunctionComplete?.();
    // EventRegister.emit('check-sync-status');
  }
};

const buildPayload = async (transaction, token) => {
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
      reference_type: referenceType.WORK_ORDER,
      data: jsonData,
    };

    transType =
      transaction.transaction_type === transactionType?.TYPE_ADD
        ? transactionType?.TYPE_ADD_WORK_ORDER
        : transactionType?.TYPE_EDIT_WORK_ORDER;

  } else if (transaction.table_name === tableName?.equipment) {

    bodyData = {
      device_local_db_id: transaction.transaction_id,
      device_id: referenceType?.device_id,
      action: action.POST,
      uuid: transaction.client_id,
      reference_type: referenceType.EQUIPMENT,
      data: jsonData?.data,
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

  } else if (transaction.table_name === tableName?.step_complete || transaction.table_name === tableName?.workflow_complete) {

    bodyData = jsonData;

    transType =
      transaction.transaction_type === transactionType?.TYPE_ADD
        ? transactionType?.TYPE_ADD_STEP_COMPLETE
        : transactionType?.TYPE_Edit_STEP_COMPLETE;

  }else if (transaction.table_name === tableName?.work_order_workflow_note) {

    bodyData = jsonData;

    transType = transactionType?.TYPE_ADD_WORKORDER_WORKFLOW_NOTE;

  }else if (transaction.table_name === tableName?.update_workorder_status) {

    bodyData = null;

    transType = transactionType?.UPDATE_WO_STATUS;

  } else if (transaction.table_name === tableName?.contact) {
    
    bodyData = jsonData;
    transType = transaction.transaction_type === transactionType?.TYPE_ADD
      ? transactionType?.TYPE_ADD_CONTACT
      : transactionType?.TYPE_EDIT_CONTACT;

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
    transType === transactionType?.TYPE_DELETE_EQUIPMENT
  ) {
    apiMethod = APIMETHODS.DELETE;
  } else if (
    transType === transactionType?.TYPE_UPDATE_EQUIPMENT_WORKLFLOW ||
    transType === transactionType?.UPDATE_WO_STATUS ||
    transType === transactionType?.UPDATE_WO_PRIMARY_CONTACT
  ) {
    apiMethod = APIMETHODS.PUT;
  }

  const fetchOptions = {
    method: apiMethod,
    headers: {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `${BEARER_VALUE} ${token}`,
    },
  };

  if (
    apiMethod === APIMETHODS.DELETE &&
    transaction.table_name === tableName?.work_order_equipment
  ) {
    fetchOptions.body = JSON.stringify(bodyData);
    fetchOptions.method = APIMETHODS.POST;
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


const validateTransaction = async (transaction, transType) => {
  const clientId = transaction?.client_id;

  /* ===============================
     DELETE ATTACHMENT CHECK
  ================================ */
//   if (transaction.table_name === tableName?.TYPE_DELETE_ATTACHMENT) {
//     const isAttachmentPresent = await checkAttachmentInLocalDb(
//       clientId,
//       indexId,
//     );
// console.log(isAttachmentPresent,'isAttachmentPresent')
//     if (!isAttachmentPresent) {
//       GconsoleLog(
//         `Attachment with ID ${clientId} not present locally.`,
//       );
//       return false;
//     }
//   }

  /* ===============================
     DELETE EQUIPMENT CHECK
  ================================ */
  // if (transaction.table_name === tableName?.TYPE_DELETE_EQUIPMENT) {
  //   const isEquipmentPresent = await checkEquipmentInLocalDb(
  //     clientId,
  //     indexId,
  //   );

  //   if (!isEquipmentPresent) {
  //     GconsoleLog(
  //       `Equipment with ID ${clientId} not present locally.`,
  //     );
  //     return false;
  //   }
  // }

  /* ===============================
     DELETE WORKFLOW CHECK
  ================================ */
  // if (transaction.table_name === tableName?.workorder_workflow_Delete) {
  //   const isWorkFlowPresent = await checkWorkFlowDb(
  //     clientId,
  //     indexId,
  //   );

  //   if (!isWorkFlowPresent) {
  //     GconsoleLog(
  //       `Workflow with ID ${clientId} not present locally.`,
  //     );
  //     return false;
  //   }
  // }

  /* ===============================
     DELETE TAG CHECK
  ================================ */
  // if (transaction.table_name === transactionType?.TYPE_DELETE_TAG) {
  //   const isTagPresent = await checkTagDb(
  //     clientId,
  //     MathTruncHandler(indexId),
  //   );

  //   if (!isTagPresent) {
  //     GconsoleLog(
  //       `Tag with ID ${clientId} not present locally.`,
  //     );
  //     return false;
  //   }
  // }

  /* ===============================
     DELETE NOTES CHECK
  ================================ */
  // if (transType === transactionType?.TYPE_DELETE_NOTES) {
  //   const isNotePresent = await checkNotesDb(
  //     clientId,
  //     MathTruncHandler(indexId),
  //   );

  //   if (!isNotePresent) {
  //     GconsoleLog(
  //       `Note with ID ${clientId} not present locally.`,
  //     );
  //     return false;
  //   }
  // }

  /* ===============================
     DELETE MEMORY BOARD CHECK
  ================================ */
  // if (transType === transactionType?.TYPE_DELETE_MEMORY_BOARD_NOTE) {
  //   const isRecentPresent = await checkRecentViewDb(
  //     clientId,
  //     MathTruncHandler(indexId),
  //   );

  //   if (!isRecentPresent) {
  //     GconsoleLog(
  //       `Memory board note ${clientId} not present locally.`,
  //     );
  //     return false;
  //   }
  // }

  /* ===============================
     WORKORDER EQUIPMENT CHECK
  ================================ */
  // if (
  //   transType === transactionType?.TYPE_DELETE_WORKORDER_EQUIPMENT ||
  //   transType === transactionType?.TYPE_ADD_WORKORDER_EQUIPMENT
  // ) {
  //   const jsonData = transaction.transaction_data
  //     ? JSON.parse(transaction.transaction_data)
  //     : null;

  //   const isWorkOrderEquipPresent = await checkWorkOrderEquipment(
  //     clientId,
  //     indexId,
  //     jsonData?.equipments?.[0],
  //   );

  //   if (!isWorkOrderEquipPresent) {
  //     GconsoleLog(
  //       `WorkOrder Equipment ${clientId} not present locally.`,
  //     );
  //     return false;
  //   }
  // }

  /* ===============================
     EMPTY TRANSACTION CHECK
  ================================ */
  // if (transaction.transaction_data) {
  //   try {
  //     const transactionData = JSON.parse(
  //       transaction.transaction_data || '{}',
  //     );

  //     if (Object.keys(transactionData).length === 0) {
  //       await DeleteTransactionTransactionUploader(clientId);
  //       return false;
  //     }
  //   } catch (error) {
  //     GconsoleLog('Transaction JSON parse failed');
  //     return false;
  //   }
  // }

  return true;
};

