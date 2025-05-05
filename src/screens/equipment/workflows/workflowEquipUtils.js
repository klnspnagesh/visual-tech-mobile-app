import {UpdateWorkorderstep} from '../../../services/WorkFlowService';
import {updateStepComplete} from '../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {ContentTypes} from '../../../utils/constants';

const completeNonRequiredwoStep = async (
  item,
  stepFlag,
  sono,
  internetConnection,
) => {
  try {
    if (internetConnection) {
      await UpdateWorkorderstep({
        workorder_step_id: item?.workorder_step_id,
        workorder_id: sono,
        workorder_workflow_id: item?.work_order_workflow_id,
        content_note: item?.content_note,
        choice_result: item?.choice_result,
      });
    }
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
  console.log(work_order_workflow_id, sono, 'nternetConnection,>>>>');
  setworkflows &&
    setworkflows(prevWorkflows =>
      prevWorkflows.map(workflow => {
        if (
          Math.trunc(workflow.work_order_workflow_id).toString() ===
          Math.trunc(work_order_workflow_id).toString()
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
                  step.note_required === 1
                    ? step.notes?.workorder_workflow_step_notes?.length > 0
                    : true;
                const isImageValid =
                  step.image_required === 1
                    ? step.attachment_list?.length > 0
                    : true;
                const finalStepComplete = isNoteValid && isImageValid ? 1 : 0;
                completeNonRequiredwoStep(
                  step,
                  finalStepComplete !== 1,
                  sono,
                  internetConnection,
                );
                return {...step, step_complete: finalStepComplete};
              }
              return step;
            });
          };

          return {
            ...workflow,
            Equipments: updatedEquipments,
            Workflows_steps: updateStepsWithChildren(workflow.Workflows_steps),
          };
        }
        return workflow;
      }),
    );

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

export const deleteWorkflowEquipFun = (
  equipId,
  setworkflows,
  setWorkOrderList,
  sono,
  internetConnection,
  areAllCompeted,
) => {
  const equipIdStr = Math.trunc(equipId).toString();
  console.log(equipIdStr, sono, 'equipIdStr>>>>');
  setworkflows &&
    setworkflows(prevWorkflows =>
      prevWorkflows.map((workflow, index) => {
        const equipments = workflow?.Equipments || [];
        const filteredEquipments = equipments.filter(
          equip => Math.trunc(equip?.equipment_id)?.toString() !== equipIdStr,
        );
        const equipmentDeleted =
          equipments.length > 0 && filteredEquipments.length === 0;
        const updatedSteps = (workflow?.Workflows_steps || []).map(step => {
          if (equipmentDeleted) {
            if (step?.type === ContentTypes.CREATEEQUIPMENT) {
              completeNonRequiredwoStep(step, true, sono, internetConnection);
              return {...step, step_complete: 0};
            }
            if (
              step?.children?.some(
                child => child?.type === ContentTypes.CREATEEQUIPMENT,
              )
            ) {
              const updatedChildren = step.children.map(child => {
                completeNonRequiredwoStep(
                  child,
                  true,
                  sono,
                  internetConnection,
                );
                return {...child, step_complete: 0};
              });
              completeNonRequiredwoStep(step, true, sono, internetConnection);
              return {...step, step_complete: 0, children: updatedChildren};
            }
          }
          return step;
        });
        const updatedWorkflow = {
          ...workflow,
          Equipments: filteredEquipments,
          Workflows_steps: updatedSteps,
        };
        if (typeof areAllCompeted === 'function') {
          areAllCompeted(updatedWorkflow, index);
        }
        return updatedWorkflow;
      }),
    );

  if (setWorkOrderList) {
    setWorkOrderList(prevList =>
      prevList.filter(
        equip => Math.trunc(equip.equipment_id).toString() !== equipIdStr,
      ),
    );
  }
};
