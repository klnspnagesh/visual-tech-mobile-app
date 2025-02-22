import {
  DEV_NINEPACK_URL,
  CONTENT_TYPE,
  ACCEPT,
  APIMETHODS,
  TOKEN,
} from '../utils/constants';
import {getUserFromStorageAsync} from '../services/LocalStorage';
import RNFetchBlob from 'rn-fetch-blob';
import {
  getTransactionIdFun,
  insertTransactionFun,
  UpdateTransactionFun,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import db from '../sqlDatabase/SqliteMainDb';
import {
  addTransactionInUUID,
  UpdateTransactionIdInUUID,
  UpdateTransactionInUUID,
} from './uuidOperations';
import {
  insertOrUpdateAttachment,
  updateAttachment,
} from '../sqlDatabase/LocalDbComponents/DbAttachments';
import Strings from '../utils/Strings';
import {woFlowResponse} from '../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import { DeleteTransactionTransactionUploader, updatedTransactionListForDependentEndPoint } from './DbInteractor';
import { generateUuidGlobal } from './Uuid';


export const getWorkFlowsAsync = async sono => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL + `/workorder_workflow/workorder/${Math.trunc(sono)}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      });
    return res;
  } catch (error) {}
};

export const PostWorkFlowsAsync = async inpObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL + '/workorder_workflow',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(inpObj),
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      });
    return res;
  } catch (error) {}
};

export const getSpecificWorkFlowsAsync = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url = DEV_NINEPACK_URL + '/workorder_workflow/workflow';

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: headers,
    });

    if (response.ok) {
      const resJson = await response.json();

      return resJson;
    } else {
      throw new Error('Request failed with status ' + response.status);
    }
  } catch (error) {}
};

export const PostAttachMediaAsync = async (inpObj, handleAttachmentTable) => {
  try {
    let UpdatedDBStatus;
    const token = await getUserFromStorageAsync(TOKEN);

    const requestUrl = DEV_NINEPACK_URL + '/attachment/AddAttachmentUUID';

    await addTransactionInUUID(inpObj, inpObj?.uuid_uuid);

    await insertTransactionFun(
      'attachment',
      'Add',
      0, // Zero
      inpObj?.isConnected,
      inpObj?.uuid_uuid, // Client-UUID
      requestUrl,
      JSON.stringify(inpObj),
      inpObj?.isConnected,
    );

    const transId = await getTransactionIdFun(inpObj?.uuid_uuid);

    await UpdateTransactionIdInUUID(
      transId[0].transaction_id, // Client-TransactionId
      inpObj?.uuid_uuid,
    );

    UpdatedDBStatus = await insertOrUpdateAttachment(
      inpObj,
      handleAttachmentTable,
    );

    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        requestUrl,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(inpObj),
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      });

    if (res?.success) {
      await updateAttachment(
        res?.data?.attachment?.attachResponses,
        inpObj?.uuid_uuid,
        handleAttachmentTable,
      );

      await UpdateTransactionFun(
        inpObj?.isConnected,
        res?.data?.attachment?.attachResponses != null &&
          res?.data?.attachment?.attachResponses?.attachment_id != null
          ? Number(res?.data?.attachment?.attachResponses?.attachment_id)
          : 0, // zero
        inpObj?.uuid_uuid, // Client-TransactionId
        res?.data ? JSON.stringify(res?.data) : null,
      );

      await UpdateTransactionInUUID(
        res?.data?.attachment,
        transId[0].transaction_id, // Client-TransactionId
        inpObj?.uuid_uuid,
      );
      return res;
    } else if (
      UpdatedDBStatus === 'inserted' ||
      UpdatedDBStatus === 'updated'
    ) {
      return true;
    } else {
      return false;
    }
  } catch (error) {}
};

// export const UpdateWorkorderstep = async inpObj => {
//   try {
//     const token = await getUserFromStorageAsync(TOKEN);
//     const res = await RNFetchBlob.config({
//       trusty: true,
//     })
//       .fetch(
//         APIMETHODS.POST,
//         DEV_NINEPACK_URL + '/workorder_workflow/workorder_step/update',
//         {
//           'Content-Type': CONTENT_TYPE,
//           Accept: ACCEPT,
//           Authorization: `Bearer ${token}`,
//         },
//         JSON.stringify(inpObj),
//       )
//       .then(resp => resp.json())
//       .then(resJson => {
//         return resJson;
//       });
//     return res;
//   } catch (error) {}
// };

export const UpdateWorkorderstep = async inpObj => {
  try {
    await addTransactionInUUID('', inpObj?.uuid_id);
    const token = await getUserFromStorageAsync(TOKEN);
    const requestUrl = DEV_NINEPACK_URL + '/workorder_workflow/workorder_step/update';

    const UpdatedObject = {
      workorder_step_id: inpObj.workorder_step_id,
      workorder_id: inpObj?.workorder_id,
      workorder_workflow_id: inpObj?.workorder_workflow_id,
      content_note: inpObj?.content_note,
      choice_result: inpObj?.choice_result,
    };

    console.log(UpdatedObject,"jhvgcuhgyhbv897654")

    await insertTransactionFun(
      'step complete',
      'Add',
      inpObj.workorder_step_id, // Zero
      false,
      inpObj?.uuid_id, // Client-UUID
      requestUrl,
      JSON.stringify(UpdatedObject),
      0,
    );

    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        requestUrl,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(UpdatedObject),
      )
      .then(resp => resp.json())
      .then(async resJson => {
        if (resJson.success === true) {
          console.log(resJson,"contentnote99977777ttt")
          await UpdateTransactionFun(
            resJson?.data !== null ? true : false,
            inpObj?.workorder_step_id,
            inpObj?.uuid_id, // Client-TransactionId
            JSON.stringify(resJson?.data),
          );
        } else {
        }
        return resJson;
      });
    return res;
  } catch (error) {}
};

export const deleteTagAsync = async (tagId, isConnected, tagData, uuidNo) => {
  try {
    const requestUrl = DEV_NINEPACK_URL + `/tag/${tagId}`;
    await addTransactionInUUID('', uuidNo);
    await insertTransactionFun(
      'Tag Delete',
      'Delete',
      tagId,
      false,
      uuidNo,
      requestUrl,
      JSON.stringify({Tag: `Delete${tagId}`}),
      isConnected,
    );
    const transId = await getTransactionIdFun(uuidNo);
    if (isConnected) {
      // Online mode
      const token = await getUserFromStorageAsync(TOKEN);
      const headers = {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      };
      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(APIMETHODS.DELETE, requestUrl, headers)
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson.success) {
            await UpdateTransactionFun(
              isConnected,
              tagId, // zero
              uuidNo, // Client-TransactionId
              JSON.stringify(resJson),
            );
          }
          return resJson;
        })
        .catch(_err => {
          throw new Error('Failed to delete tag online');
        });

      return res;
    } else {
      // Offline mode
      // await insertTransactionFun(
      //   'tags',
      //   'Delete',
      //   tagId, //TODO: index id must  decide based on future requirement
      //   isConnected,
      //   tagId, // Client-UUID
      //   requestUrl,
      //   JSON.stringify(tagData),
      //   isConnected,
      // );

      // Assuming you have a function to handle offline delete operations
      return {success: true, offline: true};
    }
  } catch (error) {
    console.error('Error in deleteTagAsync:', error);
    return {success: false, error: error.message};
  }
};

export const deleteWorkFlowAsync = async (
  workflow_id,
  work_order_workflow_id,
  sono,
  uuidNo,
  isConnected,
) => {

  console.log(workflow_id,"deleteWorkFlowAsync");
  console.log(work_order_workflow_id,"deleteWorkFlowAsync");
  console.log(sono,"deleteWorkFlowAsync");
  console.log(uuidNo,"deleteWorkFlowAsync");
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const requestUrl =
      DEV_NINEPACK_URL +
      `/workorder_workflow/workflow/${workflow_id}/workorder_workflow/${Math.trunc(
        work_order_workflow_id,
      )}/workorder_id/${Math.trunc(sono)}`;
    await addTransactionInUUID('', uuidNo);
    await insertTransactionFun(
      'workorder_workflow Delete',
      'Delete',
      work_order_workflow_id,
      false,
      uuidNo,
      requestUrl,
      JSON.stringify({work_order_workflow: `Delete${work_order_workflow_id}`}),
      isConnected,
    );
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.DELETE, requestUrl, headers)
      .then(resp => resp.json())
      .then(async resJson => {
        if (resJson.success) {
          await UpdateTransactionFun(
            isConnected,
            work_order_workflow_id, // zero
            uuidNo, // Client-TransactionId
            JSON.stringify(resJson),
          );
        }
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};





// export const DeleteOfflineCreatedWorkflow = async (workflow_id, sono) => {
//   return new Promise((resolve, reject) => {
//     db.transaction(tx => {
//       tx.executeSql(
//         `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'work_order_workflow'`,
//         [],
//         async (_, {rows}) => {
//           const data = rows.raw();

//           for (let transData of data) {
//             let requestUrl = transData?.request_uri;
//             let clientId = transData?.client_id;
//             let transaction_data;

//             if (transData?.transaction_data) {
//               let json;
//               try {
//                 json = JSON.parse(transData?.transaction_data);
//               } catch (error) {
//                 console.error('Failed to parse transaction_data:', error);
//                 continue; // Skip this iteration
//               }

//               for (let workflows of json?.data?.workflows){
//                 if (json?.data?.workorder_id  === sono && workflows?.workflow_id === workflow_id) {
//                   let updatedWorkflows = json?.data?.workflows.filter(
//                     item => item.workflow_id !== workflow_id
//                   );
  
//                   let UpdatedData = {
//                     ...json,
//                     data: {
//                       ...json?.data,
//                       workflows: updatedWorkflows,
//                     },
//                   };
  
//                   console.log(UpdatedData, "Updated Data for workflow");
  
//                   transaction_data = JSON.stringify(UpdatedData);
  
//                   // Perform the update
//                   await updatedTransactionListForDependentEndPoint(
//                     requestUrl,
//                     clientId,
//                     transaction_data
//                   );
  
//                   console.log(`Deleted workflow with ID: ${workflow_id}`);
//                   break; // Stop the loop after processing the first match
//                 } else {
//                   console.log("work_order_workflow_step_id does not match");
//                 }
//               }
//             } else {
//             }
//           }

//           resolve(data); // Resolve the Promise with the data if needed
//         },
//         (_, error) => {
//           console.error('SQL Execution Error:', error);
//           reject(error);
//         },
//       );
//     });
//   });
// };


export const DeleteOfflineCreatedWorkflow = async (workflow_id, sono,client_Id) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'work_order_workflow'`,
        [],
        async (_, { rows }) => {
          const data = rows.raw();
          let isDeleted = false; // Flag to track if a workflow has been deleted

          for (let transData of data) {
            if (isDeleted) break; // Stop processing further if a deletion already occurred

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

              let workflows = json?.data?.workflows || [];

              for (let i = 0; i < workflows.length; i++) {
                if (json?.data?.workorder_id === sono && workflows[i]?.workflow_id === workflow_id && clientId === client_Id ) {
                  // Remove only the first matching workflow
                  workflows.splice(i, 1);
                  let UpdatedData = {
                    ...json,
                    data: {
                      ...json?.data,
                      workflows: workflows,
                    },
                  };

                  console.log(UpdatedData, "Updated Data for workflow");

                  transaction_data = JSON.stringify(UpdatedData);

                  // Perform the update
                  await updatedTransactionListForDependentEndPoint(
                    requestUrl,
                    clientId,
                    transaction_data
                  );

                  console.log(`Deleted workflow with ID: ${workflow_id}`);
                  isDeleted = true; // Set flag to stop further deletions
                  break; // Break inner loop
                }
              }
            }
          }

          resolve(data); // Resolve the Promise with the data if needed
        },
        (_, error) => {
          console.error('SQL Execution Error:', error);
          reject(error);
        }
      );
    });
  });
};


