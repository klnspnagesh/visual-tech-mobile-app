// import { updateStepComplete } from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
// import { ContentTypes } from '../../utils/constants';

// export const checkStepRules = ({
//   item,
//   flag,
//   replaceWorkflowStep,
//   it,
//   autoCheck,
// }) => {

//   // Helper function to recursively check children
//   const areChildrenValid = children => {
//     const childrenStepCheck = children.every(child => child.step_complete === 1);

//     // Update step completion based on children status
//     updateStepComplete(item?.workorder_step_id, !childrenStepCheck);
//     item.step_complete = childrenStepCheck ? 1 : 0;

//     return childrenStepCheck; // Return the result of children validation
//   };

//   // Independent validation for notes and images
//   const isNoteValid = item.note_required === 1 ? item.notes?.workorder_workflow_step_notes?.length > 0 : true;
//   const isImageValid = item.image_required === 1 ? item.attachment_list?.length > 0 : true;

//   // Content validity check based on item type (only relevant when step_required is true)
//   const isContentValid =
//     (item.type === ContentTypes.NUMERIC && item.content_note) ||
//     (item.type === ContentTypes.CREATEEQUIPMENT && item.content_note) ||
//     (item.type === ContentTypes.CONTENT_TYPE && item.attachment_list?.length > 0) ||
//     (item.type === ContentTypes.COMPLETEFORM && item.attachment_list?.length > 0 && item.notes?.workorder_workflow_step_notes?.length > 0) ||
//     (item.type === ContentTypes.CREATESERIES && item.attachment_list?.length > 0 && item.notes?.workorder_workflow_step_notes?.length > 0) ||
//     (item.type === ContentTypes.TABLE && item.attachment_list?.length > 0 && item.notes?.workorder_workflow_step_notes?.length > 0) ||
//     (item.type === ContentTypes.MULTIPLECHOICE && item.choice_result) ||
//     (item.type === ContentTypes.YESNO && item.choice_result);

//   // Handle case where step is required and conditions are met
//   if (item.step_required) {
//     if (isNoteValid && isImageValid && isContentValid) {
//       if (flag) {
//         if (item.type === ContentTypes.CREATESERIES && item.children?.length > 0) {
//           // Recursively validate children
//           return areChildrenValid(item.children);
//         }
//         replaceWorkflowStep(it, item); // Step is valid, so replace
//       }
//       return true; // Step is valid
//     }
//   } else if (!item.step_required && item.step_complete === 1) {
//     // Handle case where step is not required and already marked as complete
//     return true;
//   }

//   // Handle case where step is not required but other conditions need validation
//   if (
//     !item.step_required &&
//     isNoteValid &&
//     isImageValid
//   ) {
//     if (item.type === ContentTypes.CREATESERIES && item.children?.length > 0) {
//       return areChildrenValid(item.children);
//     }
//     if (autoCheck) {
//       return true;
//     }
//     return false;
//   }

//   // Fallback condition
//   return false;
// };

// export const checkChildrenStepRules = (item) => {
//   const incompleteChildren = item?.children?.filter(child => child.step_complete !== 1);
//   return incompleteChildren;
// };
import {updateStepComplete} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {ContentTypes} from '../../utils/constants';
import { getChildrenStepCompletionList } from './components/utils/WFDbUtils/woFlowDbUtils';
import useWorkflowDataStore from './WorkflowStore/stores/WorkflowDataStore';

export const checkStepRules = ({
  item,
  autoCheck,
}) => {
  let Equipments = [];
  const realWfId = item.work_order_workflow_id == 0 ? item?.parent_work_order_workflow_id : item.work_order_workflow_id
  // ⚡ Lazy-load store ONLY if needed
  if (item.type === ContentTypes.CREATEEQUIPMENT) {
    const workflowsById = useWorkflowDataStore.getState().workflowsById;
    Equipments = workflowsById[realWfId]?.Equipments || [];
  }


  const choiceId = item?.choice_result;
  const matchedChoice = item?.step_choice?.find(choice => choice.choice_id === choiceId);

  // Normalize values to booleans
  const stepRequired = item.step_required === true || item.step_required === 1;
  const isChoiceStep = item?.type === ContentTypes.YESNO || item?.type === ContentTypes.MULTIPLECHOICE;
  const noteRequired = isChoiceStep
    ? item?.note_required || (matchedChoice?.note_required ?? item?.note_required)
    : item.note_required === true || item.note_required === 1;
  const imageRequired = isChoiceStep
    ? item?.image_required || (matchedChoice?.image_required ?? item?.image_required)
    : item.image_required === true || item.image_required === 1;

  // Helper function to recursively check children
  const areChildrenValid = async childrenIds => {

    const allChildValid = await getChildrenStepCompletionList(childrenIds);
    const childrenStepCheck = allChildValid.every(
      child => child.step_complete === 1,
    );
    return childrenStepCheck;
  };

  // Independent validation for notes and images
  const isNoteValid = noteRequired
    ? item.notes?.workorder_workflow_step_notes?.length > 0
    : true;

  const isFormValid = item.attachment_list?.some(att =>
    att?.attachment_name?.toLowerCase().endsWith('.pdf') ||
    att?.filename?.toLowerCase().endsWith('.pdf')
  );

  const isImageValid = imageRequired ? item.attachment_list?.length > 0 : true;
  // Content validity check based on item type
  const isContentValid =
    (item.type === ContentTypes.NUMERIC && item.content_note) ||
    (item.type === ContentTypes.CREATEEQUIPMENT &&
      Equipments?.length > 0) ||
    (item.type === ContentTypes.CONTENT_TYPE &&
      item.attachment_list?.length > 0) ||
    (item.type === ContentTypes.COMPLETEFORM && isFormValid ) ||
    (item.type === ContentTypes.CREATESERIES && isImageValid && isNoteValid) ||
    (item.type === ContentTypes.TABLE &&
      item.attachment_list?.length > 0 &&
      item.notes?.workorder_workflow_step_notes?.length > 0) ||
    (item.type === ContentTypes.MULTIPLECHOICE && item.choice_result) ||
    (item.type === ContentTypes.YESNO && item.choice_result) || (item.type === ContentTypes.SIGNATURE && item.attachment_list?.length > 0) ||
    (item.type === ContentTypes.CREATECONTACT && item.contacts?.length > 0);

  // Step not required, no note/image required, not completed, but content is valid
  if (
    (!stepRequired && isContentValid) &&
    !noteRequired &&
    !imageRequired &&
    item?.step_complete === 1
  ) {
    return true;
  }

  // Step is required and all validations pass
  if (stepRequired) {
    if (isNoteValid && isImageValid && isContentValid) {
        if (
          item.type === ContentTypes.CREATESERIES &&
          item.childrenIds.length > 0
        ) {
          return areChildrenValid(item.childrenIds);
        }
      return true;
    }
  }

  // Step not required but already marked as complete
  if ((!stepRequired && isContentValid) && item.step_complete === 1) {
    return true;
  }

  // Step not required, but notes or images are required and valid
  if (!stepRequired && isNoteValid && isImageValid  && isContentValid) {
    if (item?.type === ContentTypes.CREATESERIES && item?.childrenIds.length > 0) {
      return areChildrenValid(item.childrenIds);
    }
    if (autoCheck) {
      return true;
    }
    return false;
  }

  // Fallback
  return false;
};

export const checkChildrenStepRules = item => {
  const incompleteChildren = item?.children?.filter(
    child => child.step_complete !== 1,
  );
  return incompleteChildren;
};
