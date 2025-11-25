import { getWoFlowStepAndType } from "../../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes";
import { updateStepComplete, workflowCmpltStatus } from "../../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository";
import useWorkflowStore from "../../../WorkflowStore/stores/workflowStore";
import { areAllStepsCompleted } from "../workflowStepUtils";

const updateWorkflow = useWorkflowStore.getState().updateWorkflow;
const updateStep = useWorkflowStore.getState().updateStep;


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
  // 1. HANDLE PARENT SERIES
  // ----------------------------
  const clickedSeries = specificStep.series_number;
  if (clickedSeries && clickedSeries !== 0) {
    const parentSeries = WFStepData.find(
      step =>
        step.series_number === clickedSeries &&
        step.step_type === "Create Series"
    );
    if (parentSeries) {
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

  // ---------------------------------
  // 2. SMART WORKFLOW COMPLETION
  // ---------------------------------

  if (!parentChanged) {
    console.log("Skipping workflow completion calculation. >>>>>>>");
    return;
  }

  const workflowCompleteStatus = areAllStepsCompleted(WFStepData);

  const existing = useWorkflowStore
    .getState()
    .workflowsById[workflowId]?.workflow_complete;

  if (existing === (workflowCompleteStatus ? 1 : 0)) {
    console.log("Workflow completion unchanged. Skipping DB update. >>>>>");
    return;
  }

  // update DB
  await updateWorkflow(workflowId, {
    workflow_complete: workflowCompleteStatus,
  });

  await workflowCmpltStatus(workflowId, workflowCompleteStatus);

  console.log("Workflow completion updated:", workflowCompleteStatus);
};
