import { use } from 'react';
import {
  updateStepComplete,
} from '../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion } from '../../workflow/components/utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../workflow/WorkflowStore/stores/WorkflowDataStore';
import { getWorkflowStepsForEquipment } from '../../workflow/components/utils/WFDbUtils/woFlowDbUtils';
import { handleTimerClickEvent } from '../../workflow/WorkFlowUtils/WorkFlowTimerUtils/WfTimerUtils';
import { useWorkOrderListStore } from '../../workorder/Store/WorkOrderListStore';
import { getFeatureFlags } from '../../login/pinStore';
import { MathTruncStringHandler } from '../../../components/MathTruncHandler';

  const updateWorkflowArray = useWorkflowDataStore.getState().updateWorkflowArray;
  const updateStep = useWorkflowDataStore.getState().updateStep; 



export const createWorkflowEquipFun = async (
  woWfId,
  item,
  sono,
  assignmentId
) => {
  try{
  const stepsById = useWorkflowDataStore.getState().stepsById;
  const upsertEquipmentById = useWorkOrderListStore.getState().upsertEquipmentById;
  const workflowSteps = await getWorkflowStepsForEquipment(item?.equipment_id, woWfId, sono);
    if (!workflowSteps.length) {
      const subscribedPackage = await getFeatureFlags();

      if (assignmentId && subscribedPackage?.hasVisualTechLabor) {
        handleTimerClickEvent({ workflowId: woWfId, sono, assignmentId });
      }
      updateWorkflowArray(
      woWfId,
      "Equipments",
      () => [item]
    );
    upsertEquipmentById(item, sono);
      return;
    }
    const workorder_step_id = workflowSteps?.[0]?.work_order_workflow_step_id;  
    let specificStep = {...stepsById[workorder_step_id], step_complete: 1};
   
    updateStep(workorder_step_id, specificStep);
    await updateStepComplete(workorder_step_id, false);
    await processWorkflowCompletion({
      specificStep,
      sono,
      assignmentId,
    });
    updateWorkflowArray(
      woWfId,
      "Equipments",
      () => [item]
    );
    upsertEquipmentById(item, sono);
    // setWorkOrderList(prevList => {
    //   const index = prevList.findIndex(
    //     obj => Number(obj.equipment_id) === Number(item.equipment_id),
    //   );
    //   return index !== -1
    //     ? prevList.map((obj, i) => (i === index ? { ...obj, ...item } : obj))
    //     : [...prevList, item];
    // });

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
    const stepsById = useWorkflowDataStore.getState().stepsById;
  const equip_Id = MathTruncStringHandler(equipId);
  const workflowSteps = await getWorkflowStepsForEquipment(equipId, woWfId, sono);
  for (const step of workflowSteps) {
    const workorder_step_id = step?.work_order_workflow_step_id;
    let specificStep = {...stepsById[workorder_step_id], step_complete: 0};
    updateStep(workorder_step_id, specificStep);
    await updateStepComplete(workorder_step_id, true);
    await processWorkflowCompletion({
      specificStep,
      sono,
      assignmentId,
    });
  }
  updateWorkflowArray(
    woWfId,
    "Equipments",
    list => list.filter(eq => MathTruncStringHandler(eq.equipment_id) !== equip_Id)
  );


};

export const deleteWfEquipFun = async (
  equipId,
  woWfId,
  sono,
) => {
  const equip_Id = MathTruncStringHandler(equipId);
  updateWorkflowArray(
    woWfId,
    "Equipments",
    list => list.filter(eq => MathTruncStringHandler(eq.equipment_id) !== equip_Id)
  );

    // const deleteEquipmentById = useWorkOrderListStore.getState().deleteEquipmentById;
    // deleteEquipmentById(equip_Id, sono);


};
