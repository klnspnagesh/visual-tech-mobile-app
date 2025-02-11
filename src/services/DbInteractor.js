import {GconsoleError, GconsoleLog, GconsoleWarning} from '../Helpers/Helpers';
import {
  insertAssignments,
  updateAssignments,
} from '../sqlDatabase/LocalDbComponents/DbAssignmentTable';
import {updateAttachment} from '../sqlDatabase/LocalDbComponents/DbAttachments';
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
import { updateStepCompleteOffline } from '../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import db from '../sqlDatabase/SqliteMainDb';
import {transactionType} from '../utils/constants';
import {getUserFromStorageAsync} from './LocalStorage';
import {uploadTransactions} from './TransactionUploader';
import {UpdateTransactionInUUID} from './uuidOperations';
import {
  UpdateWork_Order_Workflow,
  UpdateWork_Order_Workflow_Steps,
} from './WorkFlowService';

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
console.log(transID,"myid999")
console.log(clientId,"myid999")
console.log(data,"myid999")
console.log(type,"myid999")
console.log(tableName,"myid999")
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
      await updateAssignments(
        data?.workOrderResponse?.data?.assignmentData,
        clientId,
      );
      await EditTransactionFun(
        clientId,
        tableName,
        data?.workOrderResponse?.data?.work_order_id,
      );
      await updateDependcyEndPoints(
        clientId,
        data?.workOrderResponse?.data?.work_order_id,
      );

      await updateDependcyEndPointsNotes(
        clientId,
        data?.workOrderResponse?.data?.work_order_id,
      );


      await updateDependcyEndPointsStepComplete(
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
      await updateDependcyEndPointsEquipment(
        clientId,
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
        data?.workflow?.workflowData[0]?.WoWorkflow?.work_order_workflow_id,
        JSON.stringify(data),
      );
      await UpdateTransactionInUUID(data, transID, clientId);
      // await UpdateWork_Order_Workflow(data, clientId);
       await UpdateWorkFlowAfterServerDataSync(data?.workflow?.workflowData);
       await UpdateWorkFlowStepsAfterServerDataSync(data?.workflow?.workflowData);
       await UpdateWork_Order_WorkflowDependency(
        clientId,
        data?.workflow?.workflowData,
      );
       await UpdateNotesForStepsInOffline();
       await UpdateStepCompleteForStepsInOffline();
       await UpdateStepCompleteForStepsInOfflineForContent();
      break;

    // case transactionType.TYPE_ADD_WORK_FLOW_STEPS:
    //   await UpdateTransactionFun(
    //     transID,
    //     data?.woworkflowstepId?.workflowStepId,
    //     JSON.stringify(data),
    //   );
    //   await UpdateTransactionInUUID(data?.woworkflowstepId, transID, clientId);
    //   await UpdateWork_Order_Workflow_Steps(data, clientId);
    //   await updateWorkFlowSpetsDependcyEndPoints(
    //     clientId,
    //     data?.woworkflowstepId?.workflowStepId,
    //   );
    //   await updateWorkFlowSpetsAttachmentDependcyEndPoints(
    //     clientId,
    //     data?.woworkflowstepId?.workflowStepId,
    //   );
    //   break;

    case transactionType.TYPE_ADD_ATTACHMENT:
      await UpdateTransactionFun(
        transID,
        data?.attachment?.attachResponses?.attachment_id,
        JSON.stringify(data),
      );
      await UpdateTransactionInUUID(data?.attachment, transID, clientId);
      await updateAttachment(data?.attachment?.attachResponses, clientId);
      break;

    case transactionType.TYPE_ADD_STEP_COMPLETE:
        await UpdateTransactionFun(
          transID,
          clientId,
          JSON.stringify(data),
        );
        await updateStepCompleteOffline(data);



      // await UpdateTransactionFun(
      //         resJson.data !== null ? true : false,
      //         wostepId,
      //         uuid, // Client-TransactionId
      //         JSON.stringify(resJson),
      //       );
      break;

    case transactionType.TYPE_DELETE_NOTES:
         await UpdateTransactionFunOfflineDelete(
                    transID, // zero
                    JSON.stringify(data),
                  );
    break;

    case transactionType.TYPE_DELETE_TAG:
        await UpdateTransactionFunOfflineDelete(
                   transID, // zero
                   JSON.stringify(data),
                 );
     break;

    case transactionType.TYPE_DELETE_WORKFLOW:
        await UpdateTransactionFunOfflineDelete(
                   transID, // zero
                   JSON.stringify(data),
                 );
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
            WHEN table_name = 'tags' THEN 6
            WHEN table_name = 'attachment' THEN 7
            WHEN table_name = 'step complete' THEN 8
            ELSE 9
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

export const UpdateTransactionFunOfflineDelete = (transId, data) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE Transactions SET  server_sync = ? ,transaction_data = ? WHERE transaction_id = ?',
          [true, data,  transId],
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
        [tableName, clientId, clientId],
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
              // url = dataItem?.request_uri.replace(
              //   `id=${clientId}`,
              //   `id=${responseID}`,
              // );

              url = dataItem?.request_uri.replace(
                new RegExp(clientId, 'g'),
                responseID,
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

// const updateDependcyEndPoints = async (clientUuid, serverId) => {
//   return new Promise((resolve, reject) => {
//     db.transaction(tx => {
//       tx.executeSql(
//         `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name != 'work_order'`,
//         [],
//         async (_, {rows}) => {
//           const data = await rows.raw();

//           const updatePromises = []; // Store promises for updates
//           for (let transData of data) {
//             let requestUrl;
//             let clientId = transData?.client_id;
//             let transaction_data;

//             if (transData?.table_name === 'equipment') {
//               requestUrl = transData?.request_uri?.replace(
//                 clientUuid,
//                 serverId,
//               );
//               clientId = transData?.client_id;
//               transaction_data = transData?.transaction_data;
//               await updateWorkorderEquipmentWOID(serverId, clientUuid);
//             } else if (transData?.table_name === 'Notes') {
//               // requestUrl = transData?.request_uri,
//               // ?.replace(`woId=${clientUuid}`, `woId=${serverId}`)
//               // ?.replace(`referenceId=${clientUuid}`, `referenceId=${serverId}`);
//               requestUrl = await transData?.request_uri.replace(
//                 new RegExp(clientUuid, 'g'),
//                 serverId,
//               );
//               clientId = transData?.client_id;
//               transaction_data = transData?.transaction_data;
//             } else if (transData?.table_name === 'tags') {
//               let json = await JSON.parse(transData?.transaction_data);
//               requestUrl = transData?.request_uri;
//               if (
//                 json?.work_order_id === clientUuid &&
//                 json?.referenceId === clientUuid
//               ) {
//                 const UpdataedData = {
//                     ...json,
//                     work_order_id: serverId,
//                     referenceId: serverId,
//                 };
//                 transaction_data = JSON.stringify(UpdataedData);
//               }

//               if (
//                 json?.work_order_id === clientUuid &&
//                 json?.referenceType === 30
//               ) {
//                 const UpdataedData = {
//                   ...json,
//                   work_order_id: serverId,
//                 };
//                 transaction_data = JSON.stringify(UpdataedData);
//               }

//               if (
//                 json?.work_order_id === clientUuid &&
//                 json?.referenceType === 11
//               ) {
//                 const updatedData = {
//                   ...json,
//                   work_order_id: serverId,
//                 };

//                 transaction_data = JSON.stringify(updatedData);
//               }

//               if (
//                 json?.work_order_id === clientUuid &&
//                 json?.referenceType === 101
//               ) {
//                 const updatedData = {
//                   ...json,
//                   work_order_id: serverId,
//                 };
//                 transaction_data = JSON.stringify(updatedData);
//                 console.log(transaction_data,"qwerty9876543")
//               }

//             } else if (transData?.table_name === 'work_order_workflow') {
//               const TransacData = await JSON.parse(transData?.transaction_data);
//               clientId = transData?.client_id;
//               requestUrl = transData?.request_uri;
//               let UpdatedData;
//               let UpDatedTransData;
//               if (TransacData?.data?.workorder_id === clientUuid) {
//                 UpdatedData = {
//                   ...TransacData?.data,
//                   workorder_id: serverId,
//                 };
//               }
//               UpDatedTransData = {
//                 ...TransacData,
//                 data: UpdatedData,
//               };
//               transaction_data = JSON.stringify(UpDatedTransData);
//             } else if (transData?.table_name === 'work_order_workflow_steps') {
//               const TransacData = await JSON.parse(transData?.transaction_data);
//               clientId = transData?.client_id;
//               requestUrl = transData?.request_uri;
//               let UpdatedData;
//               let UpDatedTransData;
//               if (TransacData?.data?.work_order_id === clientUuid) {
//                 UpdatedData = {
//                   ...TransacData?.data,
//                   work_order_id: serverId,
//                 };
//               }
//               UpDatedTransData = {
//                 ...TransacData,
//                 data: UpdatedData,
//               };
//               transaction_data = JSON.stringify(UpDatedTransData);
//             } else if (transData?.table_name === 'attachment') {
//               const TransacData = await JSON.parse(transData?.transaction_data);

//               clientId = transData?.client_id;
//               requestUrl = transData?.request_uri;
//               let UpdatedData = Object.keys(TransacData).reduce((acc, key) => {
//                 // Check if the value is a string and replace occurrences of clientUuid
//                 if (typeof TransacData[key] === 'string') {
//                   acc[key] = TransacData[key].replace(
//                     new RegExp(clientUuid, 'g'),
//                     serverId,
//                   );
//                 } else {
//                   // If the value is not a string, keep it unchanged
//                   acc[key] = TransacData[key];
//                 }
//                 return acc;
//               }, {});

//               transaction_data = JSON.stringify(UpdatedData);
//             } else if (transData?.table_name === 'step complete') {
//               const TransacData = await JSON.parse(transData?.transaction_data);
//               clientId = transData?.client_id;
//               requestUrl = transData?.request_uri;
//               let UpdatedData;
//               let UpDatedTransData;
//               if (TransacData?.workorder_id === clientUuid) {
//                 UpdatedData = {
//                   ...TransacData,
//                   workorder_id: serverId,
//                 };
//               }
//               console.log(UpdatedData,"stepsiiirr999t")
//               transaction_data = JSON.stringify(UpdatedData);
//             } else {
//               continue;
//             }

//             if (requestUrl) {
//               updatePromises.push(
//                 updatedTransactionListForDependentEndPoint(
//                   requestUrl,
//                   clientId,
//                   transaction_data,
//                 ),
//               );
//             }
//           }

//           try {
//             // Wait for all update operations to complete
//             await Promise.all(updatePromises);
//             resolve(data);
//           } catch (error) {
//             reject(error);
//           }
//         },
//         (_, error) => {
//           reject(error);
//         },
//       );
//     });
//   });
// };


const updateDependcyEndPoints = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name != 'work_order'`,
        [],
        async (_, { rows }) => {
          const data = await rows.raw();
          const updatePromises = []; // Store promises for updates

          for (let transData of data) {
            let requestUrl = transData?.request_uri;
            let clientId = transData?.client_id;
            let transaction_data;

            try {
              if (transData?.table_name === 'equipment') {
                requestUrl = requestUrl?.replace(clientUuid, serverId);
                transaction_data = transData?.transaction_data;
                updatePromises.push(updateWorkorderEquipmentWOID(serverId, clientUuid));
              } else if (transData?.table_name === 'tags') {
                let json;
                try {
                  json = JSON.parse(transData?.transaction_data || '{}');
                } catch (err) {
                  console.error('JSON Parse Error:', err);
                  continue;
                }

                if (json?.work_order_id === clientUuid) {
                  json.work_order_id = serverId;
                }
                if (json?.referenceId === clientUuid) {
                  json.referenceId = serverId;
                }

                transaction_data = JSON.stringify(json);
              } else if (
                transData?.table_name === 'work_order_workflow' || 
                transData?.table_name === 'work_order_workflow_steps'
              ) {
                let TransacData;
                try {
                  TransacData = JSON.parse(transData?.transaction_data || '{}');
                } catch (err) {
                  console.error("JSON Parse Error:", err);
                  continue;
                }

                if (TransacData?.data?.workorder_id === clientUuid) {
                  TransacData.data.workorder_id = serverId;
                }

                transaction_data = JSON.stringify(TransacData);
              } else if (transData?.table_name === 'attachment') {
                let TransacData;
                try {
                  TransacData = JSON.parse(transData?.transaction_data || '{}');
                } catch (err) {
                  console.error("JSON Parse Error:", err);
                  continue;
                }

                let UpdatedData = Object.keys(TransacData).reduce((acc, key) => {
                  acc[key] = typeof TransacData[key] === 'string'
                    ? TransacData[key].replace(new RegExp(clientUuid, 'g'), serverId)
                    : TransacData[key];
                  return acc;
                }, {});

                transaction_data = JSON.stringify(UpdatedData);
              }  else {
                continue;
              }

              if (requestUrl) {
                updatePromises.push(
                  updatedTransactionListForDependentEndPoint(requestUrl, clientId, transaction_data)
                );
              }
            } catch (err) {
              console.error("Error processing transaction:", err);
            }
          }

          try {
            await Promise.all(updatePromises); // Run all updates in parallel
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => reject(error) // Properly handle transaction errors
      );
    });
  });
};


const updateDependcyEndPointsNotes = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name != 'work_order'`,
        [],
        async (_, { rows }) => {
          const data = await rows.raw();
          const updatePromises = []; // Store promises for updates

          for (let transData of data) {
            let requestUrl = transData?.request_uri;
            let clientId = transData?.client_id;
            let transaction_data;

            try {
               if (transData?.table_name === 'Notes') {
                requestUrl = requestUrl?.replace(new RegExp(clientUuid, 'g'), serverId);
                transaction_data = transData?.transaction_data;
              }
              else {
                continue;
              }
              if (requestUrl) {
                updatePromises.push(
                  updatedTransactionListForNotes(requestUrl, clientId, transaction_data)
                );
              }
            } catch (err) {
              console.error("Error processing transaction:", err);
            }
          }

          try {
            await Promise.all(updatePromises); // Run all updates in parallel
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => reject(error) // Properly handle transaction errors
      );
    });
  });
};

