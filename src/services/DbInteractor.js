import { GconsoleError, GconsoleLog, GconsoleWarning } from '../Helpers/Helpers';
import { updateWorkOrderDb } from '../sqlDatabase/LocalDbComponents/DbCreateUpdatewo';
import { updateEquipmentAfterSync, updateWorkorderEquipment } from '../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import { upDateNotesAfterAsyn } from '../sqlDatabase/LocalDbComponents/DbNotes';
import db from '../sqlDatabase/SqliteMainDb';
import { transactionType } from '../utils/constants';
import { UpdateTransactionInUUID } from './uuidOperations';


export const updateMobileClientOnSuccessfulServerRequest = async (transID,clientId,data,serverID,type,tableName) =>{
  console.log(transID,"chkkkkkkkk")
  console.log(clientId,"chkkkkkkkk")
  console.log(data,"chkkkkkkkk")
  console.log(serverID,"chkkkkkkkk")
  console.log(type,"chkkkkkkkk")
    // await UpdateTransactionFun(transID,data?.equipmentResponse?.equipment_id,JSON.stringify(data));
    // await UpdateTransactionInUUID(data,transID,serverID);
    switch (type){
        case transactionType.TYPE_ADD_EQUIPMENT:
          await updateEquipmentAfterSync(data?.equipmentResponse,transID);
          await updateWorkorderEquipment(data?.equipmentResponse,transID);
        //TODO: updateworkflowEquipment table with server side equipment id
          // await UpdateTransactionFun(transID,data?.equipmentResponse?.equipment_id,JSON.stringify(data),data?.server_id);

        //TODO: update transation log table for respective edit equipment record based on uuid
          await UpdateDependentTransactionFun(data?.server_id,clientId,tableName);
        break;

        case transactionType.TYPE_EDIT_EQUIPMENT:
          await UpdateTransactionFun(transID,data?.equipmentResponse?.equipment_id,JSON.stringify(data),data?.server_id);
        break;

        case transactionType.TYPE_ADD_NOTES:
          await UpdateTransactionFun(transID,data?.data?.note_id,JSON.stringify(data));
          await UpdateTransactionInUUID(data,transID,serverID);
          await upDateNotesAfterAsyn(transID,data,serverID,type);
        break;

        case  transactionType.TYPE_ADD_WORK_ORDER:
        await UpdateTransactionFun(transID,data?.workOrderResponse?.data?.work_order_id,JSON.stringify(data?.workOrderResponse?.data),data?.workOrderResponse?.data?.work_order_id);
        await UpdateTransactionInUUID(data,transID,clientId);
        await updateWorkOrderDb(data?.workOrderResponse?.data,transID);
        await UpdateDependentTransactionFun(data?.workOrderResponse?.data?.work_order_id,clientId);
        break;

        // case  transactionType.TYPE_EDIT_WORK_ORDER:
        // await UpdateTransactionFun(transID,data?.workOrderResponse?.data?.work_order_id,JSON.stringify(data?.workOrderResponse?.data),data?.workOrderResponse?.data?.work_order_id);
        // await UpdateTransactionInUUID(data,transID,clientId);
        // await updateWorkOrderDb(data?.workOrderResponse?.data,transID);
        // break;

        default:
        GconsoleWarning('No Switch Type Matched:', type);

        break;
      }
  };

export const getTransactions = () => {
    return new Promise((resolve, reject) => {
      db.transaction((tx) => {
        tx.executeSql(
          'SELECT * FROM transactions WHERE server_sync=0 ORDER BY priority ASC',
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
    transId,indexID,data,serverId) => {
    return new Promise((resolve, reject) => {
      db.transaction(
        (tx) => {
          tx.executeSql(
            'UPDATE Transactions SET  server_sync = ? ,index_id = ? ,transaction_data = ? , server_id = ? WHERE transaction_id = ?',
            [true,indexID,data,serverId,transId],
            (_, results) => {
              GconsoleLog('Transactions Update Successfull: WO CHECK', results);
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




  export const UpdateDependentTransactionFun = (woID,clientId) => {
    //TODO : fetch edit transaction record of respective add transaction processed
    const res =   new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT * FROM Transactions WHERE client_id = ? AND server_sync = 0 AND transaction_type = 'Edit'`
            ,
            [clientId],
            (_, { rows }) => {
              let data = rows.raw();

             data.forEach(data => {
                let transactionData = JSON.parse(data.transaction_data);
                transactionData.work_order_id = woID;
                data.transaction_data = JSON.stringify(transactionData);
            });
          console.log(data,"ggg999")
          console.log(woID,"ggg999")
          console.log(clientId,"ggg999")
         for (let transData of data){
          let {transaction_id,transaction_data} = transData;
          console.log(transaction_id,woID,transaction_data,woID,"llllllllllll")
          UpdateTransactionFun(transaction_id,woID,transaction_data,woID);
         }
            resolve(data);
            },
            (_, error) => {
              reject(error);
              return true;
            }
          );
        });
      });

      console.log(res,"res for tue")


    // TODO : parse transactionData column into modal object and update equp id to handle edit api call further
    return new Promise((resolve, reject) => {
      db.transaction(
        (tx) => {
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

  export const EditTransactionFun = (clientId) => {
    //TODO : fetch edit transaction record of respective add transaction processed
    const res =   new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT * FROM Transactions WHERE client_id = ? AND server_sync = 1`
            ,
            [clientId],
            (_, { rows }) => {
              let data = rows.raw();

             data.forEach(data => {
                let transactionData = JSON.parse(data.transaction_data);
                data.transaction_data = JSON.stringify(transactionData);
            });
          console.log(data,"ggg999")
          // console.log(woID,"ggg999")
          console.log(clientId,"ggg999")
         for (let transData of data){
          let {transaction_id,transaction_data} = transData;
          // UpdateTransactionFun(transaction_id,woID,transaction_data,woID);
         }
            resolve(data);
            },
            (_, error) => {
              reject(error);
              return true;
            }
          );
        });
      });

      console.log(res,"res for tue")


    // TODO : parse transactionData column into modal object and update equp id to handle edit api call further
    return new Promise((resolve, reject) => {
      db.transaction(
        (tx) => {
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
