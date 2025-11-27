import { use } from 'react';
import {MathTruncHandler} from '../../../components/MathTruncHandler';
import {UpdateWorkorderstep} from '../../../services/WorkFlowService';
import {
  updateStepComplete,
  workflowCmpltStatus,
} from '../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {ContentTypes} from '../../../utils/constants';
import useWorkflowStore from '../../workflow/WorkflowStore/stores/workflowStore';
import { processWorkflowCompletion } from '../../workflow/components/utils/CompletionUtils/wfCompleteEvaluation';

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
  workorder_step_id
) => {
  try{
  const { updateWorkflowByIdArray, completeStep, stepsById } = useWorkflowStore.getState();
  updateWorkflowByIdArray(
    woWfId,
    "Equipments",
    list => [...list, item]
  );
  completeStep(workorder_step_id);
  await updateStepComplete(workorder_step_id, false);
  const specificStep = stepsById[workorder_step_id];
  await processWorkflowCompletion(specificStep, woWfId);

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
  const updateWorkflowByIdArray = useWorkflowStore.getState().updateWorkflowByIdArray;
  updateWorkflowByIdArray(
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
