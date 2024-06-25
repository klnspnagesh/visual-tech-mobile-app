import { updateEquipmentAfterSync, updateWorkorderEquipment } from '../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import db from '../sqlDatabase/SqliteMainDb';
import { ACCEPT, APIMETHODS, BEARER_VALUE, CONTENT_TYPE, TOKEN } from '../utils/constants';
import { getUserFromStorageAsync } from './LocalStorage';
import { UpdateTransactionInUUID } from './UuidDemo2';
import NetInfo from '@react-native-community/netinfo';


// Set to keep track of processed transaction IDs
const processedTransactionIds = new Set();

export const uploadTransactions = async (transactionProcessFunctionComplete) => {
  // const user = await getUserFromStorageAsync(Strings.EMPID);
  const token = await getUserFromStorageAsync(TOKEN);
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    // Fetch transactions to be uploaded from your local storage or state
    const transactions = await getTransactions();
    // Filter out transactions that have already been processed
    const newTransactions = transactions.filter(
      (data) => !processedTransactionIds.has(data?.transaction_id)
    );


    if (!isConnected){
      console.log('No Internet Connection');
      return;
    }

    if (newTransactions.length === 0) {
      console.log('No new transactions to upload.',new Date());
      return;
    }

    const processedIdsArray = Array.from(processedTransactionIds);
    const uniqueIdsSet = new Set(processedIdsArray);

    if (uniqueIdsSet.size !== processedIdsArray.length) {
      console.log('There are repeated transaction IDs.');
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
      console.log('Transaction uploaded successfully:', result);

      // Mark transaction as processed
      // export const UpdateTransactionInUUID = (item, transId, clientUUID) => {
      processedTransactionIds.add(transaction?.transaction_id);
      UpdateTransactionFun(transaction?.transaction_id);
      UpdateTransactionInUUID(result?.data,transaction?.transaction_id,server_id);
      updateEquipmentAfterSync(result?.data?.equipmentResponse,transaction?.transaction_id);
      updateWorkorderEquipment(result?.data?.equipmentResponse,transaction?.transaction_id);
    }

  } catch (error) {
    console.error('Error uploading transactions:', error);
  } finally {
    if (transactionProcessFunctionComplete !== undefined){
      transactionProcessFunctionComplete();
    } else {
      console.log('finished transaction upload');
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
  transId) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          'UPDATE Transactions SET  server_sync=? WHERE transaction_id = ?',
          [true,transId],
          (_, results) => {
            console.error('Transactions Update Successfull:', results);
            resolve(results);
          },
          (_, error) => {
            console.error('Transactions Update error:', error);
            reject(error);
          }
        );
      },
      (error) => {
        console.error('Transaction error:', error);
        reject(error);
      }
    );
  });
};


// import { updateEquipmentAfterSync, updateWorkorderEquipment } from '../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
// import db from '../sqlDatabase/SqliteMainDb';
// import { ACCEPT, APIMETHODS, BEARER_VALUE, CONTENT_TYPE, TOKEN, transactionType } from '../utils/constants';
// import { getUserFromStorageAsync } from './LocalStorage';
// import { UpdateTransactionInUUID } from './UuidDemo2';
// import NetInfo from '@react-native-community/netinfo';


// // Set to keep track of processed transaction IDs
// const processedTransactionIds = new Set();

// export const uploadTransactions = async (transactionProcessFunctionComplete) => {
//   // const user = await getUserFromStorageAsync(Strings.EMPID);
//   const token = await getUserFromStorageAsync(TOKEN);
//   try {
//     const isConnected = await NetInfo.fetch().then(state => state.isConnected);
//     // Fetch transactions to be uploaded from your local storage or state
//     const transactions = await getTransactions();
//     // Filter out transactions that have already been processed
//     const newTransactions = transactions.filter(
//       (data) => !processedTransactionIds.has(data?.transaction_id)
//     );


//     if (!isConnected){
//       console.log('No Internet Connection');
//     }

//     if (newTransactions.length === 0) {
//       console.log('No new transactions to upload.',new Date());
//       return;
//     }

