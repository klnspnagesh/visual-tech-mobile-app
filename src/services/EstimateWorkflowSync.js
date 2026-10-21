import {
  ESTIMATE_CHILD_OFFLINE_MESSAGE,
  saveEstimateChildAsync,
} from './EstimateService';
import {showGlobalToast} from '../utils/GlobalToast';
import {MathTruncHandler} from '../components/MathTruncHandler';
import {generateUniqueUuid32} from './Uuid';
import {toLocalEstimateTables} from '../screens/workflow/WorkflowParent';
import {refreshEstimateChildren} from '../screens/estimate/data/estimateChildren';

/**
 * The estimate side of the shared workflow upload helpers (WorkFlowService,
 * WorkflowsRepository). When the Workflows screen runs on an estimate those
 * helpers call these instead of the work order endpoints on visual-tech-api.
 *
 * Everything goes to POST /VTSWorkOrders/Estimate/{table}/Save, online only:
 * nothing is queued in Transactions (the uploader only knows work order
 * endpoints). Offline, the change stays on the device until the next estimate
 * download replaces it, and the technician is told it was not saved.
 *
 * Each helper resolves the server's { success, ... } and never throws, like
 * the work order helpers it stands in for.
 */

const send = async (table, body) => {
  const result = await saveEstimateChildAsync(table, body);
  if (!result.success) {
    showGlobalToast(result.message || ESTIMATE_CHILD_OFFLINE_MESSAGE);
  }
  return result;
};

const id = value => (value == null || value === '' ? null : MathTruncHandler(value));

const refreshEstimate = estimateId => {
  if (estimateId != null) {
    refreshEstimateChildren(estimateId);
  }
};

const parseJson = value => {
  if (typeof value !== 'string') {
    return value ?? null;
  }
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

/** Step answer / note / complete flag (UpdateWorkorderstep, UpdateWorkorderstepsInput, workflowUpDateStep). */
export const saveEstimateStep = ({stepId, stepComplete, contentNote, choiceResult, attachmentIds}) => {
  const body = {estimate_workflow_step_id: id(stepId)};
  if (stepComplete !== undefined) {
    body.step_complete = Boolean(Number(stepComplete));
  }
  if (contentNote !== undefined) {
    body.content_note = contentNote;
  }
  if (choiceResult !== undefined) {
    body.choice_result = choiceResult;
  }
  if (attachmentIds !== undefined) {
    body.attachment_id_list = attachmentIds;
  }
  return send('estimate_workflow_step', body);
};

/** Workflow fields (note, complete flag, equipment, line number); completeAllSteps also ticks every step. */
export const saveEstimateWorkflow = ({workflowId, completeAllSteps, ...fields}) =>
  send('estimate_workflow', {
    action: 'update',
    estimate_workflow_id: id(workflowId),
    ...fields,
    ...(completeAllSteps ? {complete_all_steps: true} : {}),
  });

/** Remove a workflow and its steps (deleteWorkFlowAsync). */
export const deleteEstimateWorkflow = async ({workflowId, estimateId}) => {
  const result = await send('estimate_workflow', {
    action: 'delete',
    estimate_workflow_id: id(workflowId),
    ...(estimateId != null ? {estimate_id: id(estimateId)} : {}),
  });
  refreshEstimate(estimateId);
  return result;
};

/** New line order (WorkFlowlineAdd): [{wo_workflow_id, line_number}]. */
export const saveEstimateWorkflowLines = async lines => {
  const results = await Promise.all(
    (lines ?? []).map(({wo_workflow_id, line_number}) =>
      saveEstimateWorkflow({workflowId: wo_workflow_id, line_number}),
    ),
  );
  return {success: results.every(r => r.success), data: results};
};

/**
 * Add workflows (workflowApiCall). request_body is the work order request:
 * { data: { workorder_id, workflows: [{ workflow, label, note, line_number }],
 *           line_numbers: [{ work_order_workflow_id, line_number }] } }.
 * Resolves the work order response shape
 * { success, workflow: { workflowData: [{ WoWorkflow, Steps }], workflowErrors } }
 * with device column names, so AddWorkFlowPage writes it with insertWorkflowData.
 */
export const addEstimateWorkflows = async request_body => {
  const data = request_body?.data ?? {};
  const estimateId = id(data.workorder_id ?? data.work_order_id);
  const workflowData = [];
  const workflowErrors = [];

  for (const wf of data.workflows ?? []) {
    const uuid = wf.uuid_id ?? wf.uuid ?? generateUniqueUuid32();
    const result = await send('estimate_workflow', {
      action: 'add',
      estimate_id: estimateId,
      workflow_id: id(wf.workflow ?? wf.workflow_id),
      line_number: wf.line_number ?? null,
      uuid_id: uuid,
      ...(wf.response_workflow_id != null ? {response_workflow_id: wf.response_workflow_id} : {}),
    });
    if (!result.success) {
      // same fields the work order response has; WorkflowErrorAlert lists workflow_name
      workflowErrors.push({
        workflow_id: wf.workflow ?? wf.workflow_id,
        workflow_name: wf.label ?? wf.workflow_name ?? '',
        reason: result.message,
      });
      continue;
    }
    const local = toLocalEstimateTables(result.data);
    const workflow = local.find(t => t.tableName === 'estimate_workflow')?.objects?.[0];
    const steps = local.find(t => t.tableName === 'estimate_workflow_step')?.objects ?? [];
    if (!workflow) {
      continue;
    }
    workflowData.push({
      WoWorkflow: {
        ...workflow,
        uuid: uuid,
        attribute: parseJson(workflow.attribute),
        label_workflow: wf.label ?? null,
      },
      Steps: steps.map(step => ({
        ...step,
        attribute: parseJson(step.attribute),
        choice_attribute: parseJson(step.choice_attribute),
      })),
    });
  }

  // new order of the workflows already on the estimate (sent with the add, as for work orders)
  const lines = (data.line_numbers ?? [])
    .filter(line => Number(line?.work_order_workflow_id) > 0)
    .map(line => ({wo_workflow_id: line.work_order_workflow_id, line_number: line.line_number}));
  if (lines.length > 0) {
    await saveEstimateWorkflowLines(lines);
  }

  refreshEstimate(estimateId);
  return {
    success: workflowData.length > 0 || workflowErrors.length === 0,
    workflow: {workflowData, workflowErrors},
  };
};

/** Link / unlink equipment on the estimate, and set it on one workflow when given. */
export const saveEstimateEquipment = async ({estimateId, equipmentId, workflowId, remove = false}) => {
  const result = await send('estimate_equipment', {
    action: remove ? 'delete' : 'add',
    estimate_id: id(estimateId),
    equipment_id: id(equipmentId),
  });
  if (result.success && workflowId != null) {
    await saveEstimateWorkflow({workflowId, equipment_id: remove ? null : id(equipmentId)});
  }
  refreshEstimate(estimateId);
  return result;
};