const updateDependcyEndPointsStepComplete = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name != 'work_order'`,
        [],
        async (_, { rows }) => {
          const data = await rows.raw();
          const updatePromises = []; // Store promises for updates

          for (let transData of data) {
            let requestUrl = transData?.request_uri;
            let clientId = transData?.client_id;
            let transaction_data;

            try {
              if (transData?.table_name === 'step complete') {
                let TransacData;
                try {
                  TransacData = JSON.parse(transData?.transaction_data || '{}');
                } catch (err) {
                  console.error("JSON Parse Error:", err);
                  continue;
                }
              
                if (TransacData?.workorder_id === clientUuid) {
                  TransacData.workorder_id = serverId;
                }
              
                transaction_data = JSON.stringify(TransacData);
              }
              else {
                continue;
              }
              if (requestUrl) {
                updatePromises.push(
                  updatedTransactionListForDependentEndPointStepsComplete(requestUrl, clientId, transaction_data)
                );
              }
            } catch (err) {
              console.error("Error processing transaction:", err);
            }
          }

          try {
            await Promise.all(updatePromises); // Run all updates in parallel
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => reject(error) // Properly handle transaction errors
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
        async (_, {rows}) => {
          const data = await rows.raw();

          const updatePromises = []; // Store promises for updates
          for (let transData of data) {
            let requestUrl;
            let clientId = transData?.client_id;
            let transaction_data;
            if (transData?.table_name === 'tags') {
              let json = await JSON.parse(transData?.transaction_data);
              requestUrl = transData?.request_uri;
              if (json?.referenceId === clientUuid) {
                const UpdataedData = {
                  ...json,
                  referenceId: serverId,
                };
                transaction_data = JSON.stringify(UpdataedData);
              }
            } else {
              requestUrl = transData?.request_uri;
              clientId = transData?.client_id;
              transaction_data = transData?.transaction_data;
            }

            if (requestUrl) {
              updatePromises.push(
                updatedTransactionListForDependentEndPoint(
                  requestUrl,
                  clientId,
                  transaction_data,
                ),
              );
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
  transaction_data,
) => {
  console.log(requestUrl,"updatedTransactionListForDependentEndPoint");
  console.log(clientId,"updatedTransactionListForDependentEndPoint");
  console.log(transaction_data,"updatedTransactionListForDependentEndPoint");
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
          },
          (_, error) => {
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

export const updatedTransactionListForNotes = (
  requestUrl,
  clientId,
  transaction_data,
) => {
  console.log(requestUrl,"updatedTransactionListForDependentEndPoint");
  console.log(clientId,"updatedTransactionListForDependentEndPoint");
  console.log(transaction_data,"updatedTransactionListForDependentEndPoint");
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE Transactions SET transaction_data = ?, request_uri = ? WHERE client_id = ? AND table_name = 'Notes'`,
          [transaction_data, requestUrl, clientId],
          (_, results) => {
            console.log('Transactions Update Successful:', results);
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
      () => {
        console.log('Transaction completed successfully');
      }
    );
  });
};


