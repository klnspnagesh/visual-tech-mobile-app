import { MathTruncHandler } from "../../../../components/MathTruncHandler";
import { EquipmentWorkFlows_Values } from "../../../../utils/constants";
import useWorkflowDataStore from "../../WorkflowStore/stores/WorkflowDataStore";

export const areAllStepsCompleted = (workflow) => {
  return workflow?.every(step => step?.step_complete === 1) || false;
};

export const areAllRequiredStepsCompleted = (workflow) => {
  return workflow?.every(step => {
    if (step.is_required) {
      return step.step_complete === 1;
    }
    return true; // Non-required steps are considered complete
  }) || false;
}
  

export const itemValidation = (item, valid_email, valid_phoneNumber, validMaxMin) => {
      const errors = [];
      let Equipments = [];
      if(item.type === EquipmentWorkFlows_Values.Create_Equipment){
          const workflowId = MathTruncHandler(item.work_order_workflow_id);
          const parentWorkflowId = MathTruncHandler(item.parent_work_order_workflow_id);
          const effectiveWoWfId = workflowId == 0 ? parentWorkflowId : workflowId;
        const workflowsById = useWorkflowDataStore.getState().workflowsById;
        Equipments = workflowsById[effectiveWoWfId]?.Equipments || [];
      }
      // ✅ Update requirements based on choice
      const choiceId = item?.choice_result;
      const matchedChoice = item?.step_choice?.find(choice => choice.choice_id === choiceId);

      if (matchedChoice && 
          (item?.type === EquipmentWorkFlows_Values.YesNo_Selection || 
          item?.type === EquipmentWorkFlows_Values.Create_Drop_Down)) {
        item.image_required = matchedChoice.image_required ?? item.image_required;
        item.note_required = matchedChoice.note_required ?? item.note_required;
      }

      // ✅ Validation rules
      const rules = [
        {
          condition: item.note_required && item.notes.workorder_workflow_step_notes.length === 0,
          message: EquipmentWorkFlows_Values.Note_Required
        },
        {
          condition: item.image_required && item.attachment_list.length === 0 && item.type !== EquipmentWorkFlows_Values.Attach_Content,
          message: EquipmentWorkFlows_Values.Attachment_Required
        },
        {
          condition: item.type === EquipmentWorkFlows_Values.Add_Input_Field && 
                    (!item.content_note || valid_email === false || valid_phoneNumber === false || validMaxMin === false),
          message: EquipmentWorkFlows_Values.Value_Required
        },
        {
          condition: item.type === EquipmentWorkFlows_Values.Attach_Content && 
                    item.attachment_list.length === 0,
          message: EquipmentWorkFlows_Values.Attachment_Required
        },
        {
          condition: item.type === EquipmentWorkFlows_Values.Create_Equipment && 
                    Equipments.length === 0,
          message: EquipmentWorkFlows_Values.Equipment_Required
        },
        {
          condition: item.type === EquipmentWorkFlows_Values.Create_Contact &&
                    !(item.contacts?.length > 0),
          message: EquipmentWorkFlows_Values.Contact_Required
        },
        {
          condition: item.type === EquipmentWorkFlows_Values.Create_Drop_Down && 
                    (!item.choice_result),
          message: EquipmentWorkFlows_Values.Choice_Required
        },
        {
          condition: item.type === EquipmentWorkFlows_Values.YesNo_Selection && 
                    !item.choice_result,
          message: EquipmentWorkFlows_Values.Choice_Required
        },
        {
          condition: item.type === EquipmentWorkFlows_Values.Complete_Form && 
                    (!item.attachment_list || item.attachment_list.length === 0),
          message: EquipmentWorkFlows_Values.ViewForm_Required
        },
        {
          condition: item.type === EquipmentWorkFlows_Values.Signature && 
                    !item.attachment_list.some(att => att.file_type === 'Signature'),
          message: EquipmentWorkFlows_Values.Signature_Required
        }
      ];

      // ✅ Collect errors
      for (const rule of rules) {
        if (rule.condition) errors.push(rule.message);
      }

      return errors;
    };