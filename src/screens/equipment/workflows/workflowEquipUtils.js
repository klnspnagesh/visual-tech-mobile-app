import { MathTruncHandler } from '../../../components/MathTruncHandler';
import {UpdateWorkorderstep} from '../../../services/WorkFlowService';
import {
  updateStepComplete,
  workflowCmpltStatus,
} from '../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {ContentTypes} from '../../../utils/constants';

const completeNonRequiredwoStep = async (item, stepFlag) => {
  try {
    try {
      await updateStepComplete(item?.workorder_step_id, stepFlag, '');
    } catch (error) {}
  } catch (error) {}
};

export const createWorkflowEquipFun = async (
  setworkflows,
  setWorkOrderList,
  work_order_workflow_id,
  item,
  sono,
  internetConnection,
) => {
  let forwardStatus = false;
  setworkflows &&
    setworkflows(prevWorkflows =>
      prevWorkflows.map(workflow => {
        if (
          MathTruncHandler(workflow.work_order_workflow_id).toString() ===
          MathTruncHandler(work_order_workflow_id).toString()
        ) {
          const updatedEquipments = [item];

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
              if (step.type === ContentTypes.CREATEEQUIPMENT) {
                const isNoteValid =
                  step.note_required === true
                    ? step.notes?.workorder_workflow_step_notes?.length > 0
                    : true;
                const isImageValid =
                  step.image_required === true
                    ? step.attachment_list?.length > 0
                    : true;
                const finalStepComplete = isNoteValid && isImageValid ? 1 : 0;
                completeNonRequiredwoStep(step, finalStepComplete !== 1);
                return {...step, step_complete: finalStepComplete};
              }
              return step;
            });
          };

          const updatedWorkflow = {
            ...workflow,
            Equipments: updatedEquipments,
            Workflows_steps: updateStepsWithChildren(workflow.Workflows_steps),
          };

          forwardStatus = areAllStepsCompleted(updatedWorkflow);
          return {...updatedWorkflow, workflow_complete: forwardStatus ? 1 : 0};
        }
        return workflow;
      }),
    );
  await workflowCmpltStatus(work_order_workflow_id, forwardStatus ? 1 : 0);

  if (setWorkOrderList) {
    setWorkOrderList(prevList => {
      const index = prevList.findIndex(
        obj => obj.equipment_id === item.equipment_id,
      );
      return index !== -1
        ? prevList.map((obj, i) => (i === index ? {...obj, ...item} : obj))
        : [...prevList, item];
    });
  }
};

export const deleteWorkflowEquipFun = async (
  equipId,
  woWfId,
  setworkflows,
  setWorkOrderList,
) => {
  const equipIdStr = equipId.toString();
  let forwardStatus = false;
  if(woWfId == 0){
    setworkflows(prev =>
      prev.map(workflow => ({
        ...workflow,
        Equipments:
          workflow.Equipments?.filter(
            equip => Number(equip.equipment_id) !== Number(equipId),
          ) || [], // ✅ Ensure Equipments updates correctly
      })),
    );
  } else{
  setworkflows &&
    setworkflows(prevWorkflows =>
      prevWorkflows.map(workflow => {
           const isTargetWorkflow =
          workflow.work_order_workflow_id.toString() === woWfId.toString();
        if (isTargetWorkflow) {
          const equipments = workflow?.Equipments || [];
          const filteredEquipments = equipments.filter(
            equip => equip?.equipment_id?.toString() !== equipIdStr,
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

  if (setWorkOrderList) {
    setWorkOrderList(prevList =>
      prevList.filter(equip => equip.equipment_id.toString() !== equipIdStr),
    );
  }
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