export const updatedTransactionListForDependentEndPointStepsComplete = (
  requestUrl,
  clientId,
  transaction_data,
) => {
  console.log(requestUrl, "updatedTransactionListForDependentEndPointStepsComplete");
  console.log(clientId, "updatedTransactionListForDependentEndPointStepsComplete");
  console.log(transaction_data, "updatedTransactionListForDependentEndPointStepsComplete");

  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE Transactions SET transaction_data = ?, request_uri = ? WHERE client_id = ? AND table_name = 'step complete'`,
          [transaction_data, requestUrl, clientId],
          (_, results) => {
            console.log('Transactions Update Successful:', results);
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
      () => {
        console.log('Transaction completed successfully');
      }
    );
  });
};



export const UpdateTransactionDataFun = (clientId, transactionData, url) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE Transactions SET  transaction_data = ? , exchangeId = ? , request_uri = ? WHERE client_id = ? AND server_sync = 0 AND transaction_type = 'Edit'`,
          [transactionData, true, url, clientId],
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

export const UpdateTransactionDataFunFor_Work_Flow = (
  clientId,
  transactionData,
  url,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE Transactions SET  transaction_data = ? , exchangeId = ? , request_uri = ? WHERE client_id = ? AND server_sync = 0 AND table_name = 'work_order_workflow_steps'`,
          [transactionData, true, url, clientId],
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

const UpdateTransactionDataFunFor_Work_Flow_Step = (
  clientId,
  transactionData,
  url,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE Transactions SET  transaction_data = ? , exchangeId = ? , request_uri = ? WHERE client_id = ? AND server_sync = 0 AND table_name = 'Notes'`,
          [transactionData, true, url, clientId],
          (_, results) => {
            GconsoleLog(
              'Transactions Update Successfull:UpdateTransactionDataFunFor_Work_Flow_Step',
              results,
            );
            resolve(results);
          },
          (_, error) => {
            GconsoleError(
              'Transactions Update error:UpdateTransactionDataFunFor_Work_Flow_Step',
              error,
            );
            reject(error);
          },
        );
      },
      error => {
        GconsoleError(
          'Transaction error:UpdateTransactionDataFunFor_Work_Flow_Step',
          error,
        );
        reject(error);
      },
    );
  });
};

