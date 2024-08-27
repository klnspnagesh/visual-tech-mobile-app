import {GconsoleError, GconsoleLog, GconsoleWarning} from '../Helpers/Helpers';
import {
  createandUpdateWoFn,
  updateWorkOrderDb,
} from '../sqlDatabase/LocalDbComponents/DbCreateUpdatewo';
import {
  updateEquipmentAfterSync,
  updateEquipmentAfterSyncEdit,
  updateWorkorderEquipment,
} from '../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import {insertOrUpdateNotesToDbTransactionUploader, upDateNotesAfterAsyn} from '../sqlDatabase/LocalDbComponents/DbNotes';
import {
  createandUpdateTagFn,
  updateTagFnWithUUID,
} from '../sqlDatabase/LocalDbComponents/DbTags';
import db from '../sqlDatabase/SqliteMainDb';
import {transactionType} from '../utils/constants';
import {uploadTransactions} from './TransactionUploader';
import {UpdateTransactionInUUID} from './uuidOperations';

export const updateMobileClientOnSuccessfulServerRequest = async (
  transID,
  clientId,
  data,
  serverID,
  type,
  tableName,
) => {
  console.log(transID, 'chkkkkkkkk');
  console.log(clientId, 'chkkkkkkkk');
  console.log(data, 'chkkkkkkkk');
  console.log(serverID, 'chkkkkkkkk');
  console.log(type, 'chkkkkkkkk');
  // await UpdateTransactionFun(transID,data?.equipmentResponse?.equipment_id,JSON.stringify(data));
  // await UpdateTransactionInUUID(data,transID,serverID);
  switch (type) {
    case transactionType.TYPE_ADD_WORK_ORDER:
      await UpdateTransactionFun(
        transID,
        data?.workOrderResponse?.data?.work_order_id,
        JSON.stringify(data?.workOrderResponse?.data),
        data?.workOrderResponse?.data?.work_order_id,
      );
      await UpdateTransactionInUUID(data, transID, clientId);
      await updateWorkOrderDb(data?.workOrderResponse?.data, clientId);
      await EditTransactionFun(clientId,tableName,data?.workOrderResponse?.data?.work_order_id);
      await updateDependcyEndPoints(clientId,data?.workOrderResponse?.data?.work_order_id);
      break;

    case transactionType.TYPE_EDIT_WORK_ORDER:
      await UpdateTransactionFun(
        transID,
        data?.workOrderResponse?.data?.work_order_id,
        JSON.stringify(data?.workOrderResponse?.data),
        data?.workOrderResponse?.data?.work_order_id,
      );
      await UpdateTransactionInUUID(data, transID, clientId);
      await createandUpdateWoFn(data?.workOrderResponse?.data);
      break;

    case transactionType.TYPE_ADD_EQUIPMENT:
      await UpdateTransactionFun(
        transID,
        data?.equipmentResponse?.equipment_id,
        JSON.stringify(data),
        data?.server_id,
      );
      await UpdateTransactionInUUID(data, transID, clientId);
      await updateEquipmentAfterSync(data?.equipmentResponse, clientId);
      await updateWorkorderEquipment(data?.equipmentResponse, transID);
      await EditTransactionFun(
        clientId,
        tableName,
        data?.equipmentResponse?.equipment_id,
      );
      //TODO: updateworkflowEquipment table with server side equipment id
      break;

    case transactionType.TYPE_EDIT_EQUIPMENT:
      await updateEquipmentAfterSyncEdit(data?.equipmentResponse);
      await UpdateTransactionFun(
        transID,
        data?.equipmentResponse?.equipment_id,
        JSON.stringify(data),
        data?.server_id,
      );
      await UpdateTransactionInUUID(data, transID, clientId);
      break;

    case transactionType.TYPE_ADD_NOTES:
      await UpdateTransactionFun(
        transID,
        data?.notesResponse?.note_id,
        JSON.stringify(data),
      );
      await UpdateTransactionInUUID(data, transID, clientId);
      await upDateNotesAfterAsyn(transID, data?.notesResponse, clientId, type);
      await EditTransactionFun(clientId,tableName,data?.notesResponse?.note_id);
      break;

      case transactionType.TYPE_EDIT_NOTES:
        await UpdateTransactionFun(transID,data?.notesResponse?.note_id,JSON.stringify(data));
        await UpdateTransactionInUUID(data,transID,clientId);
        // await upDateNotesAfterAsyn(transID,data?.notesResponse,clientId,type);
        await  insertOrUpdateNotesToDbTransactionUploader(data?.notesResponse);
        break;

    case transactionType.TYPE_ADD_TAGS:
      await UpdateTransactionFun(
        transID,
        data?.tag?.tagsResponse?.tag_id,
        JSON.stringify(data),
      );
      await UpdateTransactionInUUID(data?.tag, transID, clientId);
      await updateTagFnWithUUID(data?.tag?.tagsResponse, clientId);
      break;

    default:
      GconsoleWarning('No Switch Type Matched:', type);

      break;
  }
  await uploadTransactions();
};