export const DeleteTransactionforWorkFlowDeleteTag = index_id => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'tags'`,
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

              if (json?.referenceId === index_id) {
                await DeleteTransactionTransactionUploader(clientId);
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

export const updateWorkFlowAsync = async inpObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.PUT,
        DEV_NINEPACK_URL + '/workorder_workflow/update/steps',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(inpObj),
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});
    return res;
  } catch (error) {}
};

export const getStepsSummary = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url = DEV_NINEPACK_URL + '/workorder_workflow/stepsSummary';

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: headers,
    });

    if (response.ok) {
      const resJson = await response.json();
      return resJson;
    } else {
      throw new Error('Request failed with status ' + response.status);
    }
  } catch (error) {}
};

export const getStepChoiceSummary = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url = DEV_NINEPACK_URL + '/workorder_workflow/stepsChoiceSummary';

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: headers,
    });

    if (response.ok) {
      const resJson = await response.json();
      return resJson;
    } else {
      throw new Error('Request failed with status ' + response.status);
    }
  } catch (error) {}
};

export const getwoWorkflowSummary = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL + '/workorder_workflow/woWorkflowSummary',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      });
    return res;
  } catch (error) {}
};

export const getwoWorkflowStepSummary = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL + '/workorder_workflow/woWorkflowStepSummary',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      });
    return res;
  } catch (error) {}
};

// export const InsertWorkorderWorkFlow = async inpObj => {

//   try {
//      inpObj?.data.map(async(data,index)=>{

//       const requestUrl = DEV_NINEPACK_URL + '/workorder_workflow/addWorkflowUuid';
//       const token = await getUserFromStorageAsync(TOKEN);

//       let  obj = {
//         device_local_db_id: 2,
//         device_id: 12,
//         action: "post",
//         uuid: data.uuid_id,
//         reference_type: 100,
//         data: {
//           work_order_id: inpObj?.work_order_id,
//           label: data?.label,
//           note: data?.notes,
//           workflow_id: data?.workflow,
//         },
//       };

//       await insertTransactionFun(
//         'work_order_workflow',
//         'Add',
//         0,
//         false,
//         data.uuid_id,
//         requestUrl,
//         JSON.stringify(obj),
//         inpObj?.isConnected,
//       );

//       if (inpObj?.isConnected === true) {
//         const res = await RNFetchBlob.config({ trusty: true })
//           .fetch(
//             APIMETHODS.POST,
//             requestUrl,
//             {
//               'Content-Type': CONTENT_TYPE,
//               Accept: ACCEPT,
//               Authorization: `Bearer ${token}`,
//             },
//             JSON.stringify(obj)
//           )
//           .then(resp => resp.json())
//           .then(async (resJson) => {

//             if (resJson.success) {
//               await UpdateTransactionFun(
//                 !!resJson?.data, // Shorter way to check if data is not null
//                 resJson?.data?.workflow?.woworkflowId ? Number(resJson?.data?.workflow?.woworkflowId) : 0,
//                 data.uuid_id, // Client-TransactionId
//                 resJson?.data ? JSON.stringify(resJson?.data) : null,
//               );
//             }
//             return resJson;
//             // resJson?.data?.workflow?.transLog

//           });
//         return res;
//       } else if (inpObj?.isConnected === false && (inpObj?.data?.length > 0 || inpObj?.offlineData?.length > 0  )) {

//       } else {

//       }

//      });

//   } catch (error) {
//     console.error(error, "error in InsertWorkorderWorkFlow");
//     return { success: false, reason: 'Error in InsertWorkorderWorkFlow', error };
//   }
// };

export const InsertWorkorderWorkFlow = async inpObj => {
  try {
    // Create an array of promises using map
    const promises = inpObj?.data.map(async (data, index) => {
      const requestUrl =
        DEV_NINEPACK_URL + '/workorder_workflow/addWorkflowUuid';
      const token = await getUserFromStorageAsync(TOKEN);

      let obj = {
        device_local_db_id: 2,
        device_id: 12,
        action: 'post',
        uuid: data?.uuid_id,
        reference_type: 100,
        data: {
          work_order_id: Math.trunc(inpObj?.work_order_id),
          label: data?.label,
          note: data?.note,
          workflow_id: data?.workflow,
        },
      };

      // await insertTransactionFun(
      //   'work_order_workflow',
      //   'Add',
      //   0,
      //   false,
      //   data?.uuid_id,
      //   requestUrl,
      //   JSON.stringify(obj),
      //   inpObj?.isConnected,
      // );

      // const transId = await getTransactionIdFun(obj.uuid);

      // await addTransactionInUUID(data, data?.uuid_id);

      if (inpObj?.isConnected === true) {
        const res = await RNFetchBlob.config({trusty: true})
          .fetch(
            APIMETHODS.POST,
            requestUrl,
            {
              'Content-Type': CONTENT_TYPE,
              Accept: ACCEPT,
              Authorization: `Bearer ${token}`,
            },
            JSON.stringify(obj),
          )
          .then(resp => resp.json())
          .then(async resJson => {
            if (resJson.success) {
              // await UpdateTransactionFun(
              //   !!resJson?.data, // Shorter way to check if data is not null
              //   resJson?.data?.workflow?.woworkflowId
              //     ? Number(resJson?.data?.workflow?.woworkflowId)
              //     : 0,
              //   data?.uuid_id, // Client-TransactionId
              //   resJson?.data ? JSON.stringify(resJson?.data) : null,
              // );
              // await UpdateTransactionInUUID(
              //   resJson?.data?.workflow,
              //   transId[0].transaction_id, // Client-TransactionId
              //   data?.uuid_id,
              // );
            }
            return resJson;
          });
        return res;
      } else if (
        inpObj?.isConnected === false &&
        (inpObj?.data?.length > 0 || inpObj?.offlineData?.length > 0)
      ) {
        return {
          success: true,
          data: {
            workflow: {
              workflowId: data?.uuid_id,
              mobileTranslog: {
                data: {
                  note: data?.note,
                  label: data?.label,
                  workflow_id: data?.workflow,
                  work_order_id: inpObj?.work_order_id,
                },
              },
            },
          },
          reason: '',
        };
      } else {
      }
    });

    // Wait for all the promises to resolve
    const results = await Promise.all(promises);

    return results;
  } catch (error) {
    console.error(error, 'error in InsertWorkorderWorkFlow');
    return {success: false, reason: 'Error in InsertWorkorderWorkFlow', error};
  }
};

export const workflowApiCall = async (
  request_body,
  uuid_id,
  isConnected,
  transId,
) => {
  console.log(request_body,"workflowApiCall999t")
  try {
    const requestUrl =
      DEV_NINEPACK_URL + '/workorder_workflow/addWorkflowSumamryUuid';
    const token = await getUserFromStorageAsync(TOKEN);

    const res = await RNFetchBlob.config({trusty: true})
      .fetch(
        APIMETHODS.POST,
        requestUrl,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(request_body),
      )
      .then(resp => resp.json())
      .then(async resJson => {
        if (resJson.success) {
          const res = resJson?.workflow?.workflowData?.map(
            async (data, index) => {
              await UpdateTransactionFun(
                isConnected,
                data?.WoWorkflow != null &&
                  data?.WoWorkflow?.work_order_workflow_id != null
                  ? Number(data?.WoWorkflow?.work_order_workflow_id)
                  : 0, // zero
                request_body?.uuid, // Client-TransactionId
                data ? JSON.stringify(data) : null,
              );

              await UpdateTransactionInUUID(
                data,
                transId[0].transaction_id, // Client-TransactionId
                request_body?.uuid,
              );
            },
          );
        }

        return resJson;
      });

    return res;
  } catch (error) {
    // Log the error and return or rethrow it as needed
    console.error('Error during API call:workflowApiCall', error);
    throw error; // Re-throw if you want the caller function to handle it
  }
};

//   return new Promise((resolve, reject) => {
//     for(const workflowDatamain of data){
//       db.transaction(tx => {
//         tx.executeSql(
//           'INSERT INTO work_order_workflow(workflow_id, work_order_workflow_id, work_order_id, sponsor_id, label_workflow, notes, created_by, created_date) VALUES (?,?,?,?,?,?,?,?)',
//           [
//             workflowDatamain?.workflow_id,
//             workflowDatamain?.work_order_workflow_id,
//             workflowDatamain?.work_order_id,
//             workflowDatamain?.sponsor_id,
//             workflowDatamain?.label_workflow,
//             workflowDatamain?.notes || null,
//             workflowDatamain?.created_by,
//             workflowDatamain?.created_date,
//           ],
//           async (_tx, result) => {
//             if (result.rowsAffected > 0) {
//               for (const workflowData of steps) {
//                 try {

//                   const addStepsToDb = await insertWorkOrderStepData(workflowData);
//                   resolve(addStepsToDb);
//                 } catch (err) {
//                   console.error('steps insert failed:', err);
//                   reject(err);
//                 }
//               }
//               resolve(result);
//             } else {
//               reject(new Error('No rows were affected by the insert operation.'));
//             }
//           },
//           (_tx, error) => {
//             reject(error); // Reject if there is an error during the execution
//           }
//         );
//       });
//     }
//   });
// };

// export const insertWorkflowData = (dataArray, steps) => {
//   return new Promise((resolve, reject) => {
//     let updatedWorkflows = []; // Initialize the updatedWorkflows array
//     db.transaction(tx => {
//       // Directly map dataArray and execute SQL inside the map
//       const promises = dataArray?.map(data => {
//         return new Promise((resolve, reject) => {
//           tx.executeSql(
//             'INSERT INTO work_order_workflow(workflow_id, work_order_workflow_id, work_order_id, sponsor_id, label_workflow, notes, created_by, created_date, exchangeId, line_number) VALUES (?,?,?,?,?,?,?,?,?,?)',
//             [
//               data?.WoWorkflow?.workflow_id,
//               data?.WoWorkflow?.work_order_workflow_id,
//               data?.WoWorkflow?.work_order_id,
//               data?.WoWorkflow?.sponsor_id,
//               data?.WoWorkflow?.label_workflow,
//               data?.WoWorkflow?.notes || null,
//               data?.WoWorkflow?.created_by,
//               data?.WoWorkflow?.created_date,
//               true,
//               data?.WoWorkflow?.line_number,
//             ],
//             (tx, result) => {
//               if (result.rowsAffected > 0) {
//                 insertWorkOrderStepData(data?.Steps)
//                   .then(async () => {
//                     const addedWorkflow = await woFlowResponse(
//                       data?.WoWorkflow?.work_order_id,
//                       data?.WoWorkflow?.work_order_workflow_id,
//                     );

//above one is commented conflict

// export const insertWorkflowData = (dataArray, steps) => {

//   return new Promise((resolve, reject) => {
//     let updatedWorkflows = []; // Initialize the updatedWorkflows array
//     db.transaction(tx => {
//       // Directly map dataArray and execute SQL inside the map
//       const promises = dataArray.map(data => {
//         return new Promise((resolve, reject) => {
//           tx.executeSql(
//             'INSERT INTO work_order_workflow(workflow_id, work_order_workflow_id, work_order_id, sponsor_id, label_workflow, notes, created_by, created_date, exchangeId) VALUES (?,?,?,?,?,?,?,?,?)',
//             [
//               data?.WoWorkflow?.workflow_id,
//               data?.WoWorkflow?.work_order_workflow_id,
//               data?.WoWorkflow?.work_order_id,
//               data?.WoWorkflow?.sponsor_id,
//               data?.WoWorkflow?.label_workflow,
//               data?.WoWorkflow?.notes || null,
//               data?.WoWorkflow?.created_by,
//               data?.WoWorkflow?.created_date,
//               true,
//             ],
//             (tx, result) => {
//               if (result.rowsAffected > 0) {
//                 insertWorkOrderStepData(data?.Steps)
//                   .then(async () => {
//                     const addedWorkflow = await woFlowResponse(
//                       data?.WoWorkflow?.work_order_id,
//                       data?.WoWorkflow?.work_order_workflow_id,
//                     );

//                     // If addedWorkflow has data, push it to updatedWorkflows
//                     if (addedWorkflow?.length > 0) {
//                       updatedWorkflows.push(addedWorkflow[0]);
//                     }
//                     resolve('Workflow inserted successfully');
//                   })
//                   .catch(error => {
//                     console.error('Error inserting steps:', error);
//                     reject(error);
//                   });
//               } else {
//                 reject('No rows were affected by the insert operation.');
//               }
//             },
//             (tx, error) => {
//               console.error('Error during workflow insert:', error);
//               reject(error);
//             },
//           );
//         });
//       });

//       // Wait for all insert operations to complete
//       Promise.all(promises)
//         .then(() => {
//           resolve({
//             message: 'All data inserted successfully!',
//             updatedWorkflows,
//           });
//         })
//         .catch(err => {
//           reject(err);
//         });
//     });
//   });
// };

// export const insertWorkflowData = async (dataArray, steps) => {

//   try {
//     return new Promise((resolve, reject) => {
//       let updatedWorkflows = []; // Initialize the updatedWorkflows array
//       db.transaction(tx => {
//         // Directly map dataArray and execute SQL inside the map
//         const promises = dataArray?.map(data => {
//           return new Promise((resolve, reject) => {
//             try {
//               tx.executeSql(
//                 'INSERT INTO work_order_workflow(workflow_id, work_order_workflow_id, work_order_id, sponsor_id, label_workflow, notes, created_by, created_date, exchangeId,line_number) VALUES (?,?,?,?,?,?,?,?,?,?)',
//                 [
//                   data?.WoWorkflow?.workflow_id,
//                   data?.WoWorkflow?.work_order_workflow_id,
//                   data?.WoWorkflow?.work_order_id,
//                   data?.WoWorkflow?.sponsor_id,
//                   data?.WoWorkflow?.label_workflow,
//                   data?.WoWorkflow?.notes || null,
//                   data?.WoWorkflow?.created_by,
//                   data?.WoWorkflow?.created_date,
//                   true,
//                   data?.WoWorkflow?.line_number,
//                 ],
//                 async (tx, result) => {
//                   try {
//                     if (result.rowsAffected > 0) {
//                       insertWorkOrderStepData(data?.Steps)
//                         .then(async () => {
//                           const addedWorkflow = await woFlowResponse(
//                             data?.WoWorkflow?.work_order_id,
//                             data?.WoWorkflow?.work_order_workflow_id,
//                           );

//                           // If addedWorkflow has data, push it to updatedWorkflows
//                           if (addedWorkflow?.length > 0) {
//                             updatedWorkflows.push(addedWorkflow[0]);
//                           }
//                           resolve('Workflow inserted successfully');
//                         })
//                         .catch(error => {
//                           console.error('Error inserting steps:', error);
//                           reject(error);
//                         });
//                     } else {
//                       reject('No rows were affected by the insert operation.');
//                     }
//                   } catch (error) {
//                     console.error(
//                       'Error during workflow step processing:',
//                       error,
//                     );
//                     reject(error);
//                   }
//                 },
//                 (tx, error) => {
//                   console.error('Error during workflow insert:', error);
//                   reject(error);
//                 },
//               );
//             } catch (error) {
//               console.error('Error in SQL transaction:', error);
//               reject(error);
//             }
//           });
//         });

//         // Wait for all insert operations to complete
//         Promise.all(promises)
//           .then(() => {
//             resolve({
//               message: 'All data inserted successfully!',
//               updatedWorkflows,
//             });
//           })
//           .catch(err => {
//             console.error('Error during promise execution:', err);
//             reject(err);
//           });
//       });
//     });
//   } catch (error) {
//     console.error('Error in insertWorkflowData:', error);
//     throw error;
//   }
// };

export const insertWorkflowData = (dataArray, steps) => {
  return new Promise((resolve, reject) => {
    let updatedWorkflows = []; // Initialize the updatedWorkflows array
    db.transaction(tx => {
      // Directly map dataArray and execute SQL inside the map
      const promises = dataArray?.map(data => {
        return new Promise((resolve, reject) => {
          tx.executeSql(
            'INSERT INTO work_order_workflow(workflow_id, work_order_workflow_id, work_order_id, sponsor_id, label_workflow, note, created_by, created_date, exchangeId, line_number) VALUES (?,?,?,?,?,?,?,?,?,?)',
            [
              data?.WoWorkflow?.workflow_id,
              data?.WoWorkflow?.work_order_workflow_id,
              data?.WoWorkflow?.work_order_id,
              data?.WoWorkflow?.sponsor_id,
              data?.WoWorkflow?.label_workflow,
              data?.WoWorkflow?.note || null,
              data?.WoWorkflow?.created_by,
              data?.WoWorkflow?.created_date,
              true,
              data?.WoWorkflow?.line_number,
            ],
            (tx, result) => {
              if (result.rowsAffected > 0) {
                insertWorkOrderStepData(data?.Steps)
                  .then(async () => {
                    const addedWorkflow = await woFlowResponse(
                      data?.WoWorkflow?.work_order_id,
                      data?.WoWorkflow?.work_order_workflow_id,
                    );

                    // If addedWorkflow has data, push it to updatedWorkflows
                    if (addedWorkflow?.length > 0) {
                      updatedWorkflows.push(addedWorkflow[0]);
                    }
                    resolve('Workflow inserted successfully');
                  })
                  .catch(error => {
                    console.error('Error inserting steps:', error);
                    reject(error);
                  });
              } else {
                reject('No rows were affected by the insert operation.');
              }
            },
            (tx, error) => {
              console.error('Error during workflow insert:', error);
              reject(error);
            },
          );
        });
      });

      // Wait for all insert operations to complete
      Promise.all(promises)
        .then(() => {
          resolve({
            message: 'All data inserted successfully!',
            updatedWorkflows,
          });
        })
        .catch(err => {
          reject(err);
        });
    });
  });
};

export const insertworkorderstep = async (
  workorder_step_id,
  workflowstepitem,
  workorder_workflow_id,
  user,
  Today,
  workflow_id,
  wono,
) => {
  // insertAndStepForWorkflow(workflowstepitem, workorder_workflow_id, user);
  const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
  try {
    db.transaction(tx => {
      tx.executeSql(
        'INSERT INTO work_order_workflow_step (work_order_workflow_step_id, work_order_id, workflow_step_id, content_note, attachment_id_list, created_by, modified_by, created_date, modified_date, sponsor_id, work_order_workflow_id, choice_result, step_complete,line_number,workflow_id,exchangeId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?,?,?)',
        [
          workorder_step_id,
          wono,
          workflowstepitem.workflow_step_id,
          '',
          [],
          user,
          user,
          Today,
          Today,
          sponsor_id,
          workorder_workflow_id,
          '',
          0,
          0,
          workflow_id,
          false,
        ],
        (_tx, wostep) => {
          tx.executeSql(
            'SELECT * FROM work_order_workflow_step',
            [],
            (_txwos, wostepsselection) => {
              const woflowsteparray = [];

              for (let i = 0; i < wostepsselection.rows.length; i++) {
                woflowsteparray.push(wostepsselection.rows.item(i));
              }
            },
          );

          if (wostep.rowsAffected > 0) {
            return wostep.rows.item();
            // if (internetConnection) {
            //   // insertTransactionFun(
            //   //   'work_order_workflow_step',
            //   //   'add',
            //   //   workorder_step_id,
            //   //   true,
            //   //   workorder_step_id,
            //   // );
            // }
          }
        },
        error => {},
      );
    });
  } catch (error) {}
};

export const insertWorkflowDataOffline = (
  wfSelected,
  wono,
  user,
  Today,
  isConnected,
  generateUuid,
  request_uuid_id,
) => {
  return new Promise(async (resolve, reject) => {
    try {
      const promises = [];
      let data = [];
      let offlineData = [];
      let workorder_workflow_id = 0; // Declare outside the loop
      let woworkflowres;
      const uuidSet = new Set(); // Create a Set to track unique UUIDs

      // Accumulate data in one go
      for (const it of wfSelected) {
        const workflowData = {
          workflow: it?.workflow_id,
          label: it?.workflow_name,
          notes: it?.note || '',
          uuid_id: it?.uuid_id,
        };
        data.push(workflowData);

        if (isConnected === false) {
          offlineData.push(workflowData);
        }
      }

      // Make API call after the loop, when all data has been accumulated
      try {
        woworkflowres = await InsertWorkorderWorkFlow({
          work_order_id: wono,
          label: wfSelected[0]?.workflow_name,
          notes: wfSelected[0]?.note || '',
          workflow_id: wfSelected[0]?.workflow_id,
          isConnected: isConnected,
          uuid_id: data[0]?.uuid_id,
          data,
          offlineData,
          request_uuid_id,
        });

        if (woworkflowres.length > 0) {
          const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
          for (let data of woworkflowres) {
            promises.push(
              new Promise((resolve, reject) => {
                db.transaction(
                  tx => {
                    tx.executeSql(
                      'INSERT INTO work_order_workflow(workflow_id,work_order_workflow_id, work_order_id, sponsor_id,label_workflow, note, created_by, created_date,exchangeId) VALUES (?,?,?,?,?,?,?,?,?)',
                      [
                        data?.data?.workflow?.mobileTranslog?.data?.workflow_id,
                        data?.data?.workflow?.workflowId,
                        wono,
                        sponsor_id,
                        data?.data?.workflow?.mobileTranslog?.data?.label,
                        data?.data?.workflow?.mobileTranslog.data?.note || null,
                        user,
                        Today,
                        false,
                      ],
                      (_tx, woworkflow) => {
                        if (woworkflow.rowsAffected > 0) {
                          tx.executeSql(
                            'SELECT * FROM workflow_step WHERE workflow_id=? ORDER BY workflow_step_id ASC',
                            [
                              data?.data?.workflow?.mobileTranslog?.data
                                ?.workflow_id,
                            ],
                            async (_txres, workflowstepresults) => {
                              const workflowsteparray = [];

                              // Process each workflow step
                              for (
                                let i = 0;
                                i < workflowstepresults.rows.length;
                                i++
                              ) {
                                // Generate a unique UUID
                                let uuid_workflowstepresults;
                                do {
                                  uuid_workflowstepresults =
                                    await generateUuid();
                                } while (uuidSet.has(uuid_workflowstepresults)); // Ensure it's unique

                                uuidSet.add(uuid_workflowstepresults); // Add to the Set

                                let stepResult =
                                  workflowstepresults.rows.item(i);
                                const updatedStepResult = {
                                  ...stepResult, // Spread the original step result object
                                  uuid_id: uuid_workflowstepresults, // Add the new unique uuid_id
                                };

                                workflowsteparray.push(updatedStepResult);
                              }

                              const stepPromises = workflowsteparray.map(
                                async workflowstepitem => {
                                  let workorder_step_id = 0;
                                  try {
                                    const response = await InsertWorkorderstep({
                                      work_order_id: wono,
                                      workflow_id: workflowstepitem.workflow_id,
                                      step_id:
                                        workflowstepitem.workflow_step_id,
                                      attachment_list: 0,
                                      content_note: '',
                                      workorder_workflow_id:
                                        data?.data?.workflow?.workflowId,
                                      isConnected: isConnected,
                                      uuid_id: workflowstepitem?.uuid_id,
                                    });

                                    if (response.success) {
                                      workorder_step_id =
                                        response.data.woworkflowstepId
                                          ?.workflowStepId;
                                    }
                                  } catch (ex) {
                                    console.error(
                                      'Error inserting workorder step',
                                      ex,
                                    );
                                  }

                                  const resultwostep =
                                    await insertworkorderstep(
                                      workorder_step_id,
                                      workflowstepitem,
                                      data?.data?.workflow?.workflowId,
                                      user,
                                      Today,
                                      workflowstepitem.workflow_id,
                                      wono,
                                    );

                                  return resultwostep;
                                },
                              );

                              Promise.all(stepPromises)
                                .then(() => {
                                  resolve();
                                })
                                .catch(error => {
                                  reject(error);
                                });
                            },
                          );
                        }
                      },
                    );
                  },
                  error => {
                    reject(error);
                  },
                );
              }),
            );
          }
        }
      } catch (error) {
        console.error('Error in API call InsertWorkorderWorkFlow', error);
      }

      Promise.all(promises)
        .then(() => {
          resolve();
        })
        .catch(error => {
          reject(error);
        });
    } catch (error) {
      reject(error);
    }
  });
};

export const insertWorkflowDataDuplicate = (dataArray, steps) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      // Directly map dataArray and execute SQL inside the map
      const promises = dataArray.map(data => {
        return new Promise((resolve, reject) => {
          tx.executeSql(
            'INSERT INTO work_order_workflow(workflow_id, work_order_workflow_id, work_order_id, sponsor_id, label_workflow, note, created_by, created_date, exchangeId) VALUES (?,?,?,?,?,?,?,?,?)',
            [
              data?.WoWorkflow?.workflow_id,
              data?.WoWorkflow?.work_order_workflow_id,
              data?.WoWorkflow?.work_order_id,
              data?.WoWorkflow?.sponsor_id,
              data?.WoWorkflow?.label_workflow,
              data?.WoWorkflow?.note || null,
              data?.WoWorkflow?.created_by,
              data?.WoWorkflow?.created_date,
              true,
            ],
            (tx, result) => {
              if (result.rowsAffected > 0) {
                insertWorkOrderStepData(data?.Steps)
                  .then(() => {
                    resolve('Workflow inserted successfully');
                  })
                  .catch(error => {
                    console.error('Error inserting steps:', error);
                    reject(error);
                  });
              } else {
                reject('No rows were affected by the insert operation.');
              }
            },
            (tx, error) => {
              console.error('Error during workflow insert:', error);
              reject(error);
            },
          );
        });
      });

      // Wait for all insert operations to complete
      Promise.all(promises)
        .then(() => {
          resolve({message: 'All data inserted successfully!'});
        })
        .catch(err => {
          reject(err);
        });
    });
  });
};

// export const insertWorkOrderStepData = async dataArray => {
//   // Create an array to hold promises for each insertion
//   const promises = dataArray.map(data => {
//     return new Promise((resolve, reject) => {
//       db.transaction(tx => {
//         tx.executeSql(
//           'INSERT INTO work_order_workflow_step (work_order_workflow_step_id, work_order_id, workflow_step_id, content_note, attachment_id_list, created_by, modified_by, created_date, modified_date, sponsor_id, work_order_workflow_id, choice_result, step_complete, line_number, workflow_id,exchangeId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? , ? )',
//           [
//             data?.work_order_workflow_step_id,
//             data?.work_order_id,
//             data?.workflow_step_id,
//             data?.content_note,
//             data?.attachment_id_list,
//             data?.created_by,
//             data?.modified_by,
//             data?.created_date,
//             data?.modified_date,
//             data?.sponsor_id,
//             data?.work_order_workflow_id,
//             data?.choice_result,
//             data?.step_complete,
//             data?.line_number,
//             data?.workflow_id,
//             true,
//           ],
//           (_tx, result) => {
//             if (result.rowsAffected > 0) {
//               resolve(result); // Resolve promise on successful insertion
//             } else {
//               reject(
//                 new Error('No rows were affected by the insert operation.'),
//               );
//             }
//           },
//           (_tx, error) => {
//             reject(error); // Reject promise on error
//           },
//         );
//       });
//     });
//   });

//   // Wait for all insertions to complete
//   return Promise.all(promises)
//     .then(results => {
//       return results; // Return results of all insertions
//     })
//     .catch(err => {
//       throw err; // Rethrow the error for further handling if needed
//     });
// };

export const insertWorkOrderStepData = async dataArray => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      // Construct the bulk insert query
      const insertQuery =
        'INSERT INTO work_order_workflow_step (work_order_workflow_step_id, work_order_id, workflow_step_id, content_note, attachment_id_list, created_by, modified_by, created_date, modified_date, sponsor_id, work_order_workflow_id, choice_result, step_complete, line_number, workflow_id, exchangeId) VALUES ' +
        dataArray
          .map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .join(', ');

      // Flatten the data array for the query parameters
      const insertParams = dataArray.flatMap(data => [
        data?.work_order_workflow_step_id,
        data?.work_order_id,
        data?.workflow_step_id,
        data?.content_note,
        data?.attachment_id_list,
        data?.created_by,
        data?.modified_by,
        data?.created_date,
        data?.modified_date,
        data?.sponsor_id,
        data?.work_order_workflow_id,
        data?.choice_result,
        data?.step_complete,
        data?.line_number,
        data?.workflow_id,
        true,
      ]);

      // Execute the bulk insert query
      tx.executeSql(
        insertQuery,
        insertParams,
        (_tx, result) => {
          if (result.rowsAffected > 0) {
            resolve(result); // Resolve promise on successful insertion
          } else {
            reject(new Error('No rows were affected by the insert operation.'));
          }
        },
        (_tx, error) => {
          reject(error); // Reject promise on error
        },
      );
    });
  })
    .then(result => {
      return result; // Return result of the bulk insertion
    })
    .catch(err => {
      throw err; // Rethrow the error for further handling if needed
    });
};
export const InsertWorkorderstep = async inpObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const requestUrl =
      DEV_NINEPACK_URL + '/workorder_workflow/AddWoWorkflowStepsUuid';

    const obj = {
      device_local_db_id: 2,
      device_id: 12,
      action: 'post',
      uuid: inpObj?.uuid_id,
      reference_type: 100,
      data: {
        work_order_id: Math.trunc(inpObj?.work_order_id),
        workflow_id: inpObj?.workflow_id,
        step_id: inpObj?.step_id,
        attachment_list: 0,
        content_note: inpObj?.content_note,
        workorder_workflow_id: Math.trunc(inpObj?.workorder_workflow_id),
      },
    };

    if (inpObj?.isConnected === true) {
      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          APIMETHODS.POST,
          requestUrl,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `Bearer ${token}`,
          },
          JSON.stringify(obj),
        )
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson.success) {
          }
          return resJson;
        });
      return res;
    } else {
      return {
        success: true,
        data: {
          woworkflowstepId: {
            workflowStepId: inpObj?.uuid_id,
            mobileTranslog: {
              data: {
                step_id: inpObj?.step_id,
                workflow_id: inpObj?.workflow_id,
                content_note: inpObj?.content_note,
                work_order_id: inpObj?.work_order_id,
                attachment_list: 0,
                workorder_workflow_id: inpObj?.workorder_workflow_id,
              },
            },
          },
        },
        reason: '',
      };
    }
  } catch (error) {}
};

export const getworkFlowsAttachments = async (
  sono,
  workorder_workflow_id,
  work_order_step_id,
) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL +
          `/workorder_workflow/getAttachmentsByStepID/${Math.trunc(
            sono,
          )}/${Math.trunc(workorder_workflow_id)}/${work_order_step_id}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      });
    return res;
  } catch (error) {}
};

export const getEquipmentWorkFlows = async equipmentId => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL +
          `/workorder_workflow/equipment/${Math.trunc(equipmentId)}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      });
    return res;
  } catch (error) {
    throw error;
  }
};

export const getEquipmentLibrary = async equipmentId => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL +
          `/attachment/library/equipment/${Math.trunc(equipmentId)}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      });
    return res;
  } catch (error) {
    throw error;
  }
};

export const workflowUpDateStep = async (
  woWorkflowid,
  wostepId,
  type,
  uuid,
) => {
  if (!type) {
    return;
  }

  try {
    await addTransactionInUUID('', uuid);
    const token = await getUserFromStorageAsync(TOKEN);
    const requestUrl = DEV_NINEPACK_URL + `/workorder_workflow/upDateStep`;

    const updateStepobj = {
      woWorkflowid: woWorkflowid,
      wostepId: Math.trunc(wostepId),
      type: type ? type : 0,
    };

    console.log(updateStepobj,"ihgfdtygh99999999t")

    await insertTransactionFun(
      'step complete',
      'Add',
      wostepId, // Zero
      false,
      uuid, // Client-UUID
      requestUrl,
      JSON.stringify(updateStepobj),
      0,
    );

    const transId = await getTransactionIdFun(uuid);

    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        requestUrl,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(updateStepobj),
      )
      .then(resp => resp.json())
      .then(async resJson => {
    console.log(updateStepobj,"ihgfdtygh99999999t")
        if (resJson.success === true) {

          await UpdateTransactionFun(
            resJson.data !== null ? true : false,
            wostepId,
            uuid, // Client-TransactionId
            JSON.stringify(resJson),
          );
        } else {
        }
        return resJson;
      });
    return res;
  } catch (error) {}
};

