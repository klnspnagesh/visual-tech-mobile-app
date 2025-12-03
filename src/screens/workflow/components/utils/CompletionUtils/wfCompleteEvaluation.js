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

  // Load full workflow steps
  let WFStepData = await getWoFlowStepAndType(sono, workflowId);

  let parentChanged = false;

  // ----------------------------
  // DETECT DIRECT PARENT
  // ----------------------------
  const isDirectParent = specificStep.type === "Create Series";

  // ----------------------------
// 1. HANDLE PARENT SERIES
  // ----------------------------
  const clickedSeries = specificStep.series_number;

  if (!isDirectParent && clickedSeries && clickedSeries !== 0) {
    const parentSeries = WFStepData.find(
      step =>
        step.series_number === clickedSeries &&
        step.step_type === "Create Series"
    );
    const seriesValid = checkStepRules({ item: useWorkflowDataStore.getState().stepsById[parentSeries.workorder_step_id], autoCheck: true});
    if (parentSeries && seriesValid) {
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
  } else if(isDirectParent ? true : !!specificStep?.childrenIds) {
     parentChanged = true;
  }

  // ---------------------------------
  // 2. SMART WORKFLOW COMPLETION
  // ---------------------------------
  if (!parentChanged) {
    console.log("Skipping workflow completion calculation. >>>>>>>");
    return;
  }

  const workflowCompleteStatus = areAllStepsCompleted(WFStepData);

  const existing = useWorkflowDataStore
    .getState()
    .workflowsById[workflowId]?.workflow_complete;

  if (existing === (workflowCompleteStatus ? 1 : 0)) {
    console.log("Workflow completion unchanged. Skipping DB update. >>>>>");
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