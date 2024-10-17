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
import { insertOrUpdateAttachment, updateAttachment } from '../sqlDatabase/LocalDbComponents/DbAttachments';

export const getWorkFlowsAsync = async sono => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL + `/workorder_workflow/workorder/${sono}`,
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
      console.log(resJson, 'LINE89986');
      return resJson;
    } else {
      throw new Error('Request failed with status ' + response.status);
    }
  } catch (error) {}
};

export const PostAttachMediaAsync = async inpObj => {
  console.log('added 999t',inpObj);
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

    UpdatedDBStatus = await insertOrUpdateAttachment(inpObj);

    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        requestUrl
        ,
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
  console.log('added 999t',res,UpdatedDBStatus);
  if (res?.success){

    await updateAttachment(res?.data?.attachment?.attachResponses,inpObj?.uuid_uuid);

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
  } else if (UpdatedDBStatus === 'inserted' || UpdatedDBStatus === 'updated'){
    return true;
  } else {
    return false;
  }

  } catch (error) {}
};




export const UpdateWorkorderstep = async inpObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL + '/workorder_workflow/workorder_step/update',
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

export const deleteWorkFlowAsync = async (
  workflow_id,
  work_order_workflow_id,
  sono,
) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url =
      DEV_NINEPACK_URL +
      `/workorder_workflow/workflow/${workflow_id}/workorder_workflow/${work_order_workflow_id}/workorder_id/${sono}`;
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.DELETE, url, headers)
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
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
//   console.log(inpObj?.data, '9999999tttt',inpObj?.offlineData);
//   try {
//      inpObj?.data.map(async(data,index)=>{
//       console.log(data,"9999999tttt")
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

//       console.log(obj,"9999999tttt")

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
//             console.log(resJson,"seda999t")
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
//         console.log('No Input Data ');
//       }

//      });

//   } catch (error) {
//     console.error(error, "error in InsertWorkorderWorkFlow");
//     return { success: false, reason: 'Error in InsertWorkorderWorkFlow', error };
//   }
// };

