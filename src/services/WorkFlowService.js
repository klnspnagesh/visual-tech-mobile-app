import {
  CONTENT_TYPE,
  ACCEPT,
  APIMETHODS,
  TOKEN,
  notesTagsTypes,
  tableName,
  transactionType,
} from '../utils/constants';
import ReactNativeBlobUtil from 'react-native-blob-util';
import {
  getTransactionIdFun,
  insertTransactionFromObject,
  insertTransactionFun,
  priorityValc,
  UpdateTransactionFun,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import db from '../sqlDatabase/SqliteMainDb';
import {
  addTransactionInUUID,
  UpdateTransactionIdInUUID,
  UpdateTransactionInUUID,
} from './uuidOperations';
import {
  insertAttachmentLink,
  insertOrUpdateAttachment,
  updateAttachment,
  updateAttachmentLink,
} from '../sqlDatabase/LocalDbComponents/DbAttachments';
import Strings from '../utils/Strings';
import {
  DeleteTransactionTransactionUploader,
  UpdateTransactionTransactionUploader,
} from './DbInteractor';
import Environment from '../config/Environment';
import {MathTruncHandler, MathTruncStringHandler} from '../components/MathTruncHandler';
import NetInfo from '@react-native-community/netinfo';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import { getToken, useLoginDetailsStore } from '../store/globalStore';
import { getCustomerIdByWOId } from '../sqlDatabase/LocalDbComponents/DbCustomer';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import useWorkflowDataStore from '../screens/workflow/WorkflowStore/stores/WorkflowDataStore';

export const getWorkFlowsAsync = async sono => {
  try {
    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.GET,
        Environment.ninePackUrl +
          `/workorder_workflow/workorder/${MathTruncHandler(sono)}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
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
    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.POST,
        Environment.ninePackUrl + '/workorder_workflow',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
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

    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${getToken()}`,
    };
    const url = Environment.ninePackUrl + '/workorder_workflow/workflow';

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

const insertAttachmentLinksfirsttime = async inpObj => {
  try {
    if (inpObj?.pdfExists || inpObj?.signatureExists) {
      return;
    }
    const customer_id = inpObj?.reference_type === notesTagsTypes?.customer ? inpObj?.reference_id : await getCustomerIdByWOId(inpObj?.work_order_id) ;
 
    const baseObj = {
      sponsor_id: inpObj?.sponsor_id,
      attachment_id: inpObj?.uuid_uuid, // temporary UUID
      primary: 0,
      created_by: inpObj?.created_by,
      created_date: inpObj?.created_date,
    };
 
    let refs = [];
 
    switch (inpObj?.reference_type) {
      case notesTagsTypes?.work_order_workflow_step:
        refs = [
          { id: inpObj?.reference_id, type: notesTagsTypes?.work_order_workflow_step ,primary: 1},
          { id: MathTruncStringHandler(inpObj?.work_order_id), type: notesTagsTypes?.work_order },
          { id: customer_id, type: notesTagsTypes?.customer },
        ];
        break;
 
      case notesTagsTypes?.work_order:
        refs = [
          { id: inpObj?.reference_id, type: notesTagsTypes?.work_order,primary: 1 },
          { id: customer_id, type: notesTagsTypes?.customer },
        ];
        break;
 
      case notesTagsTypes?.equipment:
        refs = [
          { id: MathTruncStringHandler(inpObj?.reference_id), type: notesTagsTypes?.equipment, primary: 1 },
          { id: customer_id, type: notesTagsTypes?.customer },
        ];
        break;
 
      case notesTagsTypes?.customer:
        refs = [
          { id: inpObj?.reference_id, type: notesTagsTypes?.customer, primary: 1 },
        ];
        break;
 
      default:
        return;
    }
 
    // 🔥 build objects once
    const localattachmentLinks = refs.map(r => ({
      ...baseObj,
      reference_id: r.id,
      reference_type: r.type,
    }));
    // Sequential to avoid race condition: parallel SELECTs all see 0 rows → all INSERT → duplicates
    for (const link of localattachmentLinks) {
      await insertAttachmentLink(link);
    }
 
  } catch (err) {
    console.error('insertAttachmentLinksfirsttime error', err);
  }
};
 

export const PostAttachMediaAsync = async (inpObj, handleAttachmentTable) => {
  const netState = await NetInfo.fetch();
  try {
    let UpdatedDBStatus;
    const newObj = {
      file_type: inpObj.file_type,
      filename: inpObj.filename,
      content: inpObj?.content,
      work_order_id: inpObj.reference_type === notesTagsTypes.equipment ? 0 : isNaN(Number(inpObj.work_order_id))
        ? String(inpObj.work_order_id)
        : Number(inpObj.work_order_id),
      reference_id: isNaN(Number(inpObj.reference_id))
        ? String(inpObj.reference_id)
        : Number(inpObj.reference_id),
      reference_type: inpObj.reference_type,
      uuid_uuid: inpObj.uuid_uuid,
      device_local_db_id: 2,
      action: APIMETHODS.POST,
    };
    const requestUrl =
      Environment.ninePackUrl + '/attachment/AddAttachmentUUID';

    const getWoStatsBasedOnId = useWorkOrderListStore.getState().getWoStatsBasedOnId;
    const transaction_object = {
      table_name: tableName?.attachment,
      transaction_type: transactionType?.TYPE_ADD,
      index_id: 0,
      server_sync: false,
      client_id: inpObj?.uuid_uuid,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(newObj),
      priority: priorityValc(transactionType?.TYPE_ADD),
      // exchangeId: '',
    }
    UpdatedDBStatus = await insertOrUpdateAttachment(
      inpObj,
      handleAttachmentTable,
      inpObj?.isConnected
    );
    await insertAttachmentLinksfirsttime(inpObj)
    if (newObj?.reference_type === notesTagsTypes.work_order_step || newObj?.reference_type === notesTagsTypes.work_order) {

      getWoStatsBasedOnId(MathTruncStringHandler(newObj?.work_order_id), { attachment: true });
    }
    // 🔒 Separated try-catch for the fetch block

    let res = null;
    if (netState.isConnected) {
      try {
        const response = await fetch(requestUrl, {
          method: APIMETHODS.POST,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify(newObj),
        });
        const resJson = await response.json();
        res = resJson;
      } catch (fetchError) {
        console.error(
          'Error during ReactNativeBlobUtil fetch:',
          fetchError.message || fetchError,
        );
        return false;
      }
    } else {
      insertTransactionFromObject(transaction_object, null, inpObj?.isConnected);
    }
    if (!res?.success && netState.isConnected) {
      insertTransactionFromObject(transaction_object, null, inpObj?.isConnected);
    }
    if (res?.success) {
      const attachmentData = res?.data?.attachment?.attachResponses;
      if(inpObj?.file_type?.toLowerCase() === 'signature'){
            const { stepsById: _sBg, updateStep: _updateBg } = useWorkflowDataStore.getState();
        const _bgList = _sBg[attachmentData?.reference_id]?.attachment_list ?? [];
        _updateBg(attachmentData?.reference_id, {
          attachment_list: _bgList.map(att =>
            att?.id === inpObj?.id || att?.attachment_name === inpObj?.attachment_name
              ? {...att, id: attachmentData?.attachment_id} : att
          ),
        });
        }
      await updateAttachment(
        attachmentData,
        inpObj?.uuid_uuid,
        handleAttachmentTable,
      );
      if (Array.isArray(res?.data?.attachment?.attachment_link)) {
        for (const attachLink of res?.data?.attachment?.attachment_link) {
          await updateAttachmentLink(attachLink, inpObj?.uuid_uuid);
        }
      }
      await insertTransactionFromObject({
        ...transaction_object,
        server_transaction_id: res?.data?.attachment?.mobileTranslog?.transaction_id,
        server_sync: true,
        server_id: attachmentData?.attachment_id,
        transaction_data: JSON.stringify(attachmentData)
      }, res?.data?.attachment?.uuidResponse, inpObj?.isConnected);

      return res;
    } else if (
      UpdatedDBStatus === 'inserted' ||
      UpdatedDBStatus === 'updated'
    ) {
      return true;
    } else {
      return false;
    }
  } catch (error) {
    return false;
  }
};

const selectUUID = async () => {
  return new Promise((resolve, reject) => {
    const handleSuccess = (_, {rows}) => resolve(rows.raw());
    const handleError = (_, error) =>
      reject(new Error(error.message || 'Database query failed'));

    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM Transactions',
        // 'SELECT * FROM work_order',
        // 'SELECT * FROM attachment',
        [],
        (_, {rows}) => {
          const data = rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

export const UpdateWorkorderstep = async inpObj => {
  try {
    const requestUrl =
      Environment.ninePackUrl + '/workorder_workflow/workorder_steps/update';
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const UpdatedObject = {
      workorder_step_id: MathTruncStringHandler(inpObj.workorder_step_id),
      workorder_id: inpObj?.workorder_id,
      workorder_workflow_id: MathTruncStringHandler(inpObj?.workorder_workflow_id),
      content_note: inpObj?.content_note,
      choice_result: inpObj?.choice_result ?? null,
      reference_type: notesTagsTypes.work_order_workflow_step,
      device_local_db_id: 2,
      action: APIMETHODS.POST,
      uuid: inpObj?.uuid_id
    };
    const transaction_object = {
      table_name: tableName?.step_complete,
      transaction_type: transactionType.TYPE_ADD,
      index_id: inpObj?.workorder_step_id,
      server_sync: false,
      client_id: inpObj?.uuid_id,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(UpdatedObject),
      priority: priorityValc(transactionType.TYPE_ADD),
      // exchangeId: '',
    }

    if(!isConnected){
      await insertTransactionFromObject(transaction_object);
    }

    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.POST,
        requestUrl,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
        JSON.stringify(UpdatedObject),
      )
      .then(resp => resp.json())
      .then(async resJson => { 
        if (resJson.success === true) {
          await insertTransactionFromObject({
          ...transaction_object,
          server_sync: true,
          server_id: resJson?.data?.work_order_workflow_step_id,
        });
        } else {
          await insertTransactionFromObject(transaction_object);
        }
        return resJson;
      });
    return res;
  } catch (error) {
    console.error(error, 'Error in UpdateWorkorderstep>>>>>>');
  }
};

export const UpdateWorkorderstepsInput = async inpObj => {
  try {
    const requestUrl =
      Environment.ninePackUrl + '/workorder_workflow/workorder_step/update';
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const UpdatedObject = {
      workorder_step_id: MathTruncHandler(inpObj.workorder_step_id),
      workorder_id: inpObj?.workorder_id,
      workorder_workflow_id: MathTruncHandler(inpObj?.workorder_workflow_id),
      content_note: inpObj?.content_note,
      choice_result: inpObj?.choice_result ?? null,
      reference_type: notesTagsTypes.work_order_workflow_step,
      device_local_db_id: 2,
      action: APIMETHODS.POST,
      uuid: inpObj?.uuid_id
    };
    const transaction_object = {
      table_name: tableName?.step_complete,
      transaction_type: transactionType.TYPE_ADD,
      index_id: inpObj?.workorder_step_id,
      server_sync: false,
      client_id: inpObj?.uuid_id,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(UpdatedObject),
      priority: priorityValc(transactionType.TYPE_ADD),
      // exchangeId: '',
    }
    if (!isConnected) {
      await insertTransactionFromObject(transaction_object);
    }
    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.POST,
        requestUrl,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
        JSON.stringify(UpdatedObject),
      )
      .then(resp => resp.json())
      .then(async resJson => {
        if (resJson.success === true) {
          await insertTransactionFromObject({
            ...transaction_object,
            server_sync: true,
            server_id: resJson?.data?.work_order_workflow_step_id,
          });
        } else {
          await insertTransactionFromObject(transaction_object);
        }
        return resJson;
      });
    return res;
  } catch (error) {
    throw error;
  }
};

export const updateLocalDbWorkOrderStep = async (
  wostepId,
  contentNote,
  choiceResult,
) => {
  const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  if (!isConnected) {
    choiceResult = {
      choice_result: Number(choiceResult),
      work_order_workflow_ids: [],
      workflows_name: [],
    }
  }
  choiceResult = choiceResult ? JSON.stringify(choiceResult) : choiceResult
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'UPDATE work_order_workflow_step SET content_note = ?, choice_result = ? WHERE work_order_workflow_step_id = ?',
        [contentNote, choiceResult,MathTruncStringHandler(wostepId)],
        (_, result) => resolve(result.rowsAffected > 0),
        (_, error) => {
          console.error('DB update error:', error);
          reject(error);
        },
      );
    });
  });
};

