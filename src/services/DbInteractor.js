import {GconsoleError, GconsoleLog, GconsoleWarning} from '../Helpers/Helpers';
import { updateAttachment } from '../sqlDatabase/LocalDbComponents/DbAttachments';
import {
  createandUpdateWoFn,
  updateWorkOrderDb,
} from '../sqlDatabase/LocalDbComponents/DbCreateUpdatewo';
import {
  updateEquipmentAfterSync,
  updateEquipmentAfterSyncEdit,
  updateWorkorderEquipment,
} from '../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import {
  insertOrUpdateNotesToDbTransactionUploader,
  upDateNotesAfterAsyn,
} from '../sqlDatabase/LocalDbComponents/DbNotes';
import {
  createandUpdateTagFn,
  updateTagFnWithUUID,
} from '../sqlDatabase/LocalDbComponents/DbTags';
import db from '../sqlDatabase/SqliteMainDb';
import {transactionType} from '../utils/constants';
import { getUserFromStorageAsync } from './LocalStorage';
import {uploadTransactions} from './TransactionUploader';
import {UpdateTransactionInUUID} from './uuidOperations';
import { UpdateWork_Order_Workflow } from './WorkFlowService';

export const updateMobileClientOnSuccessfulServerRequest = async (
  transID,
  clientId,
  data,
  serverID,
  type,
  tableName,
) => {
  // await UpdateTransactionFun(transID,data?.equipmentResponse?.equipment_id,JSON.stringify(data));
  // await UpdateTransactionInUUID(data,transID,serverID);
  console.log(transID,"chkkkkkkkk")
  console.log(clientId,"chkkkkkkkk")
  console.log(data,"chkkkkkkkk")
  console.log(serverID,"chkkkkkkkk")
  console.log(type,"chkkkkkkkk")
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
      await EditTransactionFun(
        clientId,
        tableName,
        data?.workOrderResponse?.data?.work_order_id,
      );
      await updateDependcyEndPoints(
        clientId,
        data?.workOrderResponse?.data?.work_order_id,
      );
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
      await UpdateTransactionFun(transID,data?.equipmentResponse?.equipment_id,JSON.stringify(data),data?.server_id);
      await UpdateTransactionInUUID(data, transID, clientId);
      await updateEquipmentAfterSync(data?.equipmentResponse, clientId);
      await updateWorkorderEquipment(data?.equipmentResponse, transID);
      await EditTransactionFun(
        clientId,
        tableName,
        data?.equipmentResponse?.equipment_id,
      );
      await updateDependcyEndPointsEquipment(clientId,data?.equipmentResponse?.equipment_id);
      //TODO: updateworkflowEquipment table with server side equipment id
      break;

    case transactionType.TYPE_EDIT_EQUIPMENT:
      await updateEquipmentAfterSyncEdit(data?.equipmentResponse);
      await UpdateTransactionFun(transID,data?.equipmentResponse?.equipment_id,JSON.stringify(data),data?.server_id);
      await updateWorkorderEquipment(data?.equipmentResponse, transID);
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
      await EditTransactionFun(
        clientId,
        tableName,
        data?.notesResponse?.note_id,
      );
      break;

    case transactionType.TYPE_EDIT_NOTES:
      await UpdateTransactionFun(
        transID,
        data?.notesResponse?.note_id,
        JSON.stringify(data),
      );
      await UpdateTransactionInUUID(data, transID, clientId);
      // await upDateNotesAfterAsyn(transID,data?.notesResponse,clientId,type);
      await insertOrUpdateNotesToDbTransactionUploader(data?.notesResponse);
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

      case transactionType.TYPE_ADD_WORK_FLOW:
      await UpdateTransactionFun(
        transID,
        data?.workflow?.workflowId,
        JSON.stringify(data),
      );
      await UpdateTransactionInUUID(data?.workflow, transID, clientId);
      await UpdateWork_Order_Workflow(data,clientId);
      await UpdateWork_Order_WorkflowDependency(clientId,data?.workflow?.workflowId);
      break;

      case transactionType.TYPE_ADD_WORK_FLOW_STEPS:
        await UpdateTransactionFun(
          transID,
          data?.woworkflowstepId?.workflowStepId,
          JSON.stringify(data),
        );
        await UpdateTransactionInUUID(data?.woworkflowstepId, transID, clientId);
        await UpdateWork_Order_Workflow(data,clientId);
        await updateWorkFlowSpetsDependcyEndPoints(clientId,data?.woworkflowstepId?.workflowStepId);
        break;

      case transactionType.TYPE_ADD_ATTACHMENT:
          await UpdateTransactionFun(
            transID,
            data?.attachment?.attachResponses?.attachment_id,
            JSON.stringify(data),
          );
          await UpdateTransactionInUUID(data?.attachment, transID, clientId);
          await updateAttachment(data?.attachment?.attachResponses,clientId);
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
            WHEN table_name = 'work_order_workflow' THEN 3
            WHEN table_name = 'work_order_workflow_steps' THEN 4
            WHEN table_name = 'Notes' THEN 5
            ELSE 6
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

          for (let transData of data) {
            let {transaction_id, transaction_data} = transData;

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
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = ? AND transaction_type = 'Edit' AND (client_id = ? OR index_id = ?)`,
        [tableName,clientId, clientId],
        async (_, {rows}) => {
          let data = rows.raw();
          const promises = data.map(async dataItem => {
            let url;
            let transactionData = JSON.parse(dataItem.transaction_data);
            if (tableName === 'work_order') {
              transactionData.work_order_id = responseID;
              url = dataItem?.request_uri;
            } else if (tableName === 'equipment') {
              transactionData.data.equipment_id = responseID;
              url = dataItem?.request_uri;
            } else if (tableName === 'Notes') {
              url = dataItem?.request_uri.replace(
                `id=${clientId}`,
                `id=${responseID}`,
              );
            } else {
              resolve('completed'); // Skip this item
            }

            dataItem.transaction_data = JSON.stringify(transactionData);
            return await UpdateTransactionDataFun(
              dataItem.client_id,
              dataItem.transaction_data,
              url,
            );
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
        },
      );
    });
  });
};

const updateDependcyEndPoints = async (clientUuid, serverId) => {
  console.log(clientUuid,"enter999t")
  console.log(serverId,"enter999t")

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name != 'work_order'`,
        [],
        async (_, { rows }) => {
          const data = await rows.raw();
          console.log(data,"enter999t")
          const updatePromises = []; // Store promises for updates
          for (let transData of data) {
            let requestUrl;
            let clientId = transData?.client_id;
            let transaction_data;

            if (transData?.table_name === 'equipment') {
              requestUrl = transData?.request_uri?.replace(clientUuid, serverId);
              await updateWorkorderEquipmentWOID(serverId,clientUuid);
            } else if (transData?.table_name === 'Notes') {
                // requestUrl = transData?.request_uri
                // ?.replace(`woId=${clientUuid}`, `woId=${serverId}`)
                // ?.replace(`referenceId=${clientUuid}`, `referenceId=${serverId}`);
                requestUrl = await transData?.request_uri.replace(new RegExp(clientUuid, 'g'), serverId);
            } else if (transData?.table_name === 'tags') {
              let  json = await JSON.parse(transData?.transaction_data);
              requestUrl = transData?.request_uri;
              if (json?.work_order_id === clientUuid &&  json?.referenceId === clientUuid ){
                const UpdataedData = {
                  ...json,
                  work_order_id:serverId,
                  referenceId:serverId,
                };
                transaction_data =  JSON.stringify(UpdataedData);
              }

              if (json?.work_order_id === clientUuid &&  json?.referenceType === 30 ){
                const UpdataedData = {
                  ...json,
                  work_order_id:serverId,
                };
                transaction_data =  JSON.stringify(UpdataedData);
              }

              if (json?.work_order_id === clientUuid && json?.referenceType === 10) {
                const updatedData = {
                  ...json,
                  work_order_id: serverId,
                };
                transaction_data = JSON.stringify(updatedData);
              }
            } else if (transData?.table_name === 'work_order_workflow') {
              const TransacData =  await JSON.parse(transData?.transaction_data);
              clientId = transData?.client_id;
              requestUrl = transData?.request_uri;
              let UpdatedData;
              let UpDatedTransData;
              if (TransacData?.data?.work_order_id === clientUuid){
                UpdatedData = {
                 ...TransacData?.data,
                 work_order_id:serverId,
               };
              }
              UpDatedTransData = {
               ...TransacData,
               data:UpdatedData,
             };
             transaction_data = JSON.stringify(UpDatedTransData);
            } else if (transData?.table_name === 'work_order_workflow_steps') {
              const TransacData =  await JSON.parse(transData?.transaction_data);
              clientId = transData?.client_id;
              requestUrl = transData?.request_uri;
              let UpdatedData;
              let UpDatedTransData;
              if (TransacData?.data?.work_order_id === clientUuid){
                UpdatedData = {
                 ...TransacData?.data,
                 work_order_id:serverId,
               };
              }
              UpDatedTransData = {
               ...TransacData,
               data:UpdatedData,
             };
             transaction_data = JSON.stringify(UpDatedTransData);
            } else {
              console.log('No URLs are updated for table:', transData?.table_name);
              continue;
            }

            if (requestUrl) {
              updatePromises.push(updatedTransactionListForDependentEndPoint(requestUrl, clientId,transaction_data));
            }
          }

          try {
            // Wait for all update operations to complete
            await Promise.all(updatePromises);
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};


const updateDependcyEndPointsEquipment = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name != 'equipment'`,
        [],
        async (_, { rows }) => {
          const data = await rows.raw();
          console.log(data,'enter999t111');
          const updatePromises = []; // Store promises for updates
          for (let transData of data) {
            let requestUrl;
            let clientId = transData?.client_id;
            let transaction_data;
              if (transData?.table_name === 'tags') {
              let  json = await JSON.parse(transData?.transaction_data);
              requestUrl = transData?.request_uri;
              if (json?.referenceId === clientUuid ){
                const UpdataedData = {
                  ...json,
                  referenceId:serverId,
                };
                transaction_data =  JSON.stringify(UpdataedData);
              }
            } else {
              console.log('No URLs are updated for table:', transData?.table_name);
              continue;
            }

            if (requestUrl) {
              updatePromises.push(updatedTransactionListForDependentEndPoint(requestUrl, clientId,transaction_data));
            }
          }

          try {
            // Wait for all update operations to complete
            await Promise.all(updatePromises);
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};


export const updatedTransactionListForDependentEndPoint = (
  requestUrl,
  clientId,
  transaction_data
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        let query = '';
        let queryParams = [];

        // Determine the SQL query based on whether transaction_data is provided
        if (transaction_data !== undefined) {
          query = `UPDATE Transactions SET request_uri = ?, transaction_data = ? WHERE client_id = ?`;
          queryParams = [requestUrl, transaction_data, clientId];
        } else {
          query = `UPDATE Transactions SET request_uri = ? WHERE client_id = ?`;
          queryParams = [requestUrl, clientId];
        }

        tx.executeSql(
          query,
          queryParams,
          (_, results) => {
            resolve(results);
          console.log(results,"updatedTransactionListForDependentEndPoint")

          },
          (_, error) => {
            reject(error);
           console.log(error,"updatedTransactionListForDependentEndPoint")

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


export const  UpdateTransactionDataFun = (clientId,transactionData,url) =>{
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          `UPDATE Transactions SET  transaction_data = ? , exchangeId = ? , request_uri = ? WHERE client_id = ? AND server_sync = 0 AND transaction_type = 'Edit'`,
          [transactionData,true,url,clientId],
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

export const  UpdateTransactionDataFunFor_Work_Flow = (clientId,transactionData,url) =>{
  console.log(clientId,"ellkano999t")
  console.log(transactionData,"ellkano999t")
  console.log(url,"ellkano999t")
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          `UPDATE Transactions SET  transaction_data = ? , exchangeId = ? , request_uri = ? WHERE client_id = ? AND server_sync = 0 AND table_name = 'work_order_workflow_steps'`,
          [transactionData,true,url,clientId],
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

const UpdateTransactionDataFunFor_Work_Flow_Step = (clientId,transactionData,url) =>{
  console.log(clientId,"ellkano999t")
  console.log(transactionData,"ellkano999t")
  console.log(url,"ellkano999t")
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          `UPDATE Transactions SET  transaction_data = ? , exchangeId = ? , request_uri = ? WHERE client_id = ? AND server_sync = 0 AND table_name = 'Notes'`,
          [transactionData,true,url,clientId],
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
}



export const updateWorkorderEquipmentWOID = async (WoId,clientId) => {
  try {
    db.transaction(tx => {
      tx.executeSql(
         'UPDATE work_order_equipment SET work_order_id=? WHERE work_order_id =?',
        [
          WoId,
          clientId,
        ],
        async (_tx, results) => {
          if (results.rowsAffected > 0) {
          console.log(results,'updateWorkorderEquipment');
          }
        },
        (_err, error) => console.error('Error inserting data: ', error.message),
      );
    });
  } catch (error) {
    // Handle any unexpected errors during insertion
    console.error('Error in updateWorkorderEquipment:', error);
    throw error; // Rethrow the error to propagate it upwards
  }
};

const UpdateWork_Order_WorkflowDependency = (client_id,server_id) =>{
  console.log(client_id,"pressure999t2work_order_workflow",server_id);
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'work_order_workflow_steps'`,
        [],
        async (_, { rows }) => {
          const data = await rows.raw();
          console.log(data,"pressure999t2work_order_workflow")
          const result = data.map(async (item,index)=>{
               const TransacData =  await JSON.parse(item.transaction_data);
               let clientID = item?.client_id;
               let url = item?.request_uri;
               let UpdatedData;
               let UpDatedTransData;
               if (TransacData?.data?.workorder_workflow_id === client_id){
                 UpdatedData = {
                  ...TransacData?.data,
                  workorder_workflow_id:server_id,
                };
               }
               UpDatedTransData = {
                ...TransacData,
                data:UpdatedData,
              };
              const TranDataStringify = JSON.stringify(UpDatedTransData);
              console.log(UpDatedTransData,'pressure999t2work_order_workflow');
              await UpdateTransactionDataFunFor_Work_Flow(clientID,TranDataStringify,url);
          });
          try {
            // Wait for all update operations to complete
            await Promise.all(result);
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};


const updateWorkFlowSpetsDependcyEndPoints = (client_id,server_id) =>{
  console.log(client_id,"672 NotesNotesNotes")
  console.log(server_id,"672 NotesNotesNotes")
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'Notes'`,
        [],
        async (_, { rows }) => {
          const data = await rows.raw();
          console.log(data,"672 NotesNotesNotes")
          const result = data.map(async (item,index)=>{
               const TransacData =  item.transaction_data;
               let clientID = item?.client_id;
               let url = item?.request_uri;
               const updatedURL = await url.replace(new RegExp(client_id, 'g'), server_id);
               await UpdateTransactionDataFunFor_Work_Flow_Step(clientID,TransacData,updatedURL);
          });
          try {
            // Wait for all update operations to complete
            await Promise.all(result);
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};