export const updateWorkorderEquipmentWOID = async (WoId, clientId) => {
  try {
    db.transaction(tx => {
      tx.executeSql(
        'UPDATE work_order_equipment SET work_order_id=? WHERE work_order_id =?',
        [WoId, clientId],
        async (_tx, results) => {
          if (results.rowsAffected > 0) {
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

const UpdateWork_Order_WorkflowDependency = async (client_id, workflowData) => {
  const results = await Promise.all(
    workflowData.map(async(data)=>{
    const attachmentData = await getUnsyncAttachmentData(client_id,data?.WoWorkflow?.work_order_workflow_id);
    const stepCompleteData = await getUnsyncStepComplete(client_id,data?.WoWorkflow?.work_order_workflow_id);
    const TagData = await getUnsyncTagData(client_id,data?.WoWorkflow?.work_order_workflow_id);
    console.log(attachmentData,'999tattachmentData');
    console.log(stepCompleteData,'999tstepCompleteData');
    console.log(TagData,'999tstepCompleteData');
    })

  );
};

const updateWorkFlowSpetsDependcyEndPoints = (client_id, server_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'Notes'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();

          const result = data.map(async (item, index) => {
            const TransacData = item.transaction_data;
            let clientID = item?.client_id;
            let url = item?.request_uri;
            const updatedURL = await url.replace(
              new RegExp(client_id, 'g'),
              server_id,
            );
            await UpdateTransactionDataFunFor_Work_Flow_Step(
              clientID,
              TransacData,
              updatedURL,
            );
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

const updateWorkFlowSpetsAttachmentDependcyEndPoints = (
  client_id,
  server_id,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'attachment'`,
        [],
        async (_, {rows}) => {
          const data = rows.raw();

          // Use map and handle each item as a promise
          const result = data.map(async item => {
            try {
              const TransacData = JSON.parse(item.transaction_data);
              const clientID = item?.client_id;
              const url = item?.request_uri;

              // Create updated data by replacing client_id with server_id in strings
              const UpdatedData = Object.keys(TransacData).reduce(
                (acc, key) => {
                  if (typeof TransacData[key] === 'string') {
                    acc[key] = TransacData[key].replace(
                      new RegExp(client_id, 'g'),
                      server_id,
                    );
                  } else {
                    acc[key] = TransacData[key]; // Keep non-string values unchanged
                  }
                  return acc;
                },
                {},
              );

              const transaction_data = JSON.stringify(UpdatedData);
              // Update the transaction and return the promise
              return await UpdateTransactionDataFunFor_Work_Flow_Step_Attachment(
                clientID,
                transaction_data,
                url,
              );
            } catch (error) {
              console.error(
                `Error processing item with clientID ${item?.client_id}:`,
                error,
              );
              throw error; // Re-throw the error to be caught in Promise.all
            }
          });

          try {
            // Wait for all update operations to complete
            await Promise.all(result);
            resolve(data); // Resolve with the original data
          } catch (error) {
            console.error('Error during transaction processing:', error);
            reject(error); // Catch any errors that occur during processing
          }
        },
        (_, error) => {
          console.error('SQL execution error:', error);
          reject(error); // Reject if SQL execution fails
        },
      );
    });
  });
};

const UpdateTransactionDataFunFor_Work_Flow_Step_Attachment = (
  clientId,
  transactionData,
  url,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE Transactions SET  transaction_data = ? , exchangeId = ? , request_uri = ? WHERE client_id = ? AND server_sync = 0 AND table_name = 'attachment'`,
          [transactionData, true, url, clientId],
          (_, results) => {
            GconsoleLog(
              'Transactions Update Successfull:UpdateTransactionDataFunFor_Work_Flow_Step',
              results,
            );
            resolve(results);
          },
          (_, error) => {
            GconsoleError(
              'Transactions Update error:UpdateTransactionDataFunFor_Work_Flow_Step',
              error,
            );
            reject(error);
          },
        );
      },
      error => {
        GconsoleError(
          'Transaction error:UpdateTransactionDataFunFor_Work_Flow_Step',
          error,
        );
        reject(error);
      },
    );
  });
};

// const UpdateWorkFlowAfterServerDataSync = async workflowData => {
//   console.log(workflowData,"llkkljkhghfgghjk999tttt")
//   const results = await Promise.all(
//     workflowData.map(async(data) =>
//       await getWorkFlowUnsyncData(data?.WoWorkflow?.workflow_id),
//     ),
//   );

//   console.log(results,"llkkljkhghfgghjk999tttt")

//   results.forEach((data, index) => {
//     if (workflowData[index]) {
//       data.forEach(item => {
//         item.work_order_workflow_id =
//           workflowData[index]?.WoWorkflow?.work_order_workflow_id;
//         item.created_by = workflowData[index]?.WoWorkflow?.created_by;
//         item.created_date = workflowData[index]?.WoWorkflow?.created_date;
//         item.equipment_id = workflowData[index]?.WoWorkflow?.equipment_id;
//         item.exchangeId = true;
//         item.label_workflow = workflowData[index]?.WoWorkflow?.label_workflow;
//         item.modified_by = workflowData[index]?.WoWorkflow?.modified_by;
//         item.modified_date = workflowData[index]?.WoWorkflow?.modified_date;
//         item.notes = workflowData[index]?.WoWorkflow?.notes;
//         item.sponsor_id = workflowData[index]?.WoWorkflow?.sponsor_id;
//         item.work_order_id = workflowData[index]?.WoWorkflow?.work_order_id;
//         item.workflow_id = workflowData[index]?.WoWorkflow?.workflow_id;
//         item.modified_date = workflowData[index]?.WoWorkflow?.modified_date;
//         item.modified_date = workflowData[index]?.WoWorkflow?.modified_date;
//         item.modified_date = workflowData[index]?.WoWorkflow?.modified_date;
//       });
//     }
//   });
//   await UpdateWorkFlowFunction(results);
// };


// const UpdateWorkFlowAfterServerDataSync = async workflowData => {
//   console.log(workflowData, "llkkljkhghfgghjk999tttt");

//   const results = await Promise.all(
//     workflowData.map(async data =>
//       await getWorkFlowUnsyncData(data?.WoWorkflow?.workflow_id)
//     )
//   );

//   console.log(results, "llkkljkhghfgghjk999tttt");

//   const updatedResults = results.map((data, index) => {
//     const uuidMap = new Map(); // Map to track objects by uuid_id

//     data.forEach(item => {
//       if (!uuidMap.has(item.uuid_id)) {
//         // Add to map if uuid_id is not already present
//         uuidMap.set(item.uuid_id, { ...item });
//       }

//       // Update the object with new workflowData only for the current uuid_id
//       const currentItem = uuidMap.get(item.uuid_id);
//       currentItem.work_order_workflow_id =
//         workflowData[index]?.WoWorkflow?.work_order_workflow_id;
//       currentItem.created_by = workflowData[index]?.WoWorkflow?.created_by;
//       currentItem.created_date = workflowData[index]?.WoWorkflow?.created_date;
//       currentItem.equipment_id = workflowData[index]?.WoWorkflow?.equipment_id;
//       currentItem.exchangeId = true;
//       currentItem.label_workflow = workflowData[index]?.WoWorkflow?.label_workflow;
//       currentItem.modified_by = workflowData[index]?.WoWorkflow?.modified_by;
//       currentItem.modified_date = workflowData[index]?.WoWorkflow?.modified_date;
//       currentItem.notes = workflowData[index]?.WoWorkflow?.notes;
//       currentItem.sponsor_id = workflowData[index]?.WoWorkflow?.sponsor_id;
//       currentItem.work_order_id = workflowData[index]?.WoWorkflow?.work_order_id;
//       currentItem.workflow_id = workflowData[index]?.WoWorkflow?.workflow_id;
//       currentItem.uuid_id = item.uuid_id;
//     });

//     // Convert the map back to an array
//     return Array.from(uuidMap.values());
//   });

//   console.log(updatedResults, "Updated Results");

//   // Flatten updatedResults to a single array if needed for the update function
//   const flattenedResults = updatedResults.flat();

//   await UpdateWorkFlowFunction(flattenedResults);
// };


const UpdateWorkFlowAfterServerDataSync = async (workflowData) => {
  console.log(workflowData, "Input workflowData");

  // Sequentially fetch unsynced data for each workflowData entry
  const results = [];
  for (const data of workflowData) {
    const unsyncedData = await getWorkFlowUnsyncData(data?.WoWorkflow?.workflow_id);
    results.push(unsyncedData);
  }

  console.log(results, "Results from getWorkFlowUnsyncData");

  const FlatData = results.flat(3); // Flatten the results array
  console.log(FlatData, "Flattened Data");

  // Create a map to eliminate duplicates based on uuid_id and update with workflow data
  const uuidMap = new Map();

  FlatData.forEach((item, index) => {
    const uuidKey = String(item.uuid_id);  // Ensure uuid_id is treated as a string

    // Only add if not already in the map
    if (!uuidMap.has(uuidKey)) {
      uuidMap.set(uuidKey, { ...item });
    }

    // Ensure that each workflow_id gets the right work_order_workflow_id from workflowData
    const workflow = workflowData[index];  // Use the same index to match workflowData and FlatData

    if (workflow) {
      const currentItem = uuidMap.get(uuidKey);

      // Update currentItem with the work_order_workflow_id and other necessary fields
      currentItem.work_order_workflow_id = workflow?.WoWorkflow?.work_order_workflow_id;
      currentItem.workflow_id = workflow?.WoWorkflow?.workflow_id;  // Update workflow_id too

      // If you need other fields, you can add them here:
      currentItem.created_by = workflow?.WoWorkflow?.created_by;
      currentItem.created_date = workflow?.WoWorkflow?.created_date;
      currentItem.equipment_id = workflow?.WoWorkflow?.equipment_id;
      currentItem.exchangeId = true;
      currentItem.label_workflow = workflow?.WoWorkflow?.label_workflow;
      currentItem.modified_by = workflow?.WoWorkflow?.modified_by;
      currentItem.modified_date = workflow?.WoWorkflow?.modified_date;
      currentItem.note = workflow?.WoWorkflow?.note;
      currentItem.sponsor_id = workflow?.WoWorkflow?.sponsor_id;
      currentItem.work_order_id = workflow?.WoWorkflow?.work_order_id;
      uuidMap.set(uuidKey, currentItem);
    } else {
      console.error(`Workflow not found for item with uuid_id: ${item.uuid_id}`);
    }
  });


    // Remove items with exchangeId = 0
    for (const [key, value] of uuidMap.entries()) {
      if (value.exchangeId === 0) {
        uuidMap.delete(key);
      }
    }

  const uniqueResults = Array.from(uuidMap.values());

  console.log(uniqueResults, "Updated currentItem with work_order_workflow_id");

  await UpdateWorkFlowFunction(uniqueResults);
};






// const UpdateWorkFlowStepsAfterServerDataSync = async workflowData => {
//   // Fetch unsynced data for all workflow steps in parallel
//   const results = await Promise.all(
//     workflowData.map(async data => {
//       return Promise.all(
//         (data?.Steps || []).map(async stepData => {
//           return await getWorkFlowStepsUnsyncData(stepData?.workflow_step_id);
//         }),
//       );
//     }),
//   );
// console.log(results,"one999t")
//   // Flatten the results array to avoid nested arrays
//   const flattenedResults = results.flat(2);

//   // Create a Set to track unique work_order_workflow_step_id values
//   const uniqueIds = new Set();

//   // Filter out repeated entries based on work_order_workflow_step_id
//   const filteredResults = flattenedResults.filter(item => {
//     if (uniqueIds.has(item.work_order_workflow_step_id)) {
//       return false; // Skip this item as it's a duplicate
//     } else {
//       uniqueIds.add(item.work_order_workflow_step_id); // Add to the Set if it's unique
//       return true;
//     }
//   });

// console.log(filteredResults,"two999t")


//   // Map each result item back to the corresponding workflowData step
//   filteredResults.forEach(item => {
//     // Find the corresponding step data from workflowData based on workflow_step_id
//     const matchingStep = workflowData.flatMap(data => data.Steps || []).find(step =>
//       step.workflow_step_id === item.workflow_step_id
//     );
//     console.log(matchingStep,"iiii99999t");
//     console.log(item,"iiii99999t");

//     if (matchingStep) {
//       item.work_order_workflow_step_id =
//         matchingStep?.work_order_workflow_step_id;
//       item.sponsor_id = matchingStep?.sponsor_id;
//       item.work_order_id = matchingStep?.work_order_id;
//       item.workflow_step_id = matchingStep?.workflow_step_id;
//       item.content_note = matchingStep?.content_note;
//       item.workflow_id = matchingStep?.workflow_id;
//       item.line_number = matchingStep?.line_number;
//       item.work_order_workflow_id = matchingStep?.work_order_workflow_id;
//       item.created_by = matchingStep?.created_by;
//       item.created_date = matchingStep?.created_date;
//       item.modified_by = matchingStep?.modified_by;
//       item.modified_date = matchingStep?.modified_date;
//       item.step_complete = matchingStep?.step_complete;
//       item.step_icon_id = matchingStep?.step_icon_id;
//       item.choice_result = matchingStep?.choice_result;
//       item.attachment_id_list = matchingStep?.attachment_id_list;
//       item.exchangeId = true;
//     }
//   });

//   await UpdateWorkFlowStepsFunction(filteredResults);
// };


const UpdateWorkFlowStepsAfterServerDataSync = async workflowData => {
  // Fetch unsynced data for all workflow steps in parallel
  const results = await Promise.all(
    workflowData.map(async data => {
      return Promise.all(
        (data?.Steps || []).map(async stepData => {
          return await getWorkFlowStepsUnsyncData(stepData?.workflow_step_id);
        }),
      );
    }),
  );
  console.log(results, "one999t");

  // Flatten the results array to avoid nested arrays
  const flattenedResults = results.flat(3);

  // Create a Set to track unique work_order_workflow_step_id values
  const uniqueIds = new Set();

  // Filter out repeated entries based on work_order_workflow_step_id
  const filteredResults = flattenedResults.filter(item => {
    if (uniqueIds.has(item.work_order_workflow_step_id)) {
      return false; // Skip this item as it's a duplicate
    } else {
      uniqueIds.add(item.work_order_workflow_step_id); // Add to the Set if it's unique
      return true;
    }
  });

  console.log(filteredResults, "two999t");

  // Map each result item back to the corresponding workflowData step based on index
  filteredResults.forEach((item, index) => {
    // Get the corresponding workflowData step from the same index
    const workflow = workflowData.flatMap(data => data.Steps || [])[index];

    console.log(workflow, "matchingStep at index");

    if (workflow) {
      item.work_order_workflow_step_id = workflow?.work_order_workflow_step_id;
      item.sponsor_id = workflow?.sponsor_id;
      item.work_order_id = workflow?.work_order_id;
      item.workflow_step_id = workflow?.workflow_step_id;
      item.content_note = workflow?.content_note;
      item.workflow_id = workflow?.workflow_id;
      item.line_number = workflow?.line_number;
      item.work_order_workflow_id = workflow?.work_order_workflow_id;
      item.created_by = workflow?.created_by;
      item.created_date = workflow?.created_date;
      item.modified_by = workflow?.modified_by;
      item.modified_date = workflow?.modified_date;
      item.step_complete = workflow?.step_complete;
      item.step_icon_id = workflow?.step_icon_id;
      item.choice_result = workflow?.choice_result;
      item.attachment_id_list = workflow?.attachment_id_list;
      item.exchangeId = true;
    }
  });

  await UpdateWorkFlowStepsFunction(filteredResults);
};



const getWorkFlowUnsyncData = workflowId => {
  console.log(workflowId,"mmmiii999tttt")
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM work_order_workflow WHERE exchangeId = 0 AND workflow_id = ?',
        [workflowId],
        (_, {rows}) => {
          const data = rows._array || rows.raw();
          resolve(data);
        },
        (_, error) => {
          console.error('SQL error:', error);
          reject(error);
        },
      );
    });
  });
};