export const deleteTagAsync = async (tagId, isConnected, tagData, uuidNo) => {
  try {
    const requestUrl = Environment.ninePackUrl + `/tag/${tagId}`;
    await addTransactionInUUID('', uuidNo);
    await insertTransactionFun(
      'Tag Delete',
      'Delete',
      tagId,
      false,
      uuidNo,
      requestUrl,
      {Tag: `Delete${tagId}`},
      isConnected,
    );
    const transId = await getTransactionIdFun(uuidNo);
    if (isConnected) {
      // Online mode
      const headers = {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${getToken()}`,
      };
      const res = await ReactNativeBlobUtil.fetch(APIMETHODS.DELETE, requestUrl, headers)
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
      // Assuming you have a function to handle offline delete operations
      return {success: true, offline: true};
    }
  } catch (error) {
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
  try {
    const requestUrl =
      Environment.middleWareUrl +
      `/VTSWorkflow/workorderworkflow/bulkdelete?work_order_workflow_id=${MathTruncHandler(
        work_order_workflow_id,
      )}&work_order_id=${MathTruncHandler(sono)}`;
    const transactionData = {work_order_workflow: `Delete${work_order_workflow_id}`}
    const transaction_object = {
      table_name: tableName?.workorder_workflow_Delete,
      transaction_type: transactionType.TYPE_DELETE,
      index_id: work_order_workflow_id,
      server_sync: false,
      client_id: work_order_workflow_id,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(transactionData),
      priority: priorityValc(transactionType.TYPE_DELETE),
      // exchangeId: '',
    }
    if (!isConnected) {
      insertTransactionFromObject(transaction_object);
    }
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${getToken()}`,
    };
    const res = await ReactNativeBlobUtil.fetch(APIMETHODS.DELETE, requestUrl, headers)
      .then(resp => resp.json())
      .then(async resJson => {
        if (resJson.success || resJson === 'Deleted successfully') {
          insertTransactionFromObject({...transaction_object, server_sync: true, transaction_data: JSON.stringify(resJson)});
        }
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};

export const DeleteOfflineCreatedWorkflow = async (
  workflow_id,
  sono,
  client_Id,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'work_order_workflow'`,
        [],
        async (_, {rows}) => {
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
                continue; // Skip this iteration
              }

              let workflows = json?.data?.workflows || [];

              for (let i = 0; i < workflows.length; i++) {
                if (
                  // json?.data?.workorder_id === sono &&
                  // workflows[i]?.workflow_id === workflow_id &&
                  clientId === client_Id
                ) {
                  // Remove only the first matching workflow
                  workflows.splice(i, 1);
                  let UpdatedData = {
                    ...json,
                    // data: {
                    //   ...json?.data,
                    //   workflows: workflows,
                    // },
                  };

                  transaction_data = JSON.stringify(UpdatedData);

                  // Perform the update
                  // await updatedTransactionListForDependentEndPoint(
                  //   requestUrl,
                  //   clientId,
                  //   transaction_data,
                  // );

                  await UpdateTransactionTransactionUploader(clientId);

                  isDeleted = true; // Set flag to stop further deletions
                  break; // Break inner loop
                }
              }
            }
          }

          resolve(data); // Resolve the Promise with the data if needed
        },
        (_, error) => {
          reject(error);
        },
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
          reject(error);
        },
      );
    });
  });
};

export const updateWorkFlowAsync = async inpObj => {
  try {
    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.PUT,
        Environment.ninePackUrl + '/workorder_workflow/update/steps',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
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

    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${getToken()}`,
    };
    const url = Environment.ninePackUrl + '/workorder_workflow/stepsSummary';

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

    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${getToken()}`,
    };
    const url =
      Environment.ninePackUrl + '/workorder_workflow/stepsChoiceSummary';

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
    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.GET,
        Environment.ninePackUrl + '/workorder_workflow/woWorkflowSummary',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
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
    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.GET,
        Environment.ninePackUrl + '/workorder_workflow/woWorkflowStepSummary',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      });
    return res;
  } catch (error) {}
};

export const InsertWorkorderWorkFlow = async inpObj => {
  try {
    // Create an array of promises using map
    const promises = inpObj?.data.map(async (data, index) => {
      const requestUrl =
        Environment.ninePackUrl + '/workorder_workflow/addWorkflowUuid';

      let obj = {
        device_local_db_id: 2,
        device_id: 12,
        action: 'post',
        uuid: data?.uuid_id,
        reference_type: 100,
        data: {
          work_order_id: MathTruncHandler(inpObj?.work_order_id),
          label: data?.label,
          note: data?.note,
          workflow_id: data?.workflow,
        },
      };

      if (inpObj?.isConnected === true) {
        const res = await ReactNativeBlobUtil.fetch(
            APIMETHODS.POST,
            requestUrl,
            {
              'Content-Type': CONTENT_TYPE,
              Accept: ACCEPT,
              Authorization: `Bearer ${getToken()}`,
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
    return {success: false, reason: 'Error in InsertWorkorderWorkFlow', error};
  }
};

export const workflowApiCall = async (
  request_body,
  uuid_id,
  isConnected,
  transId,
) => {
  try {
    const requestUrl =
      Environment.ninePackUrl + '/workorder_workflow/addWorkflowSumamryUuid';
    const transaction_object = {
      table_name: tableName?.work_order_workflow,
      transaction_type: transactionType.TYPE_ADD,
      index_id: 0,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(request_body),
      priority: priorityValc(transactionType.TYPE_ADD),
      server_sync: true,
    }
    const res = await fetch(requestUrl, {
      method: APIMETHODS.POST,
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify(request_body),
    })
      .then(resp => resp.json())
      .then( resJson => {
        if (resJson.success) {
          console.log(resJson,'iurhfugbeufefef')
          resJson?.workflow?.workflowData?.map(async (data, index) => {
            await insertTransactionFromObject({
              ...transaction_object,
              client_id: data?.WoWorkflow?.uuid,
              // server_transaction_id: responseData?.data?.mobileTranslog?.transaction_id,
              server_id: data?.WoWorkflow?.work_order_workflow_id,
            });
          },
          );
        }

        return resJson;
      });

    return res;
  } catch (error) {
    console.error(error, 'error in workflowApiCall');
    // Log the error and return or rethrow it as needed
    throw error; // Re-throw if you want the caller function to handle it
  }
};

export const automationWorkflowsApiCall = async (
  request_body,
  // uuid_id,
  // isConnected,
  // transId,
) => {
  try {
    const requestUrl =
      Environment.ninePackUrl + '/workorder_workflow/workorder_steps/update';

    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.POST,
        requestUrl,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
        JSON.stringify(request_body),
      )
      .then(resp => resp.json())
      .then(async resJson => {
        // if (resJson.success) {
        //   const res = resJson?.workflow?.workflowData?.map(
        //     async (data, index) => {
        //       await UpdateTransactionFun(
        //         isConnected,
        //         data?.WoWorkflow != null &&
        //           data?.WoWorkflow?.work_order_workflow_id != null
        //           ? Number(data?.WoWorkflow?.work_order_workflow_id)
        //           : 0, // zero
        //         request_body?.uuid, // Client-TransactionId
        //         data ? JSON.stringify(data) : null,
        //       );

        //       await UpdateTransactionInUUID(
        //         data,
        //         transId[0].transaction_id, // Client-TransactionId
        //         request_body?.uuid,
        //       );
        //     },
        //   );
        // }
        return resJson;
      });

    return res;
  } catch (error) {
    // Log the error and return or rethrow it as needed
    throw error; // Re-throw if you want the caller function to handle it
  }
};

export const WorkFlowlineAdd = async (inpObj,uuid) => {
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);

    await addTransactionInUUID(inpObj, uuid);

    const requestUrl = Environment.ninePackUrl + '/workorder_workflow/updateLineNumberforWorkflow';

    await insertTransactionFun(
      'workflow_order',
      'Edit',
      0, // Zero
      isConnected,
      uuid, // Client-UUID
      requestUrl,
      inpObj,
      isConnected,
    );

    const transId = await getTransactionIdFun(uuid);

    await UpdateTransactionIdInUUID(
      transId[0].transaction_id, // Client-TransactionId
      uuid,
    );
    let res;
    if (isConnected) {
      res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.POST,
        requestUrl,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `Bearer ${getToken()}`,
          },
          JSON.stringify(inpObj),
        )
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson?.success === true) {

            await UpdateTransactionFun(
              isConnected ? true : false,
              null, // zero
              uuid, // Client-TransactionId
              resJson ? JSON.stringify(resJson) : null,
            );

            // await UpdateTransactionInUUID(
            //   responseData?.data?.tag,
            //   transId[0].transaction_id,
            //   uuid,
            // );
          }
          return resJson;
        });
    }
    return res;
  } catch (error) {}
};



export const insertWorkflowData = async (dataArray) => {
  if (!Array.isArray(dataArray) || dataArray.length === 0) {
    console.warn('No workflow data to insert.');
    return { success: false, message: 'Empty dataArray' };
  }

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      const tasks = dataArray.map(data => {
        return new Promise((resolveInner, rejectInner) => {
          const w = data?.WoWorkflow || {};

          const insertQuery = `
            INSERT INTO work_order_workflow (
              workflow_id,
              work_order_workflow_id,
              work_order_id,
              sponsor_id,
              label_workflow,
              note,
              created_by,
              created_date,
              exchangeId,
              line_number,
              attribute,
              uuid_id,
              workflow_complete,
              modified_by,
              modified_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `;

          const insertParams = [
            w.workflow_id ?? data.workflow_id ?? null,
            MathTruncStringHandler(w.work_order_workflow_id ?? data.work_order_workflow_id ?? ''),
            MathTruncStringHandler(w.work_order_id ?? data.work_order_id ?? ''),
            Number(w.sponsor_id ?? data.sponsor_id ?? null),
            w.label_workflow ?? data.label_workflow ?? null,
            w.note ?? data.note ?? null,
            Number(w.created_by ?? data.created_by ?? null),
            w.created_date ?? data.created_date ?? null,
            w.exchangeId ? 1 : 0,
            Number(w.line_number ?? data.line_number ?? null),
            JSON.stringify(w.attribute ?? []),
            w.uuid_id ?? null,
            w.workflow_complete ? 1 : 0,
            Number(w.modified_by ?? data.modified_by ?? null),
            w.modified_date ?? data.modified_date ?? null
          ];

          tx.executeSql(
            insertQuery,
            insertParams,
            async (_tx, result) => {
              const steps = Array.isArray(data.Steps) ? data.Steps : [];
              if (steps.length === 0) {
                return resolveInner({ ok: true, message: 'Workflow inserted (no steps)' });
              }

              try {
                // ✅ Use insertWorkOrderStepData for steps
                const stepResult = await insertWorkOrderStepData(steps, String(w.work_order_workflow_id ?? ''));
                resolveInner({ ok: true, message: `Workflow and ${steps.length} steps inserted.`, newWorkflowId: w.work_order_workflow_id, stepResult });
              } catch (stepErr) {
                console.error('Error inserting steps:', stepErr);
                rejectInner(stepErr);
              }
            },
            (_tx, err) => {
              console.error('Error inserting workflow:', err);
              rejectInner(err);
            }
          );
        });
      });

      Promise.all(tasks)
        .then(results => {
          resolve({ success: true, message: 'All workflows inserted successfully', results });
        })
        .catch(err => {
          console.error('Error inserting workflows:', err);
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
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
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
          const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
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
                                  } catch (ex) {}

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
      } catch (error) {}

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
                    reject(error);
                  });
              } else {
                reject('No rows were affected by the insert operation.');
              }
            },
            (tx, error) => {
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



export const insertWorkOrderStepData = async (dataArray, wowfId) => {
  if (!Array.isArray(dataArray) || dataArray.length === 0) {
    console.warn('No data to insert.');
    return { rowsAffected: 0 };
  }

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      const placeholders = dataArray
        .map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .join(', ');

      const insertQuery = `
        INSERT INTO work_order_workflow_step (
          work_order_workflow_step_id,
          work_order_id,
          workflow_step_id,
          content_note,
          attachment_id_list,
          created_by,
          modified_by,
          created_date,
          modified_date,
          sponsor_id,
          work_order_workflow_id,
          choice_result,
          step_complete,
          line_number,
          workflow_id,
          exchangeId,
          uuid_id,
          attribute,
          choice_attribute
        ) VALUES ${placeholders}
      `;

      const insertParams = dataArray.flatMap(data => [
        MathTruncStringHandler(data.work_order_workflow_step_id ?? ''),      // VARCHAR
        MathTruncStringHandler(data.work_order_id ?? ''),                    // VARCHAR
        Number(data.workflow_step_id ?? null),
        data.content_note ?? null,
        data.attachment_id_list ?? null,
        Number(data.created_by ?? null),
        Number(data.modified_by ?? null),
        data.created_date ?? null,
        data.modified_date ?? null,
        Number(data.sponsor_id ?? null),
        MathTruncStringHandler(data.work_order_workflow_id ?? wowfId ?? ''), // VARCHAR (fall back to wowfId)
        data.choice_result ?? null,
        Number(data.step_complete) ? 1 : 0,
        Number(data.line_number ?? null),
        Number(data.workflow_id ?? null),
        data.exchangeId ? 1 : 0,
        data.uuid_id ?? null,
        JSON.stringify(data.attribute ?? []),
        JSON.stringify(data.choice_attribute ?? []),
      ]);

      tx.executeSql(
        insertQuery,
        insertParams,
        (_tx, result) => {
          resolve(result);
        },
        (_tx, error) => {
          console.error('Error inserting work order workflow steps:', error);
          reject(error);
        }
      );
    });
  });
};
export const InsertWorkorderstep = async inpObj => {
  try {
    const requestUrl =
      Environment.ninePackUrl + '/workorder_workflow/AddWoWorkflowStepsUuid';

    const obj = {
      device_local_db_id: 2,
      device_id: 12,
      action: 'post',
      uuid: inpObj?.uuid_id,
      reference_type: 100,
      data: {
        work_order_id: MathTruncHandler(inpObj?.work_order_id),
        workflow_id: inpObj?.workflow_id,
        step_id: inpObj?.step_id,
        attachment_list: 0,
        content_note: inpObj?.content_note,
        workorder_workflow_id: MathTruncHandler(inpObj?.workorder_workflow_id),
      },
    };

    if (inpObj?.isConnected === true) {
      const res = await ReactNativeBlobUtil.fetch(
          APIMETHODS.POST,
          requestUrl,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `Bearer ${getToken()}`,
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
    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.GET,
        Environment.ninePackUrl +
          `/workorder_workflow/getAttachmentsByStepID/${MathTruncHandler(
            sono,
          )}/${MathTruncHandler(workorder_workflow_id)}/${work_order_step_id}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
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
    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.GET,
        Environment.ninePackUrl +
          `/workorder_workflow/equipment/${MathTruncHandler(equipmentId)}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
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
    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.GET,
        Environment.ninePackUrl +
          `/attachment/library/equipment/${MathTruncHandler(equipmentId)}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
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
  try {
    const isConnected = await InternetConnectionCheck();
    const requestUrl =
      Environment.ninePackUrl + `/workorder_workflow/upDateStep`;
    const updateStepobj = {
      woWorkflowid: MathTruncStringHandler(woWorkflowid),
      wostepId: MathTruncStringHandler(wostepId),
      Type: type ? String(type) : '0',
    };
    const transaction_object = {
      table_name: tableName?.step_complete,
      transaction_type: transactionType.TYPE_ADD,
      index_id: wostepId,
      server_sync: false,
      client_id: uuid,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(updateStepobj),
      priority: priorityValc(transactionType.TYPE_ADD),
      // exchangeId: '',
    }
    if (!isConnected) {
      await insertTransactionFromObject(transaction_object);
    }

    const transId = await getTransactionIdFun(uuid);
    if (isConnected) {
      const res = await ReactNativeBlobUtil.fetch(
          APIMETHODS.POST,
          requestUrl,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `Bearer ${getToken()}`,
          },
          JSON.stringify(updateStepobj),
        )
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson.success === true) {
            await insertTransactionFromObject({
            ...transaction_object,
            server_sync: true,
            server_id: resJson?.data?.work_order_workflow_step_id || wostepId,
          });
          } else {
            await insertTransactionFromObject(transaction_object);
          }
          return resJson;
        });
      return res;
    } else {
      return {};
    }
    
  } catch (error) {}
};

export const workflowCompelteUpdate = async (woWorkflowid, type, uuidNo) => {
  try {
    const isConnected = await InternetConnectionCheck();
    const requestUrl =
      Environment.ninePackUrl + `/workorder_workflow/updateWorkflowComplete`;
    const updateStepobj = {
      woWorkflowid: MathTruncStringHandler(woWorkflowid),
      Type: type ? String(type) : '0',
    };

    await insertTransactionFun(
      'workflow_complete',
      'Add',
      woWorkflowid, // Zero
      false,
      uuidNo, // Client-UUID
      requestUrl,
      updateStepobj,
      0,
    );

    if (isConnected) {
      const res = await ReactNativeBlobUtil.fetch(
          APIMETHODS.POST,
          requestUrl,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `Bearer ${getToken()}`,
          },
          JSON.stringify(updateStepobj),
        )
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson.success === true) {
            await UpdateTransactionFun(
              resJson.data !== null ? true : false,
              woWorkflowid,
              uuidNo, // Client-TransactionId
              JSON.stringify(resJson),
            );
          } else {
          }
          return resJson;
        });
      return res;
    } else {
      return {};
    }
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
            reject(error);
          },
        );
      },
      error => {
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
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
    );
  });
};
