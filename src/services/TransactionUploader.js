import { MathTruncHandler } from '../components/MathTruncHandler';
import { GconsoleLog } from '../Helpers/Helpers';
import {
  ACCEPT,
  action,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  referenceType,
  tableName,
  TOKEN,
  transactionType,
} from '../utils/constants';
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
import { getUserFromStorageAsync } from './LocalStorage';
import NetInfo from '@react-native-community/netinfo';
import { EventRegister } from 'react-native-event-listeners';

// Set to keep track of processed transaction IDs
const processedTransactionIds = new Set();
const inProgressTransactionIds = new Set();

export const uploadTransactions = async transactionProcessFunctionComplete => {
  console.log('uploadTransactionscalled');
  const token = await getUserFromStorageAsync(TOKEN);
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);

    if (!isConnected) {
      GconsoleLog('No Internet Connection', isConnected);
      return;
    }
    // Fetch transactions to be uploaded from your local storage or state
    const transactions = await getTransactions();
    // Filter out transactions that have already been processed
    console.log(
      processedTransactionIds,
      transactions,
      'processedTransactionIds',
    );
    const newTransactions = transactions?.filter(
      data =>
        !processedTransactionIds.has(MathTruncHandler(data?.transaction_id)),
    );

    if (newTransactions === null) {
      GconsoleLog('There are repeated transaction IDs.');
      return;
    }

    if (newTransactions.length === 0) {
      GconsoleLog('No new transactions to upload.', new Date());
      return;
    }

    const processedIdsArray = Array.from(processedTransactionIds);
    const uniqueIdsSet = new Set(processedIdsArray);

    if (uniqueIdsSet.size !== processedIdsArray.length) {
      GconsoleLog('There are repeated transaction IDs.');
      return;
    }

    let bodyData;
    let transType;
    let clientUuid;
    console.log(transactions, 'yefdyfwdhgvwjdbvdw');
    if (transactions[0].table_name === tableName?.Notes) {
      let jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = {
        device_local_db_id: transactions[0].transaction_id, //client side transaction id
        device_id: referenceType?.device_id,
        action: action.POST,
        uuid: transactions[0].client_id,
        reference_type: referenceType?.NOTE,
        data: jsonData,
      };
      // eslint-disable-next-line no-sequences
      (clientUuid = await transactions[0].client_id),
        (transType =
          transactions[0].transaction_type === transactionType?.TYPE_ADD
            ? transactionType?.TYPE_ADD_NOTES
            : transactionType?.TYPE_EDIT_NOTES);
    } else if (transactions[0].table_name === tableName?.work_order) {
      let jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = {
        device_local_db_id: transactions[0].transaction_id, //client side transaction id
        device_id: referenceType?.device_id,
        action: action.POST,
        uuid: transactions[0].client_id,
        reference_type: referenceType.WORK_ORDER,
        data: jsonData,
      };
      (clientUuid = await transactions[0].client_id),
        (transType =
          transactions[0].transaction_type === transactionType?.TYPE_ADD
            ? transactionType?.TYPE_ADD_WORK_ORDER
            : transactionType?.TYPE_EDIT_WORK_ORDER);
    } else if (transactions[0].table_name === tableName?.equipment) {
      let jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = {
        device_local_db_id: transactions[0].transaction_id, // client side transaction id
        device_id: referenceType?.device_id,
        action: action.POST,
        uuid: transactions[0].client_id,
        reference_type: referenceType.EQUIPMENT,
        data: jsonData.data,
      };
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === transactionType?.TYPE_ADD
          ? transactionType?.TYPE_ADD_EQUIPMENT
          : transactionType?.TYPE_EDIT_EQUIPMENT;
    } else if (transactions[0].table_name === tableName?.work_order_equipment) {
      let jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = {
        ...jsonData,
      };

      (clientUuid = await transactions[0].client_id),
        (transType =
          transactions[0].transaction_type === transactionType?.TYPE_ADD
            ? transactionType?.TYPE_ADD_WORKORDER_EQUIPMENT
            : transactionType?.TYPE_DELETE_WORKORDER_EQUIPMENT);
    } else if (transactions[0].table_name === tableName?.tags) {
      let jsonData = await JSON.parse(transactions[0].transaction_data);
      // bodyData = {
      //   device_local_db_id: transactions[0].transaction_id,
      //   device_id: referenceType?.device_id,
      //   action: action.POST,
      //   uuid: transactions[0].client_id,
      //   reference_type:referenceType.TAG,
      //   data: jsonData,
      // };

      bodyData = {
        device_local_db_id: transactions[0].transaction_id,
        device_id: referenceType?.device_id,
        action: action?.POST,
        uuid: transactions[0].client_id,
        reference_type: jsonData?.referenceType,
        data: {
          work_order_id: jsonData?.work_order_id,
          referenceType: jsonData?.referenceType,
          referenceId: jsonData?.referenceId,
          name: jsonData?.name,
          color: jsonData?.color,
        },
      };

      (clientUuid = await transactions[0].client_id),
        (transType =
          transactions[0].transaction_type === transactionType?.TYPE_ADD
            ? transactionType?.TYPE_ADD_TAGS
            : transactionType?.TYPE_EDIT_TAGS);
    } else if (transactions[0].table_name === tableName?.work_order_workflow) {
      let jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = jsonData;

      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === transactionType?.TYPE_ADD
          ? transactionType?.TYPE_ADD_WORK_FLOW
          : transactionType?.TYPE_EDIT_WORK_FLOW;
    } else if (
      transactions[0].table_name === tableName?.work_order_workflow_steps
    ) {
      let jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = jsonData;
      (clientUuid = await transactions[0].client_id),
        (transType =
          transactions[0].transaction_type === transactionType?.TYPE_ADD
            ? transactionType?.TYPE_ADD_WORK_FLOW_STEPS
            : transactionType?.TYPE_EDIT_WORK_FLOW_STEPS);
    } else if (transactions[0].table_name === tableName?.attachment) {
      let jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = jsonData;
      (clientUuid = await transactions[0].client_id),
        (transType =
          transactions[0].transaction_type === transactionType?.TYPE_ADD
            ? transactionType?.TYPE_ADD_ATTACHMENT
            : transactionType?.TYPE_EDIT_ATTACHMENT);
    } else if (transactions[0].table_name === tableName?.step_complete) {
      let jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = jsonData;
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === transactionType?.TYPE_ADD
          ? transactionType?.TYPE_ADD_STEP_COMPLETE
          : transactionType?.TYPE_Edit_STEP_COMPLETE;
    } else if (transactions[0].table_name === tableName?.memory_board_note) {
      let jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = jsonData;
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === transactionType?.TYPE_ADD
          ? transactionType?.TYPE_ADD_MEMORY_BOARD_NOTE
          : transactionType?.TYPE_EDIT_MEMORY_BOARD_NOTE;
    } else if (transactions[0].table_name === tableName?.note_delete) {
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === transactionType?.TYPE_DELETE
          ? transactionType?.TYPE_DELETE_NOTES
          : transactionType?.TRANSACTION_UNKNOWN;
    } else if (
      transactions[0].table_name === transactionType?.TYPE_DELETE_TAG
    ) {
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === transactionType?.TYPE_DELETE
          ? transactionType?.TYPE_DELETE_TAG
          : transactionType?.TRANSACTION_UNKNOWN;
    } else if (
      transactions[0].table_name === tableName?.workorder_workflow_Delete
    ) {
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === transactionType?.TYPE_DELETE
          ? transactionType?.TYPE_DELETE_WORKFLOW
          : transactionType?.TRANSACTION_UNKNOWN;
    } else if (
      transactions[0].table_name ===
      transactionType?.TYPE_DELETE_MEMORY_BOARD_NOTE
    ) {
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === transactionType?.TYPE_DELETE
          ? transactionType?.TYPE_DELETE_MEMORY_BOARD_NOTE
          : transactionType?.TRANSACTION_UNKNOWN;
    } else if (
      transactions[0].table_name === transactionType?.TYPE_DELETE_ATTACHMENT
    ) {
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === transactionType?.TYPE_DELETE
          ? transactionType?.TYPE_DELETE_ATTACHMENT
          : transactionType?.TRANSACTION_UNKNOWN;
    } else if (
      transactions[0].table_name === transactionType?.TYPE_DELETE_EQUIPMENT
    ) {
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === transactionType?.TYPE_DELETE
          ? transactionType?.TYPE_DELETE_EQUIPMENT
          : transactionType?.TRANSACTION_UNKNOWN;
    } else if (
      transactions[0].table_name ===
      transactionType?.TYPE_UPDATE_WORKORDER_WORKFLOW
    ) {
      clientUuid = await transactions[0].client_id;
      let jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = jsonData;
      transType =
        transactions[0].transaction_type === transactionType?.TYPE_PUT
          ? transactionType?.TYPE_UPDATE_EQUIPMENT_WORKLFLOW
          : transactionType?.TRANSACTION_UNKNOWN;
    } else if (
      transactions[0].table_name ===
      transactionType?.TYPE_WORKFLOW_ORDER
    ) {
      clientUuid = await transactions[0].client_id;
      let jsonData = await JSON.parse(transactions[0].transaction_data);
      console.log(jsonData, 'UGWDJVJWVJVWVF');
      bodyData = jsonData;
      transType =
        transactions[0].transaction_type === transactionType?.TYPE_EDIT
          ? transactionType?.TYPE_WORKFLOW_ORDER
          : transactionType?.TRANSACTION_UNKNOWN;
    }
    else {
    }
    // const apiMethod =
    //   transType === transactionType?.TYPE_DELETE_NOTES ||
    //   transType === transactionType?.TYPE_DELETE_TAG ||
    //   transType === transactionType?.TYPE_DELETE_WORKFLOW ||
    //   transType === transactionType?.TYPE_DELETE_MEMORY_BOARD_NOTE ||
    //   transType === transactionType?.TYPE_DELETE_WORKORDER_EQUIPMENT ||
    //   transType === transactionType?.TYPE_DELETE_ATTACHMENT
    //   ? APIMETHODS.DELETE
    //   : APIMETHODS.POST;

    let apiMethod;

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
    } else if (transType === transactionType?.TYPE_UPDATE_EQUIPMENT_WORKLFLOW) {
      apiMethod = APIMETHODS.PUT;
    } else {
      apiMethod = APIMETHODS.POST;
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
      transactions[0].table_name === tableName?.work_order_equipment
    ) {
      fetchOptions.body = JSON.stringify(bodyData);
      fetchOptions.method = APIMETHODS.POST;
    } else if (apiMethod !== APIMETHODS.DELETE) {
      fetchOptions.body = JSON.stringify(bodyData);
    } else {
      /* empty */
    }
    console.log(transactions[0], fetchOptions, 'fetchOptions');
    let response;
    try {
      response = await fetch(transactions[0].request_uri, fetchOptions);
      // console.log(response,'giuefguuvfvudvuvud');
    } catch (error) {
      GconsoleLog('Fetch request failed:', error);
    }

    if (transactions[0].table_name === tableName?.TYPE_DELETE_ATTACHMENT) {
      // Check if the attachment ID exists in the local DB
      const isAttachmentPresent = await checkAttachmentInLocalDb(
        transactions[0].client_id,
        transactions[0].index_id,
      );

      if (!isAttachmentPresent) {
        GconsoleLog(
          `Attachment with ID ${transactions[0].client_id} is not present in the local database.`,
        );
        return;
      }
    }

    if (transactions[0].table_name === tableName?.TYPE_DELETE_EQUIPMENT) {
      // Check if the attachment ID exists in the local DB
      const isEquipmentPresent = await checkEquipmentInLocalDb(
        transactions[0].client_id,
        transactions[0].index_id,
      );
      if (!isEquipmentPresent) {
        GconsoleLog(
          `Equipment with ID ${transactions[0].client_id} is not present in the local database.`,
        );
        return;
      }
    }

    if (transactions[0].table_name === tableName?.workorder_workflow_Delete) {
      // Check if the attachment ID exists in the local DB
      const isWorkFlowPresent = await checkWorkFlowDb(
        transactions[0].client_id,
        transactions[0].index_id,
      );

      if (!isWorkFlowPresent) {
        GconsoleLog(
          `Attachment with ID ${transactions[0].client_id} is not present in the local database.`,
        );
        return;
      }
    }

    if (transactions[0].table_name === transactionType?.TYPE_DELETE_TAG) {
      // Check if the attachment ID exists in the local DB
      const isWorkFlowPresent = await checkTagDb(
        transactions[0].client_id,
        MathTruncHandler(transactions[0].index_id),
      );

      if (!isWorkFlowPresent) {
        GconsoleLog(
          `Attachment with ID ${transactions[0].client_id} is not present in the local database.`,
        );
        return;
      }
    }

    if (transactions[0].transType === transactionType?.TYPE_DELETE_NOTES) {
      const isWorkFlowPresent = await checkNotesDb(
        transactions[0].client_id,
        MathTruncHandler(transactions[0].index_id),
      );

      if (!isWorkFlowPresent) {
        GconsoleLog(
          `Attachment with ID ${transactions[0].client_id} is not present in the local database.`,
        );
        return;
      }
    }

    if (transType === transactionType?.TYPE_DELETE_MEMORY_BOARD_NOTE) {
      const isWorkFlowPresent = await checkRecentViewDb(
        transactions[0].client_id,
        MathTruncHandler(transactions[0].index_id),
      );

      if (!isWorkFlowPresent) {
        GconsoleLog(
          `Memory Board Note Delete ${transactions[0].client_id} is not present in the local database.`,
        );
        return;
      }
    }

    if (
      transType === transactionType?.TYPE_DELETE_WORKORDER_EQUIPMENT ||
      transType === transactionType?.TYPE_ADD_WORKORDER_EQUIPMENT
    ) {
      let jsonData = await JSON.parse(transactions[0].transaction_data);
      const isWorkFlowPresent = await checkWorkOrderEquipment(
        transactions[0].client_id,
        transactions[0].index_id,
        jsonData?.equipments[0],
      );

      if (!isWorkFlowPresent) {
        GconsoleLog(
          `WorkOrder Equipment Delete ${transactions[0].client_id} is not present in the local database.`,
        );
        return;
      }
    }

    if (transactions.length > 0) {
      try {
        const transactionData = JSON.parse(
          transactions[0].transaction_data || '{}',
        );

        if (Object.keys(transactionData).length === 0) {
          await DeleteTransactionTransactionUploader(transactions[0].client_id);
          return;
        }
      } catch (error) { }
    }

    if (!response.ok) {
      throw new Error(
        `Failed to upload transaction with ID: ${transactions[0].transaction_id}`,
      );
    }

    const result = await response.json();

    // Mark transaction as processed
    console.log('yefdyfwdhgvwjdbvdw');
    processedTransactionIds.add(transactions[0].transaction_id);
    updateMobileClientOnSuccessfulServerRequest(
      transactions[0].transaction_id,
      clientUuid,
      result?.data ?? result ?? null,
      clientUuid,
      transType,
      transactions[0].table_name,
    );
  } catch (error) {
    GconsoleLog('Error uploading transactions:', error);
  } finally {
    if (transactionProcessFunctionComplete !== undefined) {
      transactionProcessFunctionComplete();
      EventRegister.emit('check-sync-status');
    } else {
      GconsoleLog('finished transaction upload');
    }
  }
};
