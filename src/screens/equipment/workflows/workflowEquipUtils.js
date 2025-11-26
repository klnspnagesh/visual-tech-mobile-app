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
  const { updateWorkflowArray, completeStep, stepsById } = useWorkflowStore.getState();
  updateWorkflowArray(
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
  setworkflows,
  setWorkOrderList,
) => {
  const equipIdStr = parseInt(equipId);
  let forwardStatus = false;
  setworkflows &&
    setworkflows(prevWorkflows =>
      prevWorkflows.map(workflow => {
        const isTargetWorkflow =
          parseInt(woWfId) === 0 ||
          parseInt(workflow.work_order_workflow_id) === parseInt(woWfId);
        if (isTargetWorkflow) {
          const equipments = workflow?.Equipments || [];
          const filteredEquipments = equipments.filter(
            equip => parseInt(equip?.equipment_id) !== equipIdStr,
          );

          const equipmentDeleted =
            equipments.length > 0 &&
            filteredEquipments.length < equipments.length;

          const updateStepsWithChildren = steps => {
            return steps.map(step => {
              if (step.children && step.children.length > 0) {
                const updatedChildren = updateStepsWithChildren(step.children);
                const allChildrenComplete = updatedChildren.every(
                  child => child.step_complete === 1,
                );
                return {
                  ...step,
                  step_complete: allChildrenComplete ? 1 : 0,
                  children: updatedChildren,
                };
              }

              if (
                equipmentDeleted &&
                step?.type === ContentTypes.CREATEEQUIPMENT
              ) {
                completeNonRequiredwoStep(step, true);
                return {...step, step_complete: 0};
              }

              return step;
            });
          };

          const updatedWorkflow = {
            ...workflow,
            Equipments: filteredEquipments,
            Workflows_steps: updateStepsWithChildren(workflow.Workflows_steps),
          };

          forwardStatus = areAllStepsCompleted(updatedWorkflow);
          workflowCmpltStatus(
            updatedWorkflow?.work_order_workflow_id,
            forwardStatus ? 1 : 0,
          );

          return {
            ...updatedWorkflow,
            workflow_complete: forwardStatus ? 1 : 0,
          };
        }

        return workflow;
      }),
    );

  if (typeof setWorkOrderList === 'function') {
    setWorkOrderList(prevList =>
      prevList.filter(equip => parseInt(equip.equipment_id) !== equipIdStr),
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
