import {GconsoleLog} from '../Helpers/Helpers';
import {
  ACCEPT,
  action,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  referenceType,
  TOKEN,
} from '../utils/constants';
import {
  checkAttachmentInLocalDb,
  checkNotesDb,
  checkRecentViewDb,
  checkTagDb,
  checkWorkFlowDb,
  DeleteTransactionClientIdNotPresentAttachmentTable,
  DeleteTransactionClientIdNotPresentNotesTable,
  DeleteTransactionClientIdNotPresentTable,
  DeleteTransactionClientIdNotPresentTagTable,
  DeleteTransactionTransactionUploader,
  EditTransactionFun,
  getTransactions,
  UpdateDependentTransactionFun,
  updateMobileClientOnSuccessfulServerRequest,
} from './DbInteractor';
import {getUserFromStorageAsync} from './LocalStorage';
import NetInfo from '@react-native-community/netinfo';
import {DeleteTransaction} from './NotesService';

// Set to keep track of processed transaction IDs
const processedTransactionIds = new Set();

export const uploadTransactions = async transactionProcessFunctionComplete => {
  console.log('uploadTransactionscalledonlineoffline');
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
    const newTransactions = transactions?.filter(
      data => !processedTransactionIds.has(data?.transaction_id),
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

    if (transactions[0].table_name === 'Notes') {
      const jsonData = await JSON.parse(transactions[0].transaction_data);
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
          transactions[0].transaction_type === 'Add'
            ? 'Add Notes'
            : 'Edit Notes');
    } else if (transactions[0].table_name === 'work_order') {
      const jsonData = await JSON.parse(transactions[0].transaction_data);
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
          transactions[0].transaction_type === 'Add'
            ? 'Add WORK ORDER'
            : 'Edit WORK ORDER');
    } else if (transactions[0].table_name === 'equipment') {
      const jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = {
        device_local_db_id: transactions[0].transaction_id, // client side transaction id
        device_id:referenceType?.device_id,
        action: action.POST,
        uuid: transactions[0].client_id,
        reference_type: referenceType.EQUIPMENT,
        data: jsonData.data,
      };
      (clientUuid = await transactions[0].client_id);
        (transType =
          transactions[0].transaction_type === 'Add'
            ? 'Add Equipment'
            : 'Edit Equipment');
    } else if (transactions[0].table_name === 'tags') {
      const jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = {
        device_local_db_id: transactions[0].transaction_id,
        device_id: referenceType?.device_id,
        action: action.POST,
        uuid: transactions[0].client_id,
        reference_type:referenceType.TAG,
        data: jsonData,
      };
      (clientUuid = await transactions[0].client_id),
        (transType =
          transactions[0].transaction_type === 'Add'
            ? 'Add Tags'
            : 'Edit Tags');
    } else if (transactions[0].table_name === 'work_order_workflow') {
      const jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = jsonData;
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === 'Add'
          ? 'Add work_order_workflow'
          : 'Edit work_order_workflow';
    } else if (transactions[0].table_name === 'work_order_workflow_steps') {
      const jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = jsonData;
      (clientUuid = await transactions[0].client_id),
        (transType =
          transactions[0].transaction_type === 'Add'
            ? 'Add work_order_workflow_steps'
            : 'Edit work_order_workflow_steps');
    } else if (transactions[0].table_name === 'attachment') {
      const jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = jsonData;
      (clientUuid = await transactions[0].client_id),
        (transType =
          transactions[0].transaction_type === 'Add'
            ? 'Add attachment'
            : 'Edit attachment');
    } else if (transactions[0].table_name === 'step complete') {
      const jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = jsonData;
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === 'Add'
          ? 'Add step complete'
          : 'Edit step complete';
    } else if (transactions[0].table_name === 'Memory Board Note') {
      const jsonData = await JSON.parse(transactions[0].transaction_data);
      bodyData = jsonData;
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === 'Add'
          ? 'Add Memory Board Note'
          : 'Edit Memory Board Note';
    } else if (transactions[0].table_name === 'Notes Delete') {
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === 'Delete'
          ? 'Notes Delete'
          : 'Unknown Action';
    } else if (transactions[0].table_name === 'Tag Delete') {
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === 'Delete'
          ? 'Tag Delete'
          : 'Unknown Action';
    } else if (transactions[0].table_name === 'workorder_workflow Delete') {
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === 'Delete'
          ? 'Workflow Delete'
          : 'Unknown Action';
    } else if (transactions[0].table_name === 'Memory Board Note Delete') {
      clientUuid = await transactions[0].client_id;
      transType =
        transactions[0].transaction_type === 'Delete'
          ? 'Memory Board Note Delete'
          : 'Unknown Action';
    } else {
    }
    const apiMethod =
      transType === 'Notes Delete' ||
      transType === 'Tag Delete' ||
      transType === 'Workflow Delete' ||
      transType === 'Memory Board Note Delete'
        ? APIMETHODS.DELETE
        : APIMETHODS.POST;

    const fetchOptions = {
      method: apiMethod,
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${token}`,
      },
    };

    if (apiMethod !== APIMETHODS.DELETE) {
      fetchOptions.body = JSON.stringify(bodyData);
    }

    console.log('fetchOptions999TTTTT', fetchOptions);

    let response;
    try {
      response = await fetch(transactions[0].request_uri, fetchOptions);
    } catch (error) {
      GconsoleLog('Fetch request failed:', error);
    }

    if (transactions[0].table_name === 'attachment') {
      // Check if the attachment ID exists in the local DB
      const isAttachmentPresent = await checkAttachmentInLocalDb(
        transactions[0].client_id,
      );

      if (!isAttachmentPresent) {
        GconsoleLog(
          `Attachment with ID ${transactions[0].client_id} is not present in the local database.`,
        );
        return;
      }
    }

    if (transactions[0].table_name === 'workorder_workflow Delete') {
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

    if (transactions[0].table_name === 'Tag Delete') {
      // Check if the attachment ID exists in the local DB
      const isWorkFlowPresent = await checkTagDb(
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

    if (transactions[0].transType === 'Notes Delete') {
      const isWorkFlowPresent = await checkNotesDb(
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

    if (transType === 'Memory Board Note Delete') {
      const isWorkFlowPresent = await checkRecentViewDb(
        transactions[0].client_id,
        transactions[0].index_id,
      );

      if (!isWorkFlowPresent) {
        GconsoleLog(
          `Memory Board Note Delete ${transactions[0].client_id} is not present in the local database.`,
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
      } catch (error) {
        console.error('Error parsing transaction_data:', error);
      }
    }

    if (!response.ok) {
      throw new Error(
        `Failed to upload transaction with ID: ${transactions[0].transaction_id}`,
      );
    }

    const result = await response.json();

    // if (response.status === 400 &&  transType === 'Tag Delete' ){
    //   await DeleteTransactionTransactionUploader(clientUuid);
    //   return;
    // }

    // GconsoleLog('Transaction uploaded successfully:', result);

    // Mark transaction as processed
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
    } else {
      GconsoleLog('finished transaction upload');
    }
  }
};
