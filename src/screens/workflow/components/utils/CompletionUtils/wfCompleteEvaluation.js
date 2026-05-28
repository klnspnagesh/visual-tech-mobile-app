import useIsConnected from "../../../../../components/atoms/useIsConnected";
import { MathTruncStringHandler } from "../../../../../components/MathTruncHandler";
import { generateUuiduuidv4 } from "../../../../../services/Uuid";
import { workflowCompelteUpdate } from "../../../../../services/WorkFlowService";
import { getWoFlowStepAndType } from "../../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes";
import { updateStepComplete, workflowCmpltStatus } from "../../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository";
import { getFeatureFlags } from "../../../../login/pinStore";
import { checkStepRules } from "../../../CheckStepRules";
import useWorkflowDataStore from "../../../WorkflowStore/stores/WorkflowDataStore";
import { handleTimerClickEvent } from "../../../WorkFlowUtils/WorkFlowTimerUtils/WfTimerUtils";
import { areAllStepsCompleted } from "../workflowStepUtils";
import NetInfo from '@react-native-community/netinfo';

const updateWorkflow = useWorkflowDataStore.getState().updateWorkflow;
const updateStep = useWorkflowDataStore.getState().updateStep;


export const processWorkflowCompletion = async ({
  specificStep,
  sono,
  assignmentId
}) => {
  const workflowId = MathTruncStringHandler(specificStep.work_order_workflow_id);
  const stepId = MathTruncStringHandler(specificStep.workorder_step_id);
  const subscribedPackage = await getFeatureFlags();

  const isConnected = await NetInfo.fetch().then(state => state.isConnected);

  if (assignmentId && subscribedPackage?.hasVisualTechLabor && isConnected) {
      handleTimerClickEvent({workflowId, sono, assignmentId});
  }

  // helper: normalize complete flag
  const isComplete = (v) => v === 1 || v === '1' || v === true;
  const isIncomplete = (v) => !isComplete(v);

  // Load full workflow steps (parents + children attached under each parent)
  let WFStepData = await getWoFlowStepAndType(sono, workflowId);
  let parentChanged = false;

  // Current workflow completion from store
  const existingWfComplete =
    useWorkflowDataStore.getState().workflowsById[workflowId]?.workflow_complete ?? 0;

  // ----------------------------
  // DETECT DIRECT PARENT
  // ----------------------------
  const isDirectParent = (specificStep.step_type || specificStep.type) === "Create Series";
  const clickedSeries = specificStep.series_number;

  // ----------------------------
  // 0. HARD RULES:
  //    If ANY step becomes incomplete (0) → workflow=0 immediately.
  //    If it's a CHILD in a series → mark its parent series step incomplete too.
  // ----------------------------
if (isIncomplete(specificStep.step_complete)) {
  // For a child step in a series, mark parent series step incomplete.
  if (!isDirectParent && clickedSeries && Number(clickedSeries) !== 0) {
    const parentSeries = WFStepData.find(
      step =>
        Number(step.series_number) === Number(clickedSeries) &&
        (step.step_type || '').trim() === 'Create Series'
    );

    if (parentSeries && parentSeries.step_complete !== 0) {
      parentSeries.step_complete = 0;
      await updateStep(parentSeries.workorder_step_id, { step_complete: 0 });
      // Preserving your existing convention: when incomplete, pass 1
      await updateStepComplete(parentSeries.workorder_step_id, 1);
    }
    }

    // If workflow was marked complete (1), flip it to 0 immediately.
    if (existingWfComplete === 1) {
      await updateWorkflow(workflowId, { workflow_complete: 0 });
      await workflowCmpltStatus(workflowId, 0);
    }

    // Since we forced the incomplete cascade, return early.
    return;
  }

  // ----------------------------
  // 1. HANDLE PARENT SERIES (strict upgrade: set to 1 ONLY if all children are complete)
  // ----------------------------
  const tryUpgradeParentSeries = async (parentSeries) => {
    if (!parentSeries) return;

    const seriesItem = useWorkflowDataStore.getState().stepsById[parentSeries.workorder_step_id];
    const seriesValid = await checkStepRules({ item: seriesItem, autoCheck: true });
    if (!seriesValid) return;

    const allChildrenComplete = areAllStepsCompleted(parentSeries.children);

    // Upgrade parent to 1 only if currently 0 and ALL children complete.
    if (allChildrenComplete && parentSeries.step_complete !== 1) {
      parentChanged = true;

      parentSeries.step_complete = 1;
      await updateStep(parentSeries.workorder_step_id, { step_complete: 1 });
      // When complete, pass 0 per your convention
      await updateStepComplete(parentSeries.workorder_step_id, 0);
    }
    // IMPORTANT: Do NOT downgrade parent here; downgrades happen in the early block when a child becomes 0.
  };

  if (!isDirectParent && clickedSeries && Number(clickedSeries) !== 0) {
    const parentSeries = WFStepData.find(
      step =>
        Number(step.series_number) === Number(clickedSeries) &&
        (step.step_type || '').trim() === 'Create Series'
    );
    await tryUpgradeParentSeries(parentSeries);
  } else if (isDirectParent) {
    // specificStep itself is the parent; find it in WFStepData to access up-to-date children structure
    const parentSeries = WFStepData.find(
      step => String(step.workorder_step_id) === String(stepId) && (step.step_type || '').trim() === 'Create Series'
    ) || specificStep; // fallback to specificStep if not found
    await tryUpgradeParentSeries(parentSeries);
    parentChanged = true; // maintain your original signal for recompute
  } else if (!!specificStep?.childrenIds) {
    parentChanged = true;
  }

  // ---------------------------------
  // 2. SMART WORKFLOW COMPLETION (strict upgrade: set to 1 ONLY if ALL steps are complete)
  // ---------------------------------
  if (!parentChanged) {
    // no changes detected -> skip recompute
    return;
  }

  const allStepsComplete = areAllStepsCompleted(WFStepData);

  // If all steps are complete and workflow is currently 0, upgrade to 1.
  if (allStepsComplete && existingWfComplete === 0) {
  await updateWorkflow(workflowId, { workflow_complete: 1 });
  await workflowCmpltStatus(workflowId, 1);
}
};



export const completeworkflowLevel = async (WoWfId, type) => {
  updateWorkflow(WoWfId, { workflow_complete: type });
  const uuidNo = await generateUuiduuidv4();
  workflowCompelteUpdate(WoWfId, type, uuidNo);
  await workflowCmpltStatus(WoWfId, type);
};