const getWorkFlowStepsUnsyncData = workflowStepsId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM work_order_workflow_step WHERE exchangeId = 0 AND workflow_step_id = ? LIMIT 1',
        [workflowStepsId],
        (_, {rows}) => {
          const data = rows.raw();

          resolve(data);
        },
        (_, error) => {
          console.error('SQL error:', error);
          reject(error);
        },
      );
    });
  });
};

// const UpdateWorkFlowFunction = data => {
//   console.log(data,"stuckers999t")
//   return new Promise(async (resolve, reject) => {
//     try {
//       const flattenedData = data.flat();
//       const results = [];

//       // Update each workflowData item sequentially
//       for (const workflowData of flattenedData) {
//         const result = await new Promise((res, rej) => {
//           db.transaction(tx => {
//             tx.executeSql(
//               `UPDATE work_order_workflow 
//                SET work_order_workflow_id = ?, 
//                    created_by = ?, 
//                    created_date = ?, 
//                    equipment_id = ?, 
//                    exchangeId = ?, 
//                    label_workflow = ?, 
//                    modified_by = ?, 
//                    modified_date = ?, 
//                    notes = ?, 
//                    sponsor_id = ?, 
//                    work_order_id = ?, 
//                    workflow_id = ? 
//                WHERE exchangeId = 0 AND workflow_id = ?`,
//               [
//                 workflowData?.work_order_workflow_id || null,
//                 workflowData?.created_by || null,
//                 workflowData?.created_date || '', // Defaults to empty string if undefined
//                 workflowData?.equipment_id || null,
//                 true, // If `exchangeId` is meant to be true, keep as is; otherwise, replace with workflowData value
//                 workflowData?.label_workflow || null,
//                 workflowData?.modified_by || null,
//                 workflowData?.modified_date || null,
//                 workflowData?.notes || null,
//                 workflowData?.sponsor_id || null,
//                 workflowData?.work_order_id || null,
//                 workflowData?.workflow_id || null,
//                 workflowData?.workflow_id, // for the WHERE clause condition
//               ],
//               (_, result) => res(result),
//               (_, error) => rej(error),
//             );
//           });
//         });