export const InsertWorkorderWorkFlow = async inpObj => {
  console.log(inpObj?.data, '9999999tttt', inpObj?.offlineData);

  try {
    // Create an array of promises using map
    const promises = inpObj?.data.map(async (data, index) => {
      console.log(data, '9999999tttt');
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
          work_order_id: inpObj?.work_order_id,
          label: data?.label,
          note: data?.notes,
          workflow_id: data?.workflow,
        },
      };

      await insertTransactionFun(
        'work_order_workflow',
        'Add',
        0,
        false,
        data?.uuid_id,
        requestUrl,
        JSON.stringify(obj),
        inpObj?.isConnected,
      );

      const transId = await getTransactionIdFun(obj.uuid);

      await addTransactionInUUID(data, data?.uuid_id);

      console.log(obj, '9999999tttt');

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
            console.log(resJson, 'seda999t');
            if (resJson.success) {
              await UpdateTransactionFun(
                !!resJson?.data, // Shorter way to check if data is not null
                resJson?.data?.workflow?.woworkflowId
                  ? Number(resJson?.data?.workflow?.woworkflowId)
                  : 0,
                data?.uuid_id, // Client-TransactionId
                resJson?.data ? JSON.stringify(resJson?.data) : null,
              );

              await UpdateTransactionInUUID(
                resJson?.data?.workflow,
                transId[0].transaction_id, // Client-TransactionId
                data?.uuid_id,
              );
            }
            return resJson;
          });
        return res;
      } else if (
        inpObj?.isConnected === false &&
        (inpObj?.data?.length > 0 || inpObj?.offlineData?.length > 0)
      ) {
        await UpdateTransactionIdInUUID(
          transId[0].transaction_id, // Client-TransactionId
          data?.uuid_id,
        );
        return {
          success: true,
          data: {
            workflow: {
              workflowId: data?.uuid_id,
              mobileTranslog: {
                data: {
                  note: data?.notes,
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
        console.log('No Input Data');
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
        work_order_id: inpObj?.work_order_id,
        workflow_id: inpObj?.workflow_id,
        step_id: inpObj?.step_id,
        attachment_list: 0,
        content_note: inpObj?.content_note,
        workorder_workflow_id: inpObj?.workorder_workflow_id,
      },
    };

    await insertTransactionFun(
      'work_order_workflow_steps',
      'Add',
      0,
      false,
      inpObj?.uuid_id,
      requestUrl,
      JSON.stringify(obj),
      inpObj?.isConnected,
    );

    const transId = await getTransactionIdFun(obj.uuid);

    await addTransactionInUUID(inpObj, inpObj?.uuid_id);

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
            await UpdateTransactionFun(
              resJson?.data != null ? true : false,
              resJson?.data != null &&
                resJson?.data.woworkflowstepId?.workflowStepId != null
                ? Number(resJson?.data.woworkflowstepId?.workflowStepId)
                : 0, // zero
              inpObj?.uuid_id, // Client-TransactionId
              resJson?.data ? JSON.stringify(resJson?.data) : null,
            );

            await UpdateTransactionInUUID(
              resJson?.data?.woworkflowstepId,
              transId[0].transaction_id, // Client-TransactionId
              inpObj?.uuid_id,
            );
          }
          return resJson;
        });
      return res;
    } else {
      await UpdateTransactionIdInUUID(
        transId[0].transaction_id, // Client-TransactionId
        inpObj?.uuid_id,
      );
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
          `/workorder_workflow/getAttachmentsByStepID/${sono}/${workorder_workflow_id}/${work_order_step_id}`,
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
        DEV_NINEPACK_URL + `/workorder_workflow/equipment/${equipmentId}`,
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
        DEV_NINEPACK_URL + `/attachment/library/equipment/${equipmentId}`,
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

export const workflowUpDateStep = async (woWorkflowid, wostepId, type) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL +
          `/workorder_workflow/upDateStep/${woWorkflowid}/${wostepId}/${
            type ? type : 0
          }`,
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

export const UpdateWork_Order_Workflow = (data, clientId) => {
  console.log(data, 'UpdateWork_Order_Workflow999t');
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE work_order_workflow SET  workflow_id = ?,work_order_workflow_id = ? ,work_order_id = ?,sponsor_id = ?,label_workflow = ?, notes = ?,created_by = ?, created_date = ? , modified_by = ? , modified_date = ? WHERE work_order_workflow_id = ?',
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
            console.log(
              'Transactions work_order_workflow Update Successfull:',
              results,
            );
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
  console.log(data, 'UpdateWork_Order_Workflow999t', clientId);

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
                  work_order_workflow_id = ?,  
              WHERE work_order_workflow_step_id = ?`,
          [
            data?.woworkflowstepId?.mobileTranslog?.data?.work_order_id, // work_order_id
            data?.woworkflowstepId?.workflowStepId, // workflow_step_id
            data?.woworkflowstepId?.mobileTranslog?.content_note || '', // content_note
            JSON.stringify(
              data?.woworkflowstepId?.mobileTranslog?.attachment_list || [],
            ), // attachment_id_list as a stringified array
            data?.woworkflowstepId?.mobileTranslog?.created_by || '', // created_by
            data?.woworkflowstepId?.mobileTranslog?.modified_by || '', // modified_by
            data?.woworkflowstepId?.mobileTranslog?.created_date || '', // created_date
            data?.woworkflowstepId?.mobileTranslog?.modified_date || '', // modified_date
            data?.woworkflowstepId?.mobileTranslog?.sponsor_id, // sponsor_id
            data?.woworkflowstepId?.mobileTranslog?.data.work_order_workflow_id, // work_order_workflow_id
            clientId, // WHERE condition: work_order_workflow_step_id
          ],
          (_, results) => {
            console.log(
              'Transactions work_order_workflow Update Successful:',
              results,
            );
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