export const getTransactions = () => {
  //TODO: select Top(1)
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM transactions WHERE server_sync = 0 ORDER BY 
          CASE 
            WHEN table_name = 'work_order' THEN 1 
            WHEN table_name = 'equipment' THEN 2 
            WHEN table_name = 'Notes' THEN 3
            ELSE 4 
          END, 
          priority ASC 
        LIMIT 1;`,
        [],
        (_tx, results) => {
          const transactions = [];
          for (let i = 0; i < results.rows.length; i++) {
            transactions.push(results.rows.item(i));
          }
          resolve(transactions);
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

export const UpdateTransactionFun = (transId, indexID, data, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE Transactions SET  server_sync = ? ,index_id = ? ,transaction_data = ? , server_id = ? WHERE transaction_id = ?',
          [true, indexID, data, serverId, transId],
          (_, results) => {
            GconsoleLog('Transactions Update Successfull:', results);
            resolve(results);
          },
          (_, error) => {
            GconsoleError('Transactions Update error:', error);
            reject(error);
          },
        );
      },
      error => {
        GconsoleError('Transaction error:', error);
        reject(error);
      },
    );
  });
};

export const UpdateDependentTransactionFun = (woID, clientId) => {
  //TODO : fetch edit transaction record of respective add transaction processed
  const res = new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE client_id = ? AND server_sync = 0 AND transaction_type = 'Edit'`,
        [clientId],
        (_, {rows}) => {
          let data = rows.raw();

          data.forEach(data => {
            let transactionData = JSON.parse(data.transaction_data);
            transactionData.work_order_id = woID;
            data.transaction_data = JSON.stringify(transactionData);
          });
          console.log(data, 'ggg999');
          console.log(woID, 'ggg999');
          console.log(clientId, 'ggg999');
          for (let transData of data) {
            let {transaction_id, transaction_data} = transData;
            console.log(
              transaction_id,
              woID,
              transaction_data,
              woID,
              'llllllllllll',
            );
            UpdateTransactionFun(transaction_id, woID, transaction_data, woID);
          }
          resolve(data);
        },
        (_, error) => {
          reject(error);
          return true;
        },
      );
    });
  });

  console.log(res, 'res for tue');

  // TODO : parse transactionData column into modal object and update equp id to handle edit api call further
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE Transactions SET  server_id = ?  WHERE client_id = ?',
          [clientId],
          (_, results) => {
            GconsoleLog('Transactions Update Successfull:', results);
            resolve(results);
          },
          (_, error) => {
            GconsoleError('Transactions Update error:', error);
            reject(error);
          },
        );
      },
      error => {
        GconsoleError('Transaction error:', error);
        reject(error);
      },
    );
  });
};

