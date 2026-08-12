import { ContentTypes } from '../../../utils/constants';
import {
  updateStepComplete,
} from '../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { gateStepAction, processWorkflowCompletion } from '../../workflow/components/utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../workflow/WorkflowStore/stores/WorkflowDataStore';
import { getWorkflowStepsForEquipment } from '../../workflow/components/utils/WFDbUtils/woFlowDbUtils';
import { handleTimerClickEvent } from '../../workflow/WorkFlowUtils/WorkFlowTimerUtils/WfTimerUtils';
import { useWorkOrderListStore } from '../../workorder/Store/WorkOrderListStore';
import { getFeatureFlags } from '../../login/pinStore';
import { MathTruncHandler, MathTruncStringHandler } from '../../../components/MathTruncHandler';
import { itemValidation } from '../../workflow/components/utils/workflowStepUtils';

const updateWorkflowArray = useWorkflowDataStore.getState().updateWorkflowArray;
const updateStep = useWorkflowDataStore.getState().updateStep;



export const createWorkflowEquipFun = async (
  woWfId,
  item,
  sono,
  assignmentId,
  woStepId = null   // specific step ID to complete; skips the DB query when provided
) => {
  try {
    const stepsById = useWorkflowDataStore.getState().stepsById;
    const upsertEquipmentById = useWorkOrderListStore.getState().upsertEquipmentById;

    // Use the caller-supplied step ID directly when available — the DB query
    // (getWorkflowStepsForEquipment) filters by work_order_workflow_id which is 0
    // for automation-nested (wostepsid) steps, so it either returns nothing or
    // returns a different equipment step from the parent WF.
    let workorder_step_id = woStepId ? MathTruncHandler(woStepId) : null;

    if (!workorder_step_id) {
      const workflowSteps = await getWorkflowStepsForEquipment(item?.equipment_id, woWfId, sono);
      workorder_step_id = workflowSteps.length
        ? MathTruncHandler(workflowSteps[0].work_order_workflow_step_id)
        : null;
    }

    updateWorkflowArray(woWfId, 'Equipments', () => [item]);
    upsertEquipmentById(item, sono);

    if (!workorder_step_id) {
      const subscribedPackage = await getFeatureFlags();
      if (assignmentId && subscribedPackage?.hasVisualTechLabor) {
        await gateStepAction({
          sono,
          assignmentId,
          workflowId: woWfId,
          autoStartTimer: false,
          onProceed: () =>
            handleTimerClickEvent({ workflowId: woWfId, sono, assignmentId }),
        });
      }
      return;
    }


    const currentStep = stepsById[workorder_step_id];
    const validationErrors = itemValidation({ ...currentStep }, true, true);
    const stepComplete = validationErrors.length === 0 ? 1 : 0;

    let specificStep = { ...currentStep, step_complete: stepComplete };
    updateStep(workorder_step_id, specificStep);
    await updateStepComplete(workorder_step_id, !stepComplete);
    await processWorkflowCompletion({ specificStep, sono, assignmentId });
  } catch (error) {
    console.error(error, 'createWorkflowEquipFun error>>>>>>>');
  }
};

export const deleteWorkflowEquipFun = async (
  equipId,
  woWfId,
  sono,
  assignmentId
) => {
  if (equipId == null || equipId == 0 || woWfId == null) {
    console.warn('deleteWorkflowEquipFun called with missing equipId or woWfId');
    return;
  }
  const stepsById = useWorkflowDataStore.getState().stepsById;
  const equip_Id = MathTruncStringHandler(equipId);
  const workflowSteps = await getWorkflowStepsForEquipment(equipId, woWfId, sono);
  for (const step of workflowSteps) {
    // Normalize the step ID — iOS SQLite can return float strings like "835805.0"
    // while stepsById keys are clean integers from MathTruncHandler in buildWOStepObject.
    const workorder_step_id = MathTruncHandler(step?.work_order_workflow_step_id);
    let specificStep = { ...stepsById[workorder_step_id], step_complete: 0 };
    updateStep(workorder_step_id, specificStep);
    await updateStepComplete(workorder_step_id, true);
    await processWorkflowCompletion({ specificStep, sono, assignmentId });
  }
  updateWorkflowArray(
    woWfId,
    'Equipments',
    list => list.filter(eq => MathTruncStringHandler(eq.equipment_id) !== equip_Id)
  );
};

export const uncheckCreateEquipmentStep = async (woWfId, sono, assignmentId, workflowSteps = []) => {
  const { stepsById } = useWorkflowDataStore.getState();
  const wfIdNum = Number(MathTruncStringHandler(woWfId));
  let foundStep = null;
  if (Array.isArray(workflowSteps) && workflowSteps.length > 0) {
    const stepId = MathTruncHandler(workflowSteps[0]?.work_order_workflow_step_id);
    foundStep = stepsById[stepId] || null;
  }
  if (!foundStep) {
    foundStep = Object.values(stepsById).find(step => {
      const isInWf =
        Number(step.work_order_workflow_id) === wfIdNum ||
        Number(step.parent_work_order_workflow_id) === wfIdNum;
      const isCreateEquip = String(step.type || step.step_type || '') === ContentTypes.CREATEEQUIPMENT;
      return isInWf && isCreateEquip && step.step_complete === 1;
    }) || null;
  }
  if (!foundStep || foundStep.step_complete !== 1) { return; }
  const unchecked = { ...foundStep, step_complete: 0 };
  updateStep(foundStep.workorder_step_id, unchecked);
  await updateStepComplete(foundStep.workorder_step_id, true);
  await processWorkflowCompletion({ specificStep: unchecked, sono, assignmentId });
};

export const deleteWfEquipFun = async (
  equipId,
  woWfId,
  sono,
) => {
  if (equipId == null || equipId == 0 || woWfId == null) {
    console.warn('deleteWfEquipFun called with missing equipId or woWfId');
    return;
  }
  const equip_Id = MathTruncStringHandler(equipId);
  updateWorkflowArray(
    woWfId,
    'Equipments',
    list => list.filter(eq => MathTruncStringHandler(eq.equipment_id) !== equip_Id)
  );
};