//         results.push(result); // Collect the result of each successful update
//       }

//       resolve(results); // Resolve after all updates are done sequentially
//     } catch (error) {
//       reject(error); // Reject if any update fails
//     }
//   });
// };

const UpdateWorkFlowFunction = data => {
  console.log(data, "stuckers999t"); // Log the data at the start
  return new Promise(async (resolve, reject) => {
    try {
      const flattenedData = data.flat();
      const results = [];
      const processedIds = new Set(); // Track processed `work_order_workflow_id`
      console.log(data, "stuckers999t"); // Log the data at the start
      // Update each workflowData item sequentially
      for (const workflowData of flattenedData) {
        if (processedIds.has(workflowData?.work_order_workflow_id)) {
          console.log(
            `Skipping update for duplicate work_order_workflow_id: ${workflowData?.work_order_workflow_id}`
          );
          continue; // Skip this record if already processed
        }

  console.log(workflowData, "stuckers999t"); // Log the data at the start


        const result = await new Promise((res, rej) => {
          db.transaction(tx => {
            tx.executeSql(
              `UPDATE work_order_workflow 
               SET work_order_workflow_id = ?, 
                   created_by = ?, 
                   created_date = ?, 
                   equipment_id = ?, 
                   exchangeId = ?, 
                   label_workflow = ?, 
                   modified_by = ?, 
                   modified_date = ?, 
                   note = ?, 
                   sponsor_id = ?, 
                   work_order_id = ?, 
                   workflow_id = ? 
               WHERE exchangeId = 0 AND uuid_id = ?`,
              [
                workflowData?.work_order_workflow_id || null,
                workflowData?.created_by || null,
                workflowData?.created_date || '', // Defaults to empty string if undefined
                workflowData?.equipment_id || null,
                true, // If `exchangeId` is meant to be true, keep as is; otherwise, replace with workflowData value
                workflowData?.label_workflow || null,
                workflowData?.modified_by || null,
                workflowData?.modified_date || null,
                workflowData?.note || null,
                workflowData?.sponsor_id || null,
                workflowData?.work_order_id || null,
                workflowData?.workflow_id || null,
                workflowData?.uuid_id , // for the WHERE clause condition
              ],
              (_, result) => {
                console.log("Update successful:", result); // Log successful result
                res(result); // Proceed with the result
              },
              (_, error) => {
                console.log("SQL Error:", error); // Log SQL error
                rej(error); // Reject if there's an SQL error
              },
            );
          });
        });

        results.push(result); // Collect the result of each successful update
        processedIds.add(workflowData?.work_order_workflow_id); // Mark ID as processed
      }

      console.log("All updates completed successfully"); // Log after all updates
      resolve(results); // Resolve after all updates are done sequentially
    } catch (error) {
      console.log("Unexpected Error:", error); // Log unexpected errors
      reject(error); // Reject if any update fails
    }
  });
};



const UpdateWorkFlowStepsFunction = data => {
  return new Promise((resolve, reject) => {
    const flattenedData = data;
    const results = [];

    console.log(data,"rrr999t")

    db.transaction(
      tx => {
        // Process each item in a single transaction
        flattenedData.forEach(workflowData => {
          tx.executeSql(
            `UPDATE work_order_workflow_step 
               SET work_order_workflow_step_id = ?, 
                   sponsor_id = ?, 
                   work_order_id = ?, 
                   workflow_step_id = ?, 
                   content_note = ?, 
                   workflow_id = ?, 
                   line_number = ?, 
                   work_order_workflow_id = ?, 
                   created_by = ?, 
                   created_date = ?, 
                   modified_by = ?, 
                   modified_date = ?, 
                   step_complete = ?,  
                   choice_result = ?, 
                   attachment_id_list = ?, 
                   exchangeId = ?
               WHERE exchangeId = 0 AND uuid_id = ?`,
            [
              workflowData?.work_order_workflow_step_id,
              workflowData?.sponsor_id,
              workflowData?.work_order_id,
              workflowData?.workflow_step_id,
              workflowData?.content_note,
              workflowData?.workflow_id,
              workflowData?.line_number,
              workflowData?.work_order_workflow_id,
              workflowData?.created_by,
              workflowData?.created_date,
              workflowData?.modified_by,
              workflowData?.modified_date,
              workflowData?.step_complete,
              workflowData?.choice_result,
              workflowData?.attachment_id_list,
              true, // Assuming `true` is the intended value for exchangeId
              workflowData?.uuid_id,
            ],
            (_, result) => {
              results.push(result); // Track each successful update
            },
            (_, error) => {
              console.error(
                `Error updating workflow_step_id ${workflowData.workflow_step_id}`,
                error,
              );
              reject(error); // Reject if any update fails
              return true; // Stops further SQL execution on error
            },
          );
        });
      },
      error => {
        // Transaction error callback
        console.error('Transaction failed', error);
        reject(error);
      },
      () => {
        // Transaction success callback
        resolve(results);
      },
    );
  });
};


const getUnsyncAttachmentData = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'attachment'`,
        [],
        async (_, { rows }) => {
          const data = await rows.raw();

          const updatePromises = []; // Store promises for updates
          for (let transData of data) {
            let requestUrl;
            let clientId = transData?.client_id;
            let transaction_data;

            if (transData?.table_name === 'attachment') {
              const TransacData = JSON.parse(transData?.transaction_data);
              const Attachment_id = await SelectServerIdfromRefId(
                TransacData?.reference_id
              );
              console.log(Attachment_id, "impupdate999t");

              clientId = transData?.client_id;
              requestUrl = transData?.request_uri;

              if (Attachment_id && Attachment_id.length > 0) {
                // Update only if Attachment_id is present
                const UpdatedData = Object.keys(TransacData).reduce((acc, key) => {
                  if (typeof TransacData[key] === 'string') {
                    acc[key] = TransacData[key].replace(
                      new RegExp(TransacData?.reference_id, 'g'),
                      Attachment_id[0]?.work_order_workflow_step_id
                    );
                  } else {
                    acc[key] = TransacData[key];
                  }
                  return acc;
                }, {});

                transaction_data = JSON.stringify(UpdatedData);
              } else {
                // If Attachment_id is not present, keep original data
                transaction_data = transData?.transaction_data;
              }
            } else {
             continue;
            }

            if (requestUrl) {
              updatePromises.push(
                updatedTransactionListForDependentEndPoint(
                  requestUrl,
                  clientId,
                  transaction_data
                )
              );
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
        }
      );
    });
  });
};


const getUnsyncStepComplete = async(clientUuid,serverId) =>{
  console.log(serverId,"getUnsyncStepComplete")
  console.log(clientUuid,"getUnsyncStepComplete")
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'step complete'`,
        [],
        async (_, { rows }) => {
          const data = await rows.raw();
          console.log(data, "data99999999tkkkkk"); // Use data as needed
          
          for (let transData of data) {
            let requestUrl = transData?.request_uri;
            let clientId = transData?.client_id;
            let transaction_data;

            console.log(transData, "data99999999tkkkkk"); // Use data as needed

            if (transData?.transaction_data) {
              let json;
              try {
                json = JSON.parse(transData?.transaction_data);
              } catch (error) {
                console.error("Failed to parse transaction_data:", error);
                continue; // Skip this iteration
              }


              const referenceId = json?. workorder_workflow_id;
              const setpId = await getStepIdBasedOnReferenceIdWorkflow(referenceId);

              if (setpId && setpId[0]?.work_order_workflow_id) {
                console.log(setpId[0]?.work_order_workflow_id, 'ani2222639999');
                
                let Updatedtransaction_data = {
                  ...json, // Use the parsed JSON object
                  workorder_workflow_id: setpId[0].work_order_workflow_id,
                };

                console.log(Updatedtransaction_data,"UpdateStepCompleteForStepsInOfflineForContent999t")
                transaction_data = JSON.stringify(Updatedtransaction_data);

                await updatedTransactionListForDependentEndPointStepsComplete(
                  requestUrl,
                  clientId,
                  transaction_data,
                );
              } else {
                console.log("work_order_workflow_step_id is undefined");
                continue; // Skip this iteration
              }
            } else {
              console.log('transaction_data not found');
            }
          }

          resolve(data); // Resolve the Promise with the data if needed
        },
        (_, error) => {
          console.error("SQL Execution Error:", error);
          reject(error);
        }
      );
    });
  });
};