export const EditTransactionFun = async (clientId, tableName, responseID) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND transaction_type = 'Edit' AND (client_id = ? OR index_id = ?)`,
        [clientId, clientId],
        async (_, { rows }) => {
          let data = rows.raw();
          const promises = data.map(async dataItem => {
            let url;
            let transactionData = JSON.parse(dataItem.transaction_data); // No need for await

            if (tableName === 'work_order') {
              transactionData.work_order_id = responseID;
              url = dataItem?.request_uri;
            } else if (tableName === 'equipment') {
              transactionData.data.equipment_id = responseID;
              url = dataItem?.request_uri;
            } else if (tableName === 'Notes') {
              url = dataItem?.request_uri.replace(`id=${clientId}`, `id=${responseID}`);
            } else {
              console.log('no tableName');
              return null; // Skip this item
            }

            dataItem.transaction_data = JSON.stringify(transactionData);
            return await UpdateTransactionDataFun(dataItem.client_id, dataItem.transaction_data, url);
          });

          try {
            await Promise.all(promises); // Wait for all updates to complete
            resolve(data); // Resolve promise after all operations are complete
          } catch (error) {
            reject(error); // Reject promise on error
          }
        },
        (_, error) => {
          reject(error); // Reject promise on error
          return true;
        }
      );
    });
  });
};



export const updateDependcyEndPoints = async(clientUuid,serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM Transactions'
        ,
        [],
        async (_, { rows }) => {
          const data =  await rows.raw();
          let requestUrl;
          let clientId;
          console.log(data);
          for (let transData of data){
            if (transData?.table_name === 'equipment'){
              let UpdateUrl = transData?.request_uri;
              clientId = transData?.client_id;
              requestUrl = await UpdateUrl.replace(clientUuid,serverId);
            } if (transData?.table_name === 'Notes'){
              let UpdateUrl = transData?.request_uri;
              clientId = transData?.client_id;
              requestUrl = await UpdateUrl.replace(`woId=${clientUuid}`,`woId=${serverId}`).replace(`referenceId=${clientUuid}`,`referenceId=${serverId}`);
            }
          }
          console.log(requestUrl ,"requestUrl999t")
          await updatedTransactionListForDependentEndPoint(requestUrl,clientId);
          resolve(data);
        },
        (_, error) => {
          reject(error);
           console.log('error in all activity');
        }
      );
    });
  });
 };

export const updatedTransactionListForDependentEndPoint = (requestUrl,clientId) =>{
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE Transactions SET  request_uri = ?  WHERE client_id = ?`,
          [requestUrl, clientId],
          (_, results) => {
            console.log('Transactions Update Successfull:', results);
            resolve(results);
          },
          (_, error) => {
            console.error('Transactions Update error:', error);
            reject(error);
          },
        );
      },
      error => {
        console.error('Transaction error:', error);
        reject(error);
      },
    );
  });
 };


// const idForExchange = async(clientId) =>{
//   return  new Promise((resolve, reject) => {
//     db.transaction(tx => {
//       tx.executeSql(
//         `SELECT * FROM Transactions WHERE client_id = ? AND server_sync = 1`
//         ,
//         [clientId],
//         (_, { rows }) => {
//           let data = rows.raw();
//           // eslint-disable-next-line no-shadow
//           data.forEach(data => {
//             let transactionData = JSON.parse(data.transaction_data);
//              let mapedID =  transactionData.work_order_id;
//              resolve(mapedID);
//         });
//         },
//         (_, error) => {
//           reject(error);
//           return true;
//         }
//       );
//     });
//   });

// };

const UpdateTransactionDataFun = (clientId, transactionData) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE Transactions SET  transaction_data = ? , exchangeId = ? WHERE client_id = ? AND server_sync = 0 AND transaction_type = 'Edit'`,
          [transactionData, true, clientId],
          (_, results) => {
            GconsoleLog('Transactions Update Successfull:', results);
            resolve(results);
          },
          (_, error) => {
            GconsoleError('Transactions Update error:', error);
            reject(error);
          },
        );
      },
      error => {
        GconsoleError('Transaction error:', error);
        reject(error);
      },
    );
  });
};
