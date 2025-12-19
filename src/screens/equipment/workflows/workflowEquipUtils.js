import { use } from 'react';
import {
  updateStepComplete,
} from '../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion } from '../../workflow/components/utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../workflow/WorkflowStore/stores/WorkflowDataStore';
import { getWorkflowStepsForEquipment } from '../../workflow/components/utils/WFDbUtils/woFlowDbUtils';

const completeNonRequiredwoStep = async (item, stepFlag) => {
  try {
    try {
      await updateStepComplete(item?.workorder_step_id, stepFlag);
    } catch (error) {}
  } catch (error) {}
};

export const createWorkflowEquipFun = async (
  setWorkOrderList,
  woWfId,
  item,
  sono
) => {
  try{
  const { updateWorkflowArray, updateStep, stepsById } = useWorkflowDataStore.getState();
  const workflowSteps = await getWorkflowStepsForEquipment(item?.equipment_id, woWfId, sono);
    if (!workflowSteps.length) {
      updateWorkflowArray(
        woWfId,
        "Equipments",
        list => [...list, item]
      );
      return;
    }
    const workorder_step_id = workflowSteps?.[0]?.work_order_workflow_step_id;
    updateWorkflowArray(
      woWfId,
      "Equipments",
      list => [...list, item]
    );
    let specificStep = {...stepsById[workorder_step_id], step_complete: 1};
   
    updateStep(workorder_step_id, specificStep);
    await updateStepComplete(workorder_step_id, false);
    await processWorkflowCompletion({
      specificStep,
      sono,
    });

  if (setWorkOrderList) {
    setWorkOrderList(prevList => {
      const index = prevList.findIndex(
        obj => Number(obj.equipment_id) === Number(item.equipment_id),
      );
      return index !== -1
        ? prevList.map((obj, i) => (i === index ? { ...obj, ...item } : obj))
        : [...prevList, item];
    });
  }
} catch (error) { 
}
};

export const deleteWorkflowEquipFun = async (
  equipId,
  woWfId,
  setWorkOrderList,
) => {
  const equip_Id = Number(equipId);
  const updateWorkflowArray = useWorkflowDataStore.getState().updateWorkflowArray;
  updateWorkflowArray(
    woWfId,
    "Equipments",
    list => list.filter(eq => Number(eq.equipment_id) !== equip_Id)
  );

  if (typeof setWorkOrderList === 'function') {
    setWorkOrderList(prevList =>
      prevList.filter(equip => Number(equip.equipment_id) !== equip_Id),
    );
  }

};

const areAllStepsCompleted = (workflow, index) => {
  const softCheckValue = workflow.Workflows_steps.every(step => {
    const isStepCompleted = step?.step_complete === 1;
    const areChildrenCompleted =
      step?.children?.every(child => child?.step_complete === 1) ?? true;
    return isStepCompleted && areChildrenCompleted;
  });
  return softCheckValue;
};