const getUnsyncTagData = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'tags'`,
        [],
        async (_, { rows }) => {
          const data = await rows.raw();

          const updatePromises = []; // Store promises for updates
          for (let transData of data) {
            let requestUrl;
            let clientId = transData?.client_id;
            let transaction_data;

            if (transData?.table_name === 'tags') {
              const TransacData = JSON.parse(transData?.transaction_data);
              const  tag_id = await SelectServerIdfromRefIdWf(
                TransacData?.referenceId
              );
              console.log(tag_id, "tag_id999t");

              clientId = transData?.client_id;
              requestUrl = transData?.request_uri;

              if (tag_id && tag_id.length > 0) {
                // Update only if Attachment_id is present
                const UpdatedData = {
                  ...TransacData,
                    referenceId:tag_id[0]?.work_order_workflow_id,
                };
console.log(UpdatedData,"jhgfdsertygh999999767534678")
                transaction_data = JSON.stringify(UpdatedData);
              } else {
                // If Attachment_id is not present, keep original data
                transaction_data = transData?.transaction_data;
              }
            } else {
             continue;
            }

            if (requestUrl) {
              updatePromises.push(
                updatedTransactionListForDependentEndPoint(
                  requestUrl,
                  clientId,
                  transaction_data
                )
              );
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
        }
      );
    });
  });
};



const SelectServerIdfromRefId = async ref_id => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT work_order_workflow_step_id FROM work_order_workflow_step WHERE uuid_id = ? `,
        [ref_id],
        async (_, {rows}) => {
          const data = await rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

const SelectServerIdfromRefIdWf = async(ref_id) =>{
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT work_order_workflow_id FROM work_order_workflow WHERE exchangeId = 1 AND uuid_id = ? `,
        [ref_id],
        async (_, {rows}) => {
          const data = await rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};




// const UpdateNotesForStepsInOffline = async () => {
//   return new Promise((resolve, reject) => {
//     db.transaction(tx => {
//       tx.executeSql(
//         `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'Notes'`,
//         [],
//         async (_, {rows}) => {
//           const data = await rows.raw();

//           for (let transData of data) {
//             let requestUrl;
//             let clientId;
//             let transaction_data;

//             if (transData?.request_uri) {
//               const regex = /referenceId=([a-zA-Z0-9]+)/;
//               const match = transData?.request_uri.match(regex);
//               clientId = transData?.client_id;
//               transaction_data = transData?.transaction_data;
//               if (match) {
//                 const referenceId = match[1];
//                 const setpId = await getStepIdBasedOnReferenceId(referenceId);
             
//                 if (setpId?.[0]?.work_order_workflow_step_id) {
//                   requestUrl = transData?.request_uri?.replace(
//                     /(referenceId=)[^&]*/,
//                     `$1${setpId[0]?.work_order_workflow_step_id}`,
//                   );
//                 } else {
//                   continue; // Keep original request_uri
//                 }
//                 // requestUrl = transData?.request_uri?.replace(/(referenceId=)[^&]*/, `$1${setpId[0]?.work_order_workflow_step_id}`);
//                 await updatedTransactionListForDependentEndPoint(
//                   requestUrl,
//                   clientId,
//                   transaction_data,
//                 );
//               } else {
//               }
//             }
//           }
//           resolve(data); // Resolve the Promise with the data if needed
//         },
//         (_, error) => {
//           reject(error);
//         },
//       );
//     });
//   });
// };


const UpdateNotesForStepsInOffline = async () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'Notes'`,
        [],
        async (_, { rows }) => {
          try {
            const data = rows.raw();

            console.log(data,"UpdateNotesForStepsInOffline999777t")

            // Process each record individually
            for (const transData of data) {
              const { request_uri, client_id, transaction_data } = transData;

              if (!request_uri) {
                console.warn(`Skipping record with missing request_uri for client_id: ${client_id}`);
                continue;
              }

              // Extract referenceId from request_uri
              const regex = /referenceId=([a-zA-Z0-9]+)/;
              const match = request_uri.match(regex);

              if (!match) {
                console.warn(`No referenceId found in request_uri for client_id: ${client_id}`);
                continue;
              }

              const referenceId = match[1];

              // Fetch stepId based on referenceId
              const setpId = await getStepIdBasedOnReferenceId(referenceId);

              if (!setpId?.[0]?.work_order_workflow_step_id) {
                console.warn(`No stepId found for referenceId: ${referenceId}, client_id: ${client_id}`);
                continue;
              }

              // Update requestUrl with the new stepId
              const updatedRequestUrl = request_uri.replace(
                /(referenceId=)[^&]*/,
                `$1${setpId[0].work_order_workflow_step_id}`,
              );

              // Update the transaction list for the dependent endpoint
              // await updatedTransactionListForDependentEndPoint(
              //   updatedRequestUrl,
              //   client_id,
              //   transaction_data,
              // );

              await UpdateNotesForStepsInOfflineTransaction(updatedRequestUrl,client_id);

              console.log(`Successfully updated record for client_id: ${client_id}`);
            }

            resolve(data); // Resolve with the processed data
          } catch (error) {
            reject(error); // Reject the Promise if any error occurs
          }
        },
        (_, error) => {
          reject(error); // Reject the Promise if the SQL query fails
        },
      );
    });
  });
};

