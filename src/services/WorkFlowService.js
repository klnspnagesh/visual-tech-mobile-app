import {
  APIMETHODS,
  notesTagsTypes,
  tableName,
  transactionType,
  getRoundedHHMM,
  getRoundedDDHHMM,
} from '../utils/constants';
import {
  deleteSupersededStepCompleteTransactions,
  hasAlphabets,
  insertTransactionFromObject,
  priorityValc,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import sqliteDb from '../sqlDatabase/SqliteMainDb';
import {workflowDb} from '../screens/workflow/WorkflowParent';

// Workflow tables follow the active Workflows screen (work order or estimate);
// functions that background code calls take a parent and use workflowDb(sqliteDb, parent).
const db = workflowDb(sqliteDb);
import {
  addTransactionInUUID,
  UpdateTransactionIdInUUID,
  UpdateTransactionInUUID,
} from './uuidOperations';
import Strings from '../utils/Strings';
import { splitUnlinkedCompleteFormSteps } from '../utils/unlinkedFormSteps';
import {
  DeleteTransactionTransactionUploader,
  UpdateTransactionTransactionUploader,
} from './DbInteractor';
import Environment from '../config/Environment';
import {MathTruncHandler, MathTruncStringHandler} from '../components/MathTruncHandler';
import NetInfo from '@react-native-community/netinfo';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import { useLoginDetailsStore } from '../store/globalStore';
import { getCustomerIdByWOId } from '../sqlDatabase/LocalDbComponents/DbCustomer';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import useWorkflowDataStore from '../screens/workflow/WorkflowStore/stores/WorkflowDataStore';
import { generateUuidV32 } from './Uuid';
import { closeRunningWorkflowActivityLine } from '../sqlDatabase/LocalDbComponents/localdbTimeSheet';
import { updateWorkflowStepOriginalPathUrl } from '../sqlDatabase/LocalDbComponents/DbMultiplePdfs';
import { ninePackApi, middlewareApi } from './ApiClient';
import { downloadAttachmentToCache } from './LocalDeviceStorage';
import { isEstimateParent } from '../screens/workflow/WorkflowParent';
import {
  addEstimateWorkflows,
  deleteEstimateWorkflow,
  saveEstimateStep,
  saveEstimateWorkflow,
  saveEstimateWorkflowLines,
} from './EstimateWorkflowSync';

export const getWorkFlowsAsync = async sono => {
  try {
    const response = await ninePackApi.get(`/workorder_workflow/workorder/${MathTruncHandler(sono)}`);
    return response.data;
  } catch (error) {
    console.error('Error in getWorkFlowsAsync:', error);
    return null;
  }
};


export const getSpecificWorkFlowsAsync = async () => {
  try {
    const response = await ninePackApi.get('/workorder_workflow/workflow');
    return response.data;
  } catch (error) {
    console.error('[WorkFlowService] getSpecificWorkFlowsAsync failed:', error);
  }
};


export const UpdateWorkorderstep = async (inpObj, isAutomationTrigger = false, parent) => {
  if (isEstimateParent(parent)) {
    return saveEstimateStep({
      stepId: inpObj?.workorder_step_id,
      contentNote: inpObj?.content_note,
      choiceResult: inpObj?.choice_result ?? null,
    });
  }
  let transaction_object;
  try {
    const requestPath = '/workorder_workflow/workorder_steps/update';
    const requestUrl = Environment.ninePackUrl + requestPath;
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const UpdatedObject = {
      workorder_step_id: MathTruncStringHandler(inpObj.workorder_step_id),
      workorder_id: inpObj?.workorder_id,
      workorder_workflow_id: MathTruncStringHandler(inpObj?.workorder_workflow_id),
      content_note: inpObj?.content_note,
      choice_result: inpObj?.choice_result ?? null,
       reference_type: notesTagsTypes.work_order_workflow_step,
      device_local_db_id: 0,
      action: APIMETHODS.POST,
      uuid: inpObj?.uuid_id
    };
    transaction_object = {
      table_name: isAutomationTrigger ? tableName?.automation_step_complete : tableName?.step_complete,
      transaction_type: transactionType.TYPE_ADD,
      server_sync: false,
      client_id: inpObj?.uuid_id,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(UpdatedObject),
      priority: priorityValc(transactionType.TYPE_ADD),
    }

    await deleteSupersededStepCompleteTransactions(UpdatedObject.workorder_step_id, inpObj?.uuid_id);

    if(!isConnected){
      await insertTransactionFromObject(transaction_object);
      return;
    }

    const response = await ninePackApi.post(requestPath, UpdatedObject);
    const resJson = response.data;
    if (resJson?.success === true) {
      await insertTransactionFromObject({
        ...transaction_object,
        server_sync: true,
        server_id: resJson?.data?.work_order_workflow_step_id,
      });
    } else {
      await insertTransactionFromObject(transaction_object);
    }
    return resJson;
  } catch (error) {
    if (transaction_object) {
      await insertTransactionFromObject(transaction_object);
    }
    console.error(error, 'Error in UpdateWorkorderstep>>>>>>');
  }
};

export const UpdateWorkorderstepsInput = async (inpObj, parent) => {
  if (isEstimateParent(parent)) {
    return saveEstimateStep({
      stepId: inpObj?.workorder_step_id,
      contentNote: inpObj?.content_note,
      choiceResult: inpObj?.choice_result ?? null,
    });
  }
  let transaction_object;
  try {
    const requestPath = '/workorder_workflow/workorder_step/update';
    const requestUrl = Environment.ninePackUrl + requestPath;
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
    transaction_object = {
      table_name: tableName?.step_complete,
      transaction_type: transactionType.TYPE_ADD,
      server_sync: false,
      client_id: inpObj?.uuid_id,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(UpdatedObject),
      priority: priorityValc(transactionType.TYPE_ADD),
    }
    if (!isConnected) {
      await insertTransactionFromObject(transaction_object);
      return { success: false, message: 'No internet connection' };
    }

    const response = await ninePackApi.post(requestPath, UpdatedObject);
    const resJson = response.data;

    if (resJson?.success === true) {
      await insertTransactionFromObject({
        ...transaction_object,
        server_sync: true,
        server_id: resJson?.data?.work_order_workflow_step_id,
      });
    } else {
      await insertTransactionFromObject(transaction_object);
    }

    return resJson;
  } catch (error) {
    if (transaction_object) {
      await insertTransactionFromObject(transaction_object);
    }
    console.error('Error in UpdateWorkorderstepsInput:', error);
    throw error;
  }
};

export const updateLocalDbWorkOrderStep = async (
  wostepId,
  contentNote,
  choiceResult,
  parent,
) => {
  const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  if (!isConnected && typeof choiceResult !== 'object') {
    choiceResult = {
      choice_result: Number(choiceResult),
      work_order_workflow_ids: [],
      workflows_name: [],
    };
  }
  choiceResult = choiceResult ? JSON.stringify(choiceResult) : choiceResult;
  return new Promise((resolve, reject) => {
    workflowDb(sqliteDb, parent).transaction(tx => {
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

// The step attribute may hold these as JSON strings or already parsed.
export const parseList = value => {
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const isMultiFlag = value => String(value) === '1' || value === true;

// multi_workflow / associated_workflow sit on the step itself or on one of its
// master_form entries ([{ master_form_id, name, multi_workflow, associated_workflow }]).
export const getMultiWorkflowSource = item => {
  if (isMultiFlag(item?.multi_workflow)) return item;
  return parseList(item?.master_form).find(form => isMultiFlag(form?.multi_workflow)) ?? null;
};

// Ids come back as numbers or strings ('84560' / '84560.0') depending on platform and
// column, and are uuids for rows made offline, so Number() can't compare them.
export const sameId = (a, b) =>
  a != null && a !== '' && b != null && b !== '' &&
  String(a).replace(/\.0+$/, '') === String(b).replace(/\.0+$/, '');

// A workflow added from a "Multi Workflow" button is a copy whose steps fill another
// set of form fields, so like the API each non Complete Form step's master_form_field
// has its trailing number moved up by the copy number (text_field_1 -> text_field_2;
// no number counts as 1: Model -> Model_2).
export const renumberFormField = (field, copyNumber) => {
  const match = String(field).match(/^(.*?)(\d+)$/);
  return match ? `${match[1]}${Number(match[2]) + copyNumber}` : `${field}_${1 + copyNumber}`;
};

const listsWoWorkflow = (attr, woWorkflowId) =>
  parseList(attr?.associated_workflow).some(
    wf => wf?.work_order_workflow_id && sameId(wf.work_order_workflow_id, woWorkflowId),
  );

/**
 * Appends { workflow_id, work_order_workflow_id } to the root step's attribute-level
 * associated_workflow (not the master_form entry's, which holds the dropdown options)
 * after a multi workflow is added from wostep. The root is the step whose
 * associated_workflow already lists wostep's workflow (it was added from there, and
 * every deeper add is recorded on the same root); otherwise wostep is the root.
 * Resolves { rootStepId, attribute } with the updated attribute[0].
 */
export const recordLinkedWorkflow = (sono, wostep, workflowId, woWorkflowId) =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT work_order_workflow_step_id, attribute FROM work_order_workflow_step WHERE work_order_id = ?',
        [MathTruncStringHandler(sono)],
        (_, { rows }) => {
          const steps = rows.raw().map(row => {
            let attr = {};
            try {
              attr = JSON.parse(row?.attribute)?.[0] || {};
            } catch {}
            return { id: MathTruncStringHandler(row?.work_order_workflow_step_id), attr };
          });
          const isPickingStep = s => sameId(s.id, wostep?.workorder_step_id);
          const root =
            steps.find(s => !isPickingStep(s) && listsWoWorkflow(s.attr, wostep?.work_order_workflow_id)) ||
            steps.find(isPickingStep);
          if (!getMultiWorkflowSource(root?.attr)) {
            reject(new Error(`No multi workflow step found for step ${wostep?.workorder_step_id} (${steps.length} steps read)`));
            return;
          }

          root.attr.associated_workflow = [
            ...parseList(root.attr.associated_workflow),
            { workflow_id: MathTruncHandler(workflowId), work_order_workflow_id: MathTruncHandler(woWorkflowId) },
          ];

          tx.executeSql(
            'UPDATE work_order_workflow_step SET attribute = ? WHERE work_order_workflow_step_id = ?',
            [JSON.stringify([root.attr]), root.id],
            (__, result) =>
              result.rowsAffected > 0
                ? resolve({ rootStepId: root.id, attribute: root.attr })
                : reject(new Error(`associated_workflow not saved: no row for step ${root.id}`)),
            (_, error) => {
              reject(error);
              return true;
            },
          );
        },
        (_, error) => {
          reject(error);
          return true;
        },
      );
    });
  });


export const deleteWorkFlowAsync = async (
  workflow_id,
  work_order_workflow_id,
  sono,
  uuidNo,
  isConnected,
  parent,
) => {
  if (isEstimateParent(parent)) {
    return deleteEstimateWorkflow({ workflowId: work_order_workflow_id, estimateId: sono });
  }
  let transaction_object;
  try {
    const requestPath =
      `/VTSWorkflow/workorderworkflow/bulkdelete?work_order_workflow_id=${MathTruncHandler(
        work_order_workflow_id,
      )}&work_order_id=${MathTruncHandler(sono)}`;
    const uuid = await generateUuidV32();

    const requestUrl = Environment.middleWareUrl + requestPath;
      const apiObj = {
      end_time: getRoundedHHMM(),
      uuid: uuid
    }
    const transactionData = apiObj
    const transaction_object = {
      table_name: tableName?.workorder_workflow_Delete,
      transaction_type: transactionType.TYPE_DELETE,
      server_sync: false,
      client_id: uuid,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(transactionData),
      priority: priorityValc(transactionType.TYPE_DELETE),
    }
    if (!isConnected) {
      await insertTransactionFromObject(
        work_order_workflow_id && hasAlphabets(work_order_workflow_id)
          ? { ...transaction_object, server_sync: true }
          : transaction_object
      );
      // Online, BE closes the deleted workflow's running timer row and opens an idle row
      // (pushed over the socket); do the same locally.
      await closeRunningWorkflowActivityLine(work_order_workflow_id, apiObj.end_time, uuid);
      return;
    }
    const response = await middlewareApi.delete(requestPath, { data: apiObj });
    const resJson = response.data;
    if (resJson?.success || resJson === 'Deleted successfully') {
      insertTransactionFromObject({ ...transaction_object, server_sync: true, transaction_data: JSON.stringify(resJson) });
    }

    return resJson;
  } catch (error) {
    if (transaction_object) {
      await insertTransactionFromObject(transaction_object);
    }
  }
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

export const DeleteTransactionforWorkFlowDeleteTag = wowfId => {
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

              if (json?.referenceId === wowfId) {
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


export const getStepsSummary = async () => {
  try {
    const response = await ninePackApi.get('/workorder_workflow/stepsSummary');
    return response.data;
  } catch (error) {
    console.error('[WorkFlowService] getStepsSummary failed:', error);
  }
};

export const getStepChoiceSummary = async () => {
  try {
    const response = await ninePackApi.get('/workorder_workflow/stepsChoiceSummary');
    return response.data;
  } catch (error) {
    console.error('[WorkFlowService] getStepChoiceSummary failed:', error);
  }
};

export const getwoWorkflowSummary = async () => {
  try {
    const response = await ninePackApi.get('/workorder_workflow/woWorkflowSummary');
    return response.data;
  } catch (error) {
    console.error('Error in getwoWorkflowSummary:', error);
    return null;
  }
};

export const getwoWorkflowStepSummary = async () => {
  try {
    const response = await ninePackApi.get('/workorder_workflow/woWorkflowStepSummary');
    return response.data;
  } catch (error) {
    console.error('Error in getwoWorkflowStepSummary:', error);
    return null;
  }
};

export const InsertWorkorderWorkFlow = async inpObj => {
  try {
    // Create an array of promises using map
    const promises = inpObj?.data.map(async (data, index) => {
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
        const response = await ninePackApi.post('/workorder_workflow/addWorkflowUuid', obj);
        return response.data;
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
  parent,
) => {
  if (isEstimateParent(parent)) {
    return addEstimateWorkflows(request_body);
  }
  try {
    const requestPath = '/workorder_workflow/addWorkflowSumamryUuid';
    const requestUrl = Environment.ninePackUrl + requestPath;
    const transaction_object = {
      table_name: tableName?.work_order_workflow,
      transaction_type: transactionType.TYPE_ADD,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(request_body),
      priority: priorityValc(transactionType.TYPE_ADD),
      server_sync: true,
    }
    const res = await ninePackApi.post(requestPath, request_body)
      .then(resp => resp.data)
      .then( resJson => {
        if (resJson.success) {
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
  // Automation workflows are a work order feature (hidden on estimates)
  if (isEstimateParent()) {
    return { success: false, message: 'Automation workflows are not available on estimates' };
  }
  try {
    const response = await ninePackApi.post('/workorder_workflow/workorder_steps/update', request_body);
    return response.data;
  } catch (error) {
    console.error('Error in automationWorkflowsApiCall:', error);
    throw error;
  }
};

// Downloads the step's form PDF as original_<stepId>_<name>.pdf and stores its local path on the step
const saveFormAttributePdf = async (work_order_workflow_step_id, woId, name, form_attribute_url) => {
  // steps whose form PDF isn't generated yet come back with a null url — nothing to download
  if (!form_attribute_url) return null;
  const fileName = name?.toLowerCase().endsWith('.pdf') ? name : `${name}.pdf`;
  const pdfName = `original_${work_order_workflow_step_id}_${fileName}`;
  const original_path_url = await downloadAttachmentToCache(form_attribute_url, pdfName);
  await updateWorkflowStepOriginalPathUrl(work_order_workflow_step_id, woId, original_path_url);
  return original_path_url;
};

export const downloadFormAttribute = async (work_order_workflow_step_id, woId) => {
  try {
    const response = await middlewareApi.get(
      `/Maintenance/FormStep/${work_order_workflow_step_id}?url=true`,
    );

    const resJson = response.data;

    let original_path_url;
    if(resJson.success){
      const {form_attribute_url, name} = resJson?.data;
      original_path_url = await saveFormAttributePdf(work_order_workflow_step_id, woId, name, form_attribute_url);
    }
    return original_path_url;
  } catch (error) {
    console.error('Error in downloadFormAttribute:', error);
    throw error;
  }
};

export const downloadFormAttributeByWorkOrder = async (woId) => {
  try {
    // This endpoint can take longer than the client's default 30s timeout
    // (confirmed slow directly against Swagger) - previously raw fetch had
    // no client-side timeout at all, so give this background prefetch call
    // more room instead of aborting early.
    const response = await middlewareApi.get(`/Maintenance/FormStep/WorkOrder/${woId}?url=true`, { timeout: 120000 });
    const resJson = response.data;

    if (resJson.success) {
      const data = resJson?.data;
      const formAttributes = Array.isArray(data) ? data : data ? [data] : [];
      await Promise.all(
        formAttributes.map(async ({ work_order_workflow_step_id, name, form_attribute_url }) => {
          await saveFormAttributePdf(work_order_workflow_step_id, woId, name, form_attribute_url);
        })
      );
    }
    return resJson;
  } catch (error) {
    console.error('Error in downloadFormAttributeByWorkOrder:', error, woId);
    throw error;
  }
};

export const WorkFlowlineAdd = async (inpObj, uuid, parent) => {
  if (isEstimateParent(parent)) {
    return saveEstimateWorkflowLines(inpObj?.wo_workflow_id_and_line_number_array);
  }
  let transaction_object;
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);

    const requestPath = '/workorder_workflow/updateLineNumberforWorkflow';
    const requestUrl = Environment.ninePackUrl + requestPath;

    transaction_object = {
      table_name: tableName?.workflow_order,
      transaction_type: transactionType.TYPE_EDIT,
      server_sync: false,
      client_id: uuid,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(inpObj),
      priority: priorityValc(transactionType.TYPE_EDIT),
    }

    let res;
    if (isConnected) {
      const response = await ninePackApi.post(requestPath, inpObj);
      const resJson = response.data;
      if (resJson?.success === true) {
        await insertTransactionFromObject({
          ...transaction_object,
          server_sync: true,
        }, null);
      } else {
        await insertTransactionFromObject(transaction_object, null);
      }
      res = resJson;
    } else {
      await insertTransactionFromObject(transaction_object, null);
    }
    return res;
  } catch (error) {
    if (transaction_object) {
      await insertTransactionFromObject(transaction_object, null);
    }
    console.error('Error in WorkFlowlineAdd:', error);
    return { success: false, message: 'Error updating workflow line number' };
  }
};



export const insertWorkflowData = async (dataArray, parent) => {
  if (!Array.isArray(dataArray) || dataArray.length === 0) {
    console.warn('No workflow data to insert.');
    return { success: false, message: 'Empty dataArray' };
  }

  return new Promise((resolve, reject) => {
    workflowDb(sqliteDb, parent).transaction(tx => {
      const tasks = dataArray.map(data => {
        return new Promise((resolveInner, rejectInner) => {
          const w = data?.WoWorkflow || {};

          const insertQuery = `
            INSERT OR REPLACE INTO work_order_workflow (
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
              modified_date,
              response_workflow_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
            JSON.stringify(w.attribute ?? data.attribute ?? []),
            w.uuid_id ?? null,
            Number(w.workflow_complete ?? data.workflow_complete) ? 1 : 0,
            Number(w.modified_by ?? data.modified_by ?? null),
            w.modified_date ?? data.modified_date ?? null,
            // NULL for top-level WFs (so getWoWorkFlow's IS NULL filter includes them);
            // non-null only for automation WFs (which carry response_workflow_id from the server).
            w.response_workflow_id ?? data.response_workflow_id ?? null,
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
                const stepResult = await insertWorkOrderStepData(steps, String(w.work_order_workflow_id ?? ''), parent);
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
  } catch (error) {
    console.error('[WorkFlowService] insertworkorderstep failed:', error);
  }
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

                              const stepInsertFailures = [];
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
                                    stepInsertFailures.push({
                                      workflow_step_id: workflowstepitem?.workflow_step_id,
                                      uuid_id: workflowstepitem?.uuid_id,
                                      error: ex,
                                    });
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
                                  if (stepInsertFailures.length) {
                                    console.error(
                                      `[WorkFlowService] insertWorkflowDataOffline: ${stepInsertFailures.length} of ${workflowsteparray.length} step inserts failed:`,
                                      stepInsertFailures,
                                    );
                                  }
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
        console.error('[WorkFlowService] insertWorkflowDataOffline failed:', error);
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




export const insertWorkOrderStepData = async (stepRows, wowfId, parent) => {
  // Complete Form steps with no form linked are never stored on the device
  const { kept: dataArray } = splitUnlinkedCompleteFormSteps(stepRows, 'insertWorkOrderStepData');
  if (!Array.isArray(dataArray) || dataArray.length === 0) {
    console.warn('No data to insert.');
    return { rowsAffected: 0 };
  }

  return new Promise((resolve, reject) => {
    workflowDb(sqliteDb, parent).transaction(tx => {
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
      const response = await ninePackApi.post('/workorder_workflow/AddWoWorkflowStepsUuid', obj);
      return response.data;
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
  } catch (error) {
    console.error('[WorkFlowService] InsertWorkorderstep failed:', error);
  }
};

export const workflowUpDateStep = async (
  woWorkflowid,
  wostepId,
  type,
  uuid,
  parent,
) => {
  if (isEstimateParent(parent)) {
    // a step id: that step's complete flag; no step id: the whole workflow (every step) complete
    return Number(MathTruncHandler(wostepId)) > 0
      ? saveEstimateStep({ stepId: wostepId, stepComplete: type })
      : saveEstimateWorkflow({ workflowId: woWorkflowid, workflow_complete: true, completeAllSteps: true });
  }
  let transaction_object;
  try {
    const isConnected = await InternetConnectionCheck();
    const requestPath = `/workorder_workflow/upDateStep`;
    const requestUrl = Environment.ninePackUrl + requestPath;
    const updateStepobj = {
      woWorkflowid: MathTruncStringHandler(woWorkflowid),
      wostepId: MathTruncStringHandler(wostepId),
      Type: type ? String(type) : '0',
      endtime: getRoundedHHMM()
    };

    transaction_object = {
      table_name: tableName?.step_complete,
      transaction_type: transactionType.TYPE_ADD,
      server_sync: false,
      client_id: uuid,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(updateStepobj),
      priority: priorityValc(transactionType.TYPE_ADD),
    }

    if (!isConnected) {
      await insertTransactionFromObject(transaction_object);
      return { success: false, message: 'No internet connection' };
    }

    const response = await ninePackApi.post(requestPath, updateStepobj);
    const resJson = response.data;

    if (resJson?.success === true) {
      await insertTransactionFromObject({
        ...transaction_object,
        server_sync: true,
        server_id: resJson?.data?.work_order_workflow_step_id || wostepId,
      });
    } else {
      await insertTransactionFromObject(transaction_object);
    }

    return resJson;
  } catch (error) {
    console.error('Error in workflowUpDateStep:', error);
    await insertTransactionFromObject(transaction_object);
    throw error;
  }
};

export const workflowCompelteUpdate = async (woWorkflowid, type, uuidNo, parent) => {
  if (isEstimateParent(parent)) {
    return saveEstimateWorkflow({ workflowId: woWorkflowid, workflow_complete: Number(type) === 1 });
  }
  if (
    woWorkflowid === null ||
    woWorkflowid === undefined ||
    String(woWorkflowid).trim() === '' ||
    String(woWorkflowid) === '0'
  ) {
    return { success: false, message: 'Invalid work order workflow id' };
  }
  try {
    const isConnected = await InternetConnectionCheck();
    const requestPath = `/workorder_workflow/updateWorkflowComplete`;
    const requestUrl = Environment.ninePackUrl + requestPath;
    const updateStepobj = {
      woWorkflowid: MathTruncStringHandler(woWorkflowid),
      Type: type ? String(type) : '0',
      endtime: getRoundedHHMM(),
      uuid: uuidNo,
    };

    const actionType = transactionType.TYPE_ADD;
    const transaction_object = {
      table_name: tableName?.workflow_complete,
      transaction_type: actionType,
      server_sync: false,
      client_id: uuidNo,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(updateStepobj),
      priority: priorityValc(actionType),
    };

    if (!isConnected) {
      await insertTransactionFromObject(transaction_object);
      // Online, completing the workflow whose timer is running makes BE close that row and
      // open an idle row (pushed over the socket); do the same locally.
      if (updateStepobj.Type === '1') {
        await closeRunningWorkflowActivityLine(woWorkflowid, updateStepobj.endtime, uuidNo);
      }
      return { success: false, message: 'No internet connection' };
    }

    const response = await ninePackApi.post(requestPath, updateStepobj);
    const resJson = response.data;

    if (resJson?.success === true) {
      await insertTransactionFromObject({
        ...transaction_object,
        server_sync: true,
        transaction_data: JSON.stringify(resJson),
      }, null, isConnected);
    } else {
      await insertTransactionFromObject(transaction_object, null);
    }

    return resJson;
  } catch (error) {
    console.error('Error in workflowCompelteUpdate:', error);
    try {
      const transaction_object = {
        table_name: tableName?.workflow_complete,
        transaction_type: transactionType.TYPE_ADD,
        server_sync: false,
        client_id: uuidNo,
        request_uri: Environment.ninePackUrl + `/workorder_workflow/updateWorkflowComplete`,
        transaction_data: JSON.stringify({ woWorkflowid: MathTruncStringHandler(woWorkflowid), Type: type ? String(type) : '0', endtime: getRoundedHHMM(), uuid: uuidNo }),
        priority: priorityValc(transactionType.TYPE_ADD),
      };
      await insertTransactionFromObject(transaction_object, null);
    } catch (txnError) {
      console.error('Failed to insert transaction after error:', txnError);
    }
    throw error;
  }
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

// The middleware binds these as int?: whole numbers go as numbers ("82894.0"
// -> 82894); anything else (an offline uuid) is left for ApiClient's offline
// id resolver to swap before the request is sent.
const toRequestId = value => {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? Math.trunc(num) : value;
};

// Ties a contact to a Create Contact step, or clears it when contactId is null.
// StepId is the step's work_order_workflow_step_id.
// Answers { success, data: [{ work_order_workflow_step_id, contact_id }], reason };
// a 400 carries the same shape with success false, so that is returned too.
// Offline, or when the request never reaches the server (including a contact or
// step that is still waiting to sync), the change is queued for TransactionUploader
// and reported as saved so the step updates locally.
export const updateWorkflowStepContact = async ({ woId, woWfId, woStepId, contactId }) => {
  const requestPath = '/WorkOrder/UpdateWorkflowStepContact';
  const requestBody = {
    WorkOrderId: toRequestId(woId),
    WorkOrderWorkflowId: toRequestId(woWfId),
    StepId: toRequestId(woStepId),
    ContactId: toRequestId(contactId),
  };
  const transaction_object = {
    table_name: tableName?.update_workflow_step_contact,
    transaction_type: transactionType.TYPE_PUT,
    server_sync: false,
    client_id: await generateUuidV32(),
    request_uri: Environment.middleWareUrl + requestPath,
    transaction_data: JSON.stringify(requestBody),
    priority: priorityValc(transactionType.TYPE_PUT),
  };
  const queuedResponse = { success: true, data: null, reason: '' };

  const isConnected = await InternetConnectionCheck();
  if (!isConnected) {
    await insertTransactionFromObject(transaction_object);
    return queuedResponse;
  }
  try {
    const response = await middlewareApi.put(requestPath, requestBody);
    const resJson = response.data;
    if (resJson?.success !== false) {
      await insertTransactionFromObject({
        ...transaction_object,
        server_sync: true,
        server_id: requestBody.StepId,
        transaction_data: JSON.stringify(resJson),
      });
    }
    return resJson;
  } catch (error) {
    // Refused by the server: it would be refused again on every sync, so it isn't queued.
    if (error?.response?.data && typeof error.response.data === 'object') {
      return error.response.data;
    }
    if (error?.response) {
      throw error;
    }
    await insertTransactionFromObject(transaction_object);
    return queuedResponse;
  }
};