export const UpdateWork_Order_Workflow = (data, clientId) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE work_order_workflow SET  workflow_id = ?,work_order_workflow_id = ? ,work_order_id = ?,sponsor_id = ?,label_workflow = ?, note = ?,created_by = ?, created_date = ? , modified_by = ? , modified_date = ? WHERE work_order_workflow_id = ?',
          [
            data?.workflow?.mobileTranslog?.data?.workflow_id,
            data?.workflow?.workflowId,
            data?.workflow?.mobileTranslog?.data?.work_order_id,
            data?.workflow?.mobileTranslog?.sponsor_id,
            data?.workflow?.mobileTranslog?.data?.label,
            data?.workflow?.mobileTranslog.data?.note || null,
            data?.workflow?.mobileTranslog?.created_by,
            data?.workflow?.mobileTranslog?.created_date,
            data?.workflow?.mobileTranslog?.modified_by,
            data?.workflow?.mobileTranslog?.modified_date,
            clientId,
          ],
          (_, results) => {
            resolve(results);
          },
          (_, error) => {
            console.error(
              'Transactions work_order_workflow Update error:',
              error,
            );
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

export const UpdateWork_Order_Workflow_Steps = (data, clientId) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE work_order_workflow_step 
              SET work_order_id = ?, 
                  work_order_workflow_step_id = ?, 
                  content_note = ?, 
                  attachment_id_list = ?, 
                  created_by = ?, 
                  modified_by = ?, 
                  created_date = ?, 
                  modified_date = ?, 
                  sponsor_id = ?, 
                  work_order_workflow_id = ?  
              WHERE work_order_workflow_step_id = ?`,
          [
            data?.woworkflowstepId?.mobileTranslog?.data?.work_order_id || null, // work_order_id
            data?.woworkflowstepId?.workflowStepId || null, // work_order_workflow_step_id
            data?.woworkflowstepId?.mobileTranslog?.content_note || '', // content_note
            JSON.stringify(
              data?.woworkflowstepId?.mobileTranslog?.attachment_list || [],
            ), // attachment_id_list as a stringified array
            data?.woworkflowstepId?.mobileTranslog?.created_by || '', // created_by
            data?.woworkflowstepId?.mobileTranslog?.modified_by || '', // modified_by
            data?.woworkflowstepId?.mobileTranslog?.created_date || '', // created_date
            data?.woworkflowstepId?.mobileTranslog?.modified_date || '', // modified_date
            data?.woworkflowstepId?.mobileTranslog?.sponsor_id || null, // sponsor_id
            data?.woworkflowstepId?.mobileTranslog?.data
              ?.workorder_workflow_id || null, // work_order_workflow_id
            clientId, // WHERE condition: work_order_workflow_step_id
          ],
          (_, results) => {
            if (results.rowsAffected > 0) {
              resolve(results);
            } else {
              reject(new Error('No rows affected'));
            }
          },
          (_, error) => {
            console.error(
              'Transactions work_order_workflow Update error:',
              error,
            );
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