const UpdateNotesForStepsInOfflineTransaction = async (updatedRequestUrl, client_id) => {
  console.log("Updated Request URL:", updatedRequestUrl); // More meaningful log message
  console.log("Client ID:", client_id); // More meaningful log message

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE Transactions SET request_uri = ? WHERE client_id = ? AND table_name = 'Notes'`,
        [updatedRequestUrl, client_id],
        (_tx, results) => {
          console.log("Update successful for client_id:", client_id); // Log success
          resolve(results);
        },
        (_tx, error) => {
          console.error("Update failed for client_id:", client_id, error); // Log error
          reject(error);
        }
      );
    });
  });
};


const UpdateStepCompleteForStepsInOffline = async () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'step complete'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();

          for (let transData of data) {
            let requestUrl = transData?.request_uri;
            let clientId = transData?.client_id;
            let transaction_data;

            if (transData?.transaction_data) {
              let json;
              try {
                json = JSON.parse(transData?.transaction_data);
              } catch (error) {
                console.error('Failed to parse transaction_data:', error);
                continue; // Skip this iteration
              }

              const referenceId = json?.wostepId;
              const setpId = await getStepIdBasedOnReferenceId(referenceId);

              if (setpId && setpId[0]?.work_order_workflow_step_id) {
                let Updatedtransaction_data = {
                  ...json, // Use the parsed JSON object
                  wostepId: setpId[0].work_order_workflow_step_id,
                };

                transaction_data = JSON.stringify(Updatedtransaction_data);

                await updatedTransactionListForDependentEndPointStepsComplete(
                  requestUrl,
                  clientId,
                  transaction_data,
                );
              } else {
                continue; // Skip this iteration
              }
            } else {
            }
          }

          resolve(data); // Resolve the Promise with the data if needed
        },
        (_, error) => {
          console.error('SQL Execution Error:', error);
          reject(error);
        },
      );
    });
  });
};



const UpdateStepCompleteForStepsInOfflineForContent = async () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'step complete'`,
        [],
        async (_, { rows }) => {
          const data = await rows.raw();
          console.log(data, "data99999999tkkkkk"); // Use data as needed
          
          for (let transData of data) {
            let requestUrl = transData?.request_uri;
            let clientId = transData?.client_id;
            let transaction_data;

            console.log(transData, "data99999999tkkkkk"); // Use data as needed

            if (transData?.transaction_data) {
              let json;
              try {
                json = JSON.parse(transData?.transaction_data);
              } catch (error) {
                console.error("Failed to parse transaction_data:", error);
                continue; // Skip this iteration
              }


              const referenceId = json?.workorder_step_id;
              const setpId = await getStepIdBasedOnReferenceId(referenceId);

              if (setpId && setpId[0]?.work_order_workflow_step_id) {
                console.log(setpId[0]?.work_order_workflow_step_id, 'ani2222639999');
                
                let Updatedtransaction_data = {
                  ...json, // Use the parsed JSON object
                  workorder_step_id: setpId[0].work_order_workflow_step_id,
                };

                console.log(Updatedtransaction_data,"UpdateStepCompleteForStepsInOfflineForContent999t")
                transaction_data = JSON.stringify(Updatedtransaction_data);

                await updatedTransactionListForDependentEndPointStepsComplete(
                  requestUrl,
                  clientId,
                  transaction_data,
                );
              } else {
                console.log("work_order_workflow_step_id is undefined");
                continue; // Skip this iteration
              }
            } else {
              console.log('transaction_data not found');
            }
          }

          resolve(data); // Resolve the Promise with the data if needed
        },
        (_, error) => {
          console.error("SQL Execution Error:", error);
          reject(error);
        }
      );
    });
  });
};


const getStepIdBasedOnReferenceId = (refId) =>{
  console.log(refId,"alan9999tttt")
      return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT work_order_workflow_step_id FROM work_order_workflow_step WHERE uuid_id = ? ',
          [refId],
          (_, {rows}) => {
            const data = rows.raw();
            console.log(data,"alan9999tttt")
            resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
}

const getStepIdBasedOnReferenceIdWorkflow = (refId) =>{
  console.log(refId,"getStepIdBasedOnReferenceId")
      return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT work_order_workflow_id FROM work_order_workflow WHERE uuid_id = ? ',
          [refId],
          (_, {rows}) => {
            const data = rows.raw();
            console.log(data,"getStepIdBasedOnReferenceId")
            resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
}


export const DeleteTransactionTransactionUploader = (clientId) => {
  return new Promise((resolve, reject) => {
    db.transaction((tx) => {
      tx.executeSql(
        `DELETE FROM Transactions
         WHERE server_sync = 0 
           AND client_id = ?`,
        [clientId], // Pass the clientId as a parameter
        async(tx, result) => {
          console.log('Rows affected:', result.rowsAffected);

          if (result.rowsAffected > 0) {
            console.log("Records deleted successfully.");
            await uploadTransactions();
          } else {
            console.log("No records matched the criteria for deletion.");
          }

          resolve(result.rowsAffected); // Resolve the promise with the number of rows affected
        },
        (tx, error) => {
          console.error('Error deleting records:', error.message);
          reject(error); // Reject the promise with the error
        }
      );
    });
  });
};



export const DeleteTransactionClientIdNotPresentNotesTable = (clientId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM note WHERE note_id = ?',
        [clientId],
        async(_, { rows }) => {
          const data = rows.raw();
          if (data.length === 0) {
            await DeleteTransactionTransactionUploader(clientId);
            console.log(`No data found for clientId: ${clientId}`);
          } else {
            console.log(data, "getStepIdBasedOnReferenceId");
          }
          resolve(data);
        },
        (_, error) => {
          console.error(`Error fetching data for clientId: ${clientId}`, error);
          reject(error);
        }
      );
    });
  });
};


export const DeleteTransactionClientIdNotPresentTagTable = (clientId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM tag WHERE tag_id = ?',
        [clientId],
        async(_, { rows }) => {
          const data = rows.raw();
          if (data.length === 0) {
            await DeleteTransactionTransactionUploader(clientId);
            await uploadTransactions();
            console.log(`No data found for clientId: ${clientId}`);
          } else {
            console.log(data, "getStepIdBasedOnReferenceId");
          }
          resolve(data);
        },
        (_, error) => {
          console.error(`Error fetching data for clientId: ${clientId}`, error);
          reject(error);
        }
      );
    });
  });
};




export const checkAttachmentInLocalDb = (clientId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM attachment WHERE id = ?',
        [clientId],
        async(_, { rows }) => {
          const data = rows.raw();
          if (data.length === 0) {
            resolve(false);
            await DeleteTransactionTransactionUploader(clientId);
            await uploadTransactions();
            console.log(`No data found for clientId: ${clientId}`);
          } else {
            resolve(true);
            console.log(data, "getStepIdBasedOnReferenceId");
          }
        },
        (_, error) => {
          console.error(`Error fetching data for clientId: ${clientId}`, error);
          reject(error);
        }
      );
    });
  });
};

export const checkWorkFlowDb = (clientId,indexID) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM work_order_workflow WHERE work_order_workflow_id = ?',
        [indexID],
        async(_, { rows }) => {
          const data = rows.raw();
          if (data.length === 0) {
            resolve(false);
            await DeleteTransactionTransactionUploader(clientId);
            console.log(`No data found for clientId: ${clientId}`);
          } else {
            resolve(true);
            console.log(data, "getStepIdBasedOnReferenceId");
          }
        },
        (_, error) => {
          console.error(`Error fetching data for clientId: ${clientId}`, error);
          reject(error);
        }
      );
    });
  });
};


export const checkTagDb = (clientId,indexID) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM tag WHERE tag_id = ?',
        [indexID],
        async(_, { rows }) => {
          const data = rows.raw();
          if (data.length === 0) {
            resolve(false);
            await DeleteTransactionTransactionUploader(clientId);
            await uploadTransactions();
            console.log(`No data found for clientId: ${clientId}`);
          } else {
            resolve(true);
            console.log(data, "getStepIdBasedOnReferenceId");
          }
        },
        (_, error) => {
          console.error(`Error fetching data for clientId: ${clientId}`, error);
          reject(error);
        }
      );
    });
  });
};

export const checkNotesDb = (clientId,indexID) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM note WHERE note_id = ?',
        [indexID],
        async(_, { rows }) => {
          const data = rows.raw();
          if (data.length === 0) {
            resolve(false);
            await DeleteTransactionTransactionUploader(clientId);
            await uploadTransactions();
            console.log(`No data found for clientId: ${clientId}`);
          } else {
            resolve(true);
            console.log(data, "checkNotesDb");
          }
        },
        (_, error) => {
          console.error(`Error fetching data for clientId: ${clientId}`, error);
          reject(error);
        }
      );
    });
  });
};







