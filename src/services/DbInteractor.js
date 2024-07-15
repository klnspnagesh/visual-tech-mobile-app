import { GconsoleError, GconsoleLog, GconsoleWarning } from '../Helpers/Helpers';
import { createandUpdateWoFn } from '../sqlDatabase/LocalDbComponents/DbCreateUpdatewo';
import { updateEquipmentAfterSync, updateWorkorderEquipment } from '../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import { upDateNotesAfterAsyn } from '../sqlDatabase/LocalDbComponents/DbNotes';
import db from '../sqlDatabase/SqliteMainDb';
import { transactionType } from '../utils/constants';
import { UpdateTransactionInUUID } from './uuidOperations';


export const updateMobileClientOnSuccessfulServerRequest = async (transID,data,serverID,type) =>{
    await UpdateTransactionFun(transID,data?.equipmentResponse?.equipment_id,JSON.stringify(data));
    await UpdateTransactionInUUID(data,transID,serverID);
    switch (type){
        case transactionType.TYPE_ADD_EQUIPMENT:
        await updateEquipmentAfterSync(data?.equipmentResponse,transID);
        await updateWorkorderEquipment(data?.equipmentResponse,transID);
        break;

        case transactionType.TYPE_ADD_NOTES:
        await UpdateTransactionFun(transID,data?.data?.note_id,JSON.stringify(data));
        await UpdateTransactionInUUID(data,transID,serverID);
        await upDateNotesAfterAsyn(transID,data,serverID,type);
        break;

        case  transactionType.TYPE_ADD_WORK_ORDER:
        await UpdateTransactionFun(transID,data?.createdWO?.work_order_id,JSON.stringify(data));
        await UpdateTransactionInUUID(data,transID,serverID);
        await createandUpdateWoFn(data?.createdWO,transID);
        break;

        default:
        GconsoleWarning('No Switch Type Matched:', type);

        break;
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
    transId,indexID,data) => {
    return new Promise((resolve, reject) => {
      db.transaction(
        (tx) => {
          tx.executeSql(
            'UPDATE Transactions SET  server_sync = ? ,index_id = ? ,transaction_data = ? WHERE transaction_id = ?',
            [true,indexID,data,transId],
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