//     const processedIdsArray = Array.from(processedTransactionIds);
//     const uniqueIdsSet = new Set(processedIdsArray);

//     if (uniqueIdsSet.size !== processedIdsArray.length) {
//       console.log('There are repeated transaction IDs.');
//       return;
//     }

//     for (let transaction of transactions) {
//       const { request_uri, transaction_data ,server_id} = transaction;
//       const jsonData = JSON.parse(transaction_data);

//       const obj = {
//       device_local_db_id: 2, //client side transaction id
//       device_id: 12,
//       action: 'post',
//       uuid:server_id,
//       data:jsonData.data,
//                  };

//       // Replace with your API endpoint and transaction data
//       const response = await fetch(
//         request_uri,
//         {
//           method: APIMETHODS.POST,
//           headers: {
//             'Content-Type': CONTENT_TYPE,
//             Accept: ACCEPT,
//             Authorization: `${BEARER_VALUE} ${token}`,
//           },
//           body: JSON.stringify(obj),
//         }
//       );

//       if (!response.ok) {
//         throw new Error(`Failed to upload transaction with ID: ${transaction.transaction_id}`);
//       }

//       const result = await response.json();
//       console.log('Transaction uploaded successfully:', result);

//       // Mark transaction as processed
//       // export const UpdateTransactionInUUID = (item, transId, clientUUID) => {
//       processedTransactionIds.add(transaction?.transaction_id);
//       updateMobileClientOnSuccessfulServerRequest(transaction,result,server_id,transactionType.TYPE_ADD_EQUIPMENT)
//       // UpdateTransactionFun(transaction?.transaction_id);
//       // UpdateTransactionInUUID(result?.data,transaction?.transaction_id,server_id);
//       // updateEquipmentAfterSync(result?.data?.equipmentResponse,transaction?.transaction_id);
//       // updateWorkorderEquipment(result?.data?.equipmentResponse,transaction?.transaction_id);
//     }

//   } catch (error) {
//     console.error('Error uploading transactions:', error);
//   } finally {
//     if (transactionProcessFunctionComplete !== undefined){
//       transactionProcessFunctionComplete();
//     } else {
//       console.log('finished transaction upload');
//     }
//   }
// };

// export const getTransactions = () => {
//   return new Promise((resolve, reject) => {
//     db.transaction((tx) => {
//       tx.executeSql(
//         'SELECT * FROM transactions WHERE server_sync=0',
//         [],
//         (_tx, results) => {
//           const transactions = [];
//           for (let i = 0; i < results.rows.length; i++) {
//             transactions.push(results.rows.item(i));
//           }
//           resolve(transactions);
//         },
//         (error) => {
//           reject(error);
//         }
//       );
//     });
//   });
// };

// export const UpdateTransactionFun = (
//   transId) => {
//   return new Promise((resolve, reject) => {
//     db.transaction(
//       (tx) => {
//         tx.executeSql(
//           'UPDATE Transactions SET  server_sync=? WHERE transaction_id = ?',
//           [true,transId],
//           (_, results) => {
//             console.log(results,"done9991")
//             console.error('Transactions Update Successfull:', results);
//             resolve(results);
//           },
//           (_, error) => {
//             console.error('Transactions Update error:', error);
//             reject(error);
//           }
//         );
//       },
//       (error) => {
//         console.error('Transaction error:', error);
//         reject(error);
//       }
//     );
//   });
// };



// export const updateMobileClientOnSuccessfulServerRequest = (transaction,result,type) =>{
//   console.log(transaction,"switch1");
//   console.log(result,"switch2");
//   console.log(type,"switch4");
//     switch (type){
//       case transactionType.TYPE_ADD_EQUIPMENT:
//       UpdateTransactionFun(transaction?.transaction_id);
//       UpdateTransactionInUUID(result?.data,transaction?.transaction_id);
//       updateEquipmentAfterSync(result?.data?.equipmentResponse,transaction?.transaction_id);
//       updateWorkorderEquipment(result?.data?.equipmentResponse,transaction?.transaction_id);
//       break;

//       default:
//         break;
//     }
// };
