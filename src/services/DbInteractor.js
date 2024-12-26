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
        data?.workflowData[0]?.WoWorkflow?.work_order_workflow_id,
        JSON.stringify(data),
      );
      await UpdateTransactionInUUID(data, transID, clientId);
      // await UpdateWork_Order_Workflow(data, clientId);
       await UpdateWorkFlowAfterServerDataSync(data?.workflowData);
       await UpdateWorkFlowStepsAfterServerDataSync(data?.workflowData);
       await UpdateWork_Order_WorkflowDependency(
        clientId,
        data?.workflowData,
      );
       await UpdateNotesForStepsInOffline();
       await UpdateStepCompleteForStepsInOffline();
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

            // await UpdateTransactionFun(
            //         resJson.data !== null ? true : false,
            //         wostepId,
            //         uuid, // Client-TransactionId
            //         JSON.stringify(resJson),
            //       );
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
            WHEN table_name = 'attachment' THEN 6
            WHEN table_name = 'tags' THEN 7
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
  console.log(clientId,"fffffffffffff99999tttt")
  console.log(tableName,"fffffffffffff99999tttt")
  console.log(responseID,"fffffffffffff99999tttt")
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

const updateDependcyEndPoints = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name != 'work_order'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();

          const updatePromises = []; // Store promises for updates
          for (let transData of data) {
            let requestUrl;
            let clientId = transData?.client_id;
            let transaction_data;

            if (transData?.table_name === 'equipment') {
              requestUrl = transData?.request_uri?.replace(
                clientUuid,
                serverId,
              );
              await updateWorkorderEquipmentWOID(serverId, clientUuid);
            } else if (transData?.table_name === 'Notes') {
              // requestUrl = transData?.request_uri
              // ?.replace(`woId=${clientUuid}`, `woId=${serverId}`)
              // ?.replace(`referenceId=${clientUuid}`, `referenceId=${serverId}`);
              requestUrl = await transData?.request_uri.replace(
                new RegExp(clientUuid, 'g'),
                serverId,
              );
            } else if (transData?.table_name === 'tags') {
              let json = await JSON.parse(transData?.transaction_data);
              requestUrl = transData?.request_uri;
              if (
                json?.work_order_id === clientUuid &&
                json?.referenceId === clientUuid
              ) {
                const UpdataedData = {
                  ...json,
                  work_order_id: serverId,
                  referenceId: serverId,
                };
                transaction_data = JSON.stringify(UpdataedData);
              }

              if (
                json?.work_order_id === clientUuid &&
                json?.referenceType === 30
              ) {
                const UpdataedData = {
                  ...json,
                  work_order_id: serverId,
                };
                transaction_data = JSON.stringify(UpdataedData);
              }

              if (
                json?.work_order_id === clientUuid &&
                json?.referenceType === 11
              ) {
                const updatedData = {
                  ...json,
                  work_order_id: serverId,
                };
                transaction_data = JSON.stringify(updatedData);
              }
            } else if (transData?.table_name === 'work_order_workflow') {
              const TransacData = await JSON.parse(transData?.transaction_data);
              clientId = transData?.client_id;
              requestUrl = transData?.request_uri;
              let UpdatedData;
              let UpDatedTransData;
              if (TransacData?.data?.workorder_id === clientUuid) {
                UpdatedData = {
                  ...TransacData?.data,
                  workorder_id: serverId,
                };
              }
              UpDatedTransData = {
                ...TransacData,
                data: UpdatedData,
              };
              transaction_data = JSON.stringify(UpDatedTransData);
            } else if (transData?.table_name === 'work_order_workflow_steps') {
              const TransacData = await JSON.parse(transData?.transaction_data);
              clientId = transData?.client_id;
              requestUrl = transData?.request_uri;
              let UpdatedData;
              let UpDatedTransData;
              if (TransacData?.data?.work_order_id === clientUuid) {
                UpdatedData = {
                  ...TransacData?.data,
                  work_order_id: serverId,
                };
              }
              UpDatedTransData = {
                ...TransacData,
                data: UpdatedData,
              };
              transaction_data = JSON.stringify(UpDatedTransData);
            } else if (transData?.table_name === 'attachment') {
              const TransacData = await JSON.parse(transData?.transaction_data);

              clientId = transData?.client_id;
              requestUrl = transData?.request_uri;
              let UpdatedData = Object.keys(TransacData).reduce((acc, key) => {
                // Check if the value is a string and replace occurrences of clientUuid
                if (typeof TransacData[key] === 'string') {
                  acc[key] = TransacData[key].replace(
                    new RegExp(clientUuid, 'g'),
                    serverId,
                  );
                } else {
                  // If the value is not a string, keep it unchanged
                  acc[key] = TransacData[key];
                }
                return acc;
              }, {});

              transaction_data = JSON.stringify(UpdatedData);
            } else {
              continue;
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
              continue;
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
    workflowData.map(async data => {
      const attachmentData = await getUnsyncAttachmentData(
        client_id,
        data?.WoWorkflow?.work_order_workflow_id,
      );
    }),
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

const UpdateWorkFlowAfterServerDataSync = async workflowData => {
  const results = await Promise.all(
    workflowData.map(data =>
      getWorkFlowUnsyncData(data?.WoWorkflow?.workflow_id),
    ),
  );

  results.forEach((data, index) => {
    if (workflowData[index]) {
      data.forEach(item => {
        item.work_order_workflow_id =
          workflowData[index]?.WoWorkflow?.work_order_workflow_id;
        item.created_by = workflowData[index]?.WoWorkflow?.created_by;
        item.created_date = workflowData[index]?.WoWorkflow?.created_date;
        item.equipment_id = workflowData[index]?.WoWorkflow?.equipment_id;
        item.exchangeId = true;
        item.label_workflow = workflowData[index]?.WoWorkflow?.label_workflow;
        item.modified_by = workflowData[index]?.WoWorkflow?.modified_by;
        item.modified_date = workflowData[index]?.WoWorkflow?.modified_date;
        item.notes = workflowData[index]?.WoWorkflow?.notes;
        item.sponsor_id = workflowData[index]?.WoWorkflow?.sponsor_id;
        item.work_order_id = workflowData[index]?.WoWorkflow?.work_order_id;
        item.workflow_id = workflowData[index]?.WoWorkflow?.workflow_id;
        item.modified_date = workflowData[index]?.WoWorkflow?.modified_date;
        item.modified_date = workflowData[index]?.WoWorkflow?.modified_date;
        item.modified_date = workflowData[index]?.WoWorkflow?.modified_date;
      });
    }
  });
  await UpdateWorkFlowFunction(results);
};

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

  // Flatten the results array to avoid nested arrays
  const flattenedResults = results.flat(2);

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

  // Map each result item back to the corresponding workflowData step
  filteredResults.forEach(item => {
    // Find the corresponding step data from workflowData based on workflow_step_id
    const matchingStep = workflowData
      .flatMap(data => data.Steps || [])
      .find(step => step.workflow_step_id === item.workflow_step_id);

    if (matchingStep) {
      item.work_order_workflow_step_id =
        matchingStep?.work_order_workflow_step_id;
      item.sponsor_id = matchingStep?.sponsor_id;
      item.work_order_id = matchingStep?.work_order_id;
      item.workflow_step_id = matchingStep?.workflow_step_id;
      item.content_note = matchingStep?.content_note;
      item.workflow_id = matchingStep?.workflow_id;
      item.line_number = matchingStep?.line_number;
      item.work_order_workflow_id = matchingStep?.work_order_workflow_id;
      item.created_by = matchingStep?.created_by;
      item.created_date = matchingStep?.created_date;
      item.modified_by = matchingStep?.modified_by;
      item.modified_date = matchingStep?.modified_date;
      item.step_complete = matchingStep?.step_complete;
      item.step_icon_id = matchingStep?.step_icon_id;
      item.choice_result = matchingStep?.choice_result;
      item.attachment_id_list = matchingStep?.attachment_id_list;
      item.exchangeId = true;
    }
  });

  await UpdateWorkFlowStepsFunction(filteredResults);
};

const getWorkFlowUnsyncData = workflowId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM work_order_workflow WHERE exchangeId = 0 AND workflow_id = ?',
        [workflowId],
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

const getWorkFlowStepsUnsyncData = workflowStepsId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM work_order_workflow_step WHERE exchangeId = 0 AND workflow_step_id = ?',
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

const UpdateWorkFlowFunction = data => {
  return new Promise(async (resolve, reject) => {
    try {
      const flattenedData = data.flat();
      const results = [];

      // Update each workflowData item sequentially
      for (const workflowData of flattenedData) {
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
                   notes = ?, 
                   sponsor_id = ?, 
                   work_order_id = ?, 
                   workflow_id = ? 
               WHERE exchangeId = 0 AND workflow_id = ?`,
              [
                workflowData?.work_order_workflow_id || null,
                workflowData?.created_by || null,
                workflowData?.created_date || '', // Defaults to empty string if undefined
                workflowData?.equipment_id || null,
                true, // If `exchangeId` is meant to be true, keep as is; otherwise, replace with workflowData value
                workflowData?.label_workflow || null,
                workflowData?.modified_by || null,
                workflowData?.modified_date || null,
                workflowData?.notes || null,
                workflowData?.sponsor_id || null,
                workflowData?.work_order_id || null,
                workflowData?.workflow_id || null,
                workflowData?.workflow_id, // for the WHERE clause condition
              ],
              (_, result) => res(result),
              (_, error) => rej(error),
            );
          });
        });

        results.push(result); // Collect the result of each successful update
      }

      resolve(results); // Resolve after all updates are done sequentially
    } catch (error) {
      reject(error); // Reject if any update fails
    }
  });
};

const UpdateWorkFlowStepsFunction = data => {
  return new Promise((resolve, reject) => {
    const flattenedData = data;
    const results = [];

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
               WHERE exchangeId = 0 AND workflow_step_id = ?`,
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
              workflowData?.workflow_step_id,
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
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name != 'work_order'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();

          const updatePromises = []; // Store promises for updates
          for (let transData of data) {
            let requestUrl;
            let clientId = transData?.client_id;
            let transaction_data;

             if (transData?.table_name === 'attachment') {
              const TransacData = await JSON.parse(transData?.transaction_data);
              const Attachment_id = await SelectServerIdfromRefId(
                TransacData?.reference_id,
              );

              clientId = transData?.client_id;
              requestUrl = transData?.request_uri;
              let UpdatedData = Object.keys(TransacData).reduce((acc, key) => {
                // Check if the value is a string and replace occurrences of clientUuid
                if (typeof TransacData[key] === 'string') {
                  acc[key] = TransacData[key].replace(
                    new RegExp(TransacData?.reference_id, 'g'),
                    Attachment_id[0]?.work_order_workflow_step_id,
                  );
                } else {
                  // If the value is not a string, keep it unchanged
                  acc[key] = TransacData[key];
                }
                return acc;
              }, {});

              transaction_data = JSON.stringify(UpdatedData);
            } else {
              continue;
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

// const UpdateNotesForStepsInOffline = async () => {
//   return new Promise((resolve, reject) => {
//     db.transaction(tx => {
//       tx.executeSql(
//         `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'Notes'`,
//         [],
//         async (_, {rows}) => {
//           const data = await rows.raw();
//           console.log(data , "data99999999t"); // Use data as needed
//           for (let transData of data){
//           let requestUrl;
//           let clientId = transData?.client_id;
//           let transaction_data;
//           console.log(transData , "data99999999t"); // Use data as needed
//           if (transData?.request_uri){
//              const regex = /referenceId=([a-zA-Z0-9]+)/;
//              const match = transData?.request_uri.match(regex);
//              console.log(match,"anish")
//              if (match) {
//               const referenceId = match[1];
//               const setpId = await getStepIdBasedOnReferenceId(referenceId);
//                 console.log(setpId[0]?.work_order_workflow_step_id,'ani2222');
//                 if (setpId?.[0]?.work_order_workflow_step_id) {
//                   requestUrl = transData?.request_uri?.replace(
//                     /(referenceId=)[^&]*/,
//                     `$1${setpId[0]?.work_order_workflow_step_id}`
//                   );
//                 } else {
//                   requestUrl = transData?.request_uri; // Keep original request_uri
//                   console.log('Step ID is undefined, keeping original request_uri');
//                 }
//                 // requestUrl = transData?.request_uri?.replace(/(referenceId=)[^&]*/, `$1${setpId[0]?.work_order_workflow_step_id}`);
//               await updatedTransactionListForDependentEndPoint(
//                 requestUrl,
//                 clientId,
//                 transaction_data,
//               );

//             } else {
//               console.log('referenceId not found');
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
          const data = await rows.raw();
          console.log(data, "data99999999t"); // Log data for debugging

          for (let transData of data) {
            let requestUrl;
            let clientId = transData?.client_id;
            let transaction_data = transData?.transaction_data; // Use transaction_data if needed

            console.log(transData, "data99999999t");

            if (transData?.request_uri) {
              const regex = /referenceId=([a-zA-Z0-9]+)/;
              const match = transData?.request_uri.match(regex);
              console.log(match, "anish");

              if (match) {
                const referenceId = match[1];
                const setpId = await getStepIdBasedOnReferenceId(referenceId);

                console.log(setpId?.[0]?.work_order_workflow_step_id, 'ani2222');

                if (setpId?.[0]?.work_order_workflow_step_id) {
                  requestUrl = transData?.request_uri.replace(
                    /(referenceId=)[^&]*/,
                    `$1${setpId[0].work_order_workflow_step_id}`
                  );
                } else {
                  requestUrl = transData?.request_uri; // Keep original request_uri
                  console.log('Step ID is undefined, keeping original request_uri');
                }

                await updatedTransactionListForDependentEndPoint(
                  requestUrl,
                  clientId,
                  transaction_data
                );
              } else {
                console.log('referenceId not found in request_uri');
              }
            }
          }

          resolve(data); // Resolve after the loop completes
        },
        (_, error) => {
          console.error("SQL Execution Error:", error); // Log detailed error
          reject(error);
        }
      );
    });
  });
};


// const getStepIdBasedOnReferenceId = refId => {
//   return new Promise((resolve, reject) => {
//     db.transaction(tx => {
//       tx.executeSql(
//         'SELECT work_order_workflow_step_id FROM work_order_workflow_step WHERE uuid_id = ? ',
//         [refId],
//         (_, {rows}) => {
//           const data = rows.raw();

//           resolve(data);
//         },
//         (_, error) => {
//           reject(error);
//         },
//       );
const UpdateStepCompleteForStepsInOffline = async () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'step complete'`,
        [],
        async (_, { rows }) => {
          const data = await rows.raw();
          console.log(data, "data99999999t"); // Use data as needed
          
          for (let transData of data) {
            let requestUrl;
            let clientId = transData?.client_id;
            let transaction_data;

            console.log(transData, "data99999999t"); // Use data as needed

            if (transData?.transaction_data) {
              let json;
              try {
                json = JSON.parse(transData?.transaction_data);
              } catch (error) {
                console.error("Failed to parse transaction_data:", error);
                continue; // Skip this iteration
              }

              const referenceId = json?.wostepId;
              const setpId = await getStepIdBasedOnReferenceId(referenceId);

              if (setpId && setpId[0]?.work_order_workflow_step_id) {
                console.log(setpId[0]?.work_order_workflow_step_id, 'ani2222');
                
                let Updatedtransaction_data = {
                  ...json, // Use the parsed JSON object
                  wostepId: setpId[0].work_order_workflow_step_id,
                };

                transaction_data = Updatedtransaction_data;

                await updatedTransactionListForDependentEndPoint(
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

