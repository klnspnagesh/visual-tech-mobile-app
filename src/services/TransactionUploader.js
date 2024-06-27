import { GconsoleError, GconsoleLog, GconsoleWarning } from '../Helpers/Helpers';
import { updateEquipmentAfterSync, updateWorkorderEquipment } from '../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import db from '../sqlDatabase/SqliteMainDb';
import { ACCEPT, APIMETHODS, BEARER_VALUE, CONTENT_TYPE, TOKEN, transactionType } from '../utils/constants';
import { getUserFromStorageAsync } from './LocalStorage';
import { UpdateTransactionInUUID } from './uuidOperations';
import NetInfo from '@react-native-community/netinfo';

// Set to keep track of processed transaction IDs
const processedTransactionIds = new Set();

export const uploadTransactions = async (transactionProcessFunctionComplete) => {
  const token = await getUserFromStorageAsync(TOKEN);
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);

    if (!isConnected){
      GconsoleLog('No Internet Connection',isConnected);
      return;
    }

    // Fetch transactions to be uploaded from your local storage or state
    const transactions = await getTransactions();

    // Filter out transactions that have already been processed
    const newTransactions = transactions?.filter(
      (data) => !processedTransactionIds.has(data?.transaction_id)
    );

    if (newTransactions === null){
      GconsoleLog('There are repeated transaction IDs.');
      return;
    }

    if (newTransactions.length === 0) {
      GconsoleLog('No new transactions to upload.',new Date());
      return;
    }

    const processedIdsArray = Array.from(processedTransactionIds);
    const uniqueIdsSet = new Set(processedIdsArray);

    if (uniqueIdsSet.size !== processedIdsArray.length) {
      GconsoleLog('There are repeated transaction IDs.');
      return;
    }

    for (let transaction of transactions) {
      const { request_uri, transaction_data ,server_id} = transaction;
      const jsonData = JSON.parse(transaction_data);

      const obj = {
        device_local_db_id: 2, //client side transaction id
        device_id: 12,
        action: 'post',
        uuid:server_id,
        data:jsonData.data,
        };

      // Replace with your API endpoint and transaction data
      const response = await fetch(
        request_uri,
        {
          method: APIMETHODS.POST,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${token}`,
          },
          body: JSON.stringify(obj),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to upload transaction with ID: ${transaction.transaction_id}`);
      }

      const result = await response.json();
      GconsoleLog('Transaction uploaded successfully:',result);


      // Mark transaction as processed
      processedTransactionIds.add(transaction?.transaction_id);
      updateMobileClientOnSuccessfulServerRequest(
        transaction?.transaction_id,
        result?.data,
        server_id,
        transactionType.TYPE_ADD_EQUIPMENT);
    }

  } catch (error) {
    GconsoleLog('Error uploading transactions:',error);

  } finally {
    if (transactionProcessFunctionComplete !== undefined){
      transactionProcessFunctionComplete();
    } else {
      GconsoleLog('finished transaction upload');
    }
  }
};

export const getTransactions = () => {
  return new Promise((resolve, reject) => {
    db.transaction((tx) => {
      tx.executeSql(
        'SELECT * FROM transactions WHERE server_sync=0',
        [],
        (_tx, results) => {
          const transactions = [];
          for (let i = 0; i < results.rows.length; i++) {
            transactions.push(results.rows.item(i));
          }
          resolve(transactions);
        },
        (error) => {
          reject(error);
        }
      );
    });
  });
};

export const UpdateTransactionFun = (
  transId,data) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          'UPDATE Transactions SET  server_sync = ? , transaction_data = ? WHERE transaction_id = ?',
          [true,data,transId],
          (_, results) => {
            GconsoleLog('Transactions Update Successfull:', results);
            resolve(results);
          },
          (_, error) => {
            GconsoleError('Transactions Update error:', error);
            reject(error);
          }
        );
      },
      (error) => {
        GconsoleError('Transaction error:', error);
        reject(error);
      }
    );
  });
};

export const updateMobileClientOnSuccessfulServerRequest = async (transID,data,serverID,type) =>{
  await UpdateTransactionFun(transID,JSON.stringify(data));
  await UpdateTransactionInUUID(data,transID,serverID);
  switch (type){
      case transactionType.TYPE_ADD_EQUIPMENT:
      await updateEquipmentAfterSync(data?.equipmentResponse,transID);
      await updateWorkorderEquipment(data?.equipmentResponse,transID);
      break;

      default:
      GconsoleWarning('No Switch Type Matched:', type);

      break;
    }
};



// await insertTransactionFun(
//   'equipment',
//   'add',
//   0, // Zero
//   false,
//   obj.uuid, // Client-UUID
//   requestUrl,
//   JSON.stringify(obj),
// );

