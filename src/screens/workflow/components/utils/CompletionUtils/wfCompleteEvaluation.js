import useIsConnected from "../../../../../components/atoms/useIsConnected";
import { workflowCompelteUpdate } from "../../../../../services/WorkFlowService";
import { getWoFlowStepAndType } from "../../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes";
import { updateStepComplete, workflowCmpltStatus } from "../../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository";
import { checkStepRules } from "../../../CheckStepRules";
import useWorkflowDataStore from "../../../WorkflowStore/stores/WorkflowDataStore";
import { areAllStepsCompleted } from "../workflowStepUtils";
import NetInfo from '@react-native-community/netinfo';

const updateWorkflow = useWorkflowDataStore.getState().updateWorkflow;
const updateStep = useWorkflowDataStore.getState().updateStep;


export const processWorkflowCompletion = async ({
  specificStep,
  sono,
}) => {
  const workflowId = Number(specificStep.work_order_workflow_id);
  const stepId = Number(specificStep.workorder_step_id);

  // helper: normalize complete flag
  const isComplete = (v) => v === 1 || v === '1' || v === true;
  const isIncomplete = (v) => !isComplete(v);

  // Load full workflow steps (parents + children attached under each parent)
  let WFStepData = await getWoFlowStepAndType(sono, workflowId);
  let parentChanged = false;

  // ----------------------------
  // DETECT DIRECT PARENT
  // ----------------------------
  const isDirectParent = (specificStep.step_type || specificStep.type) === "Create Series";

  // ----------------------------
  // 0. HARD RULE: if a CHILD becomes incomplete (0) → parent=0 & workflow=0 immediately
  // ----------------------------
  const clickedSeries = specificStep.series_number;

  if (!isDirectParent && clickedSeries && Number(clickedSeries) !== 0 && isIncomplete(specificStep.step_complete)) {
    // find parent series in the in-memory data
    const parentSeries = WFStepData.find(
      step =>
        Number(step.series_number) === Number(clickedSeries) &&
        (step.step_type || '').trim() === 'Create Series'
    );

    // Mark parent series incomplete (0) if present
    if (parentSeries && parentSeries.step_complete !== 0) {
      parentSeries.step_complete = 0;
      await updateStep(parentSeries.workorder_step_id, { step_complete: 0 });
      // Preserving your existing convention: when incomplete, pass 1
      await updateStepComplete(parentSeries.workorder_step_id, 1);
    }

    // Always mark workflow incomplete (0)
    const existingWfComplete = useWorkflowDataStore.getState()
      .workflowsById[workflowId]?.workflow_complete;

    if (existingWfComplete !== 0) {
      await updateWorkflow(workflowId, { workflow_complete: 0 });
      await workflowCmpltStatus(workflowId, 0);
    }

    // Since we forced the incomplete cascade, we can return early.
    return;
  }

  // ----------------------------
  // 1. HANDLE PARENT SERIES (original logic)
  // ----------------------------
  if (!isDirectParent && clickedSeries && Number(clickedSeries) !== 0) {
    const parentSeries = WFStepData.find(
      step =>
        Number(step.series_number) === Number(clickedSeries) &&
        (step.step_type || '').trim() === 'Create Series'
    );

    // series rules check (your existing validation)
    if (parentSeries) {
      const seriesItem = useWorkflowDataStore.getState().stepsById[parentSeries.workorder_step_id];
      const seriesValid = await checkStepRules({ item: seriesItem, autoCheck: true });

      if (seriesValid) {
        const parentComplete = areAllStepsCompleted(parentSeries.children);
        if (!!parentSeries.step_complete !== parentComplete) {
          parentChanged = true;

          parentSeries.step_complete = parentComplete ? 1 : 0;

          await updateStep(parentSeries.workorder_step_id, {
            step_complete: parentComplete ? 1 : 0,
          });

          await updateStepComplete(
            parentSeries.workorder_step_id,
            parentComplete ? 0 : 1
          );
        }
      }
    }
  } else if (isDirectParent ? true : !!specificStep?.childrenIds) {
    parentChanged = true;
  }

  // ---------------------------------
  // 2. SMART WORKFLOW COMPLETION (original logic)
  // ---------------------------------
  if (!parentChanged) {
    // no changes detected -> skip recompute
    return;
  }

  const workflowCompleteStatus = areAllStepsCompleted(WFStepData);

  const existing = useWorkflowDataStore
    .getState()
    .workflowsById[workflowId]?.workflow_complete;

  if (existing === (workflowCompleteStatus ? 1 : 0)) {
    // unchanged
    return;
   }

  // update DB
  await updateWorkflow(workflowId, {
    workflow_complete: workflowCompleteStatus ? 1 : 0,
  });

  await workflowCmpltStatus(workflowId, workflowCompleteStatus ? 1 : 0);

};



export const completeworkflowLevel = async (WoWfId, type) => {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  updateWorkflow(WoWfId, { workflow_complete: type });

  if (isConnected) {
    workflowCompelteUpdate(WoWfId, type);
    await workflowCmpltStatus(WoWfId, type);
  } else {
    await workflowCmpltStatus(WoWfId, type);
  }
};