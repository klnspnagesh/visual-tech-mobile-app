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

export const checkStepRules = ({
  item,
  flag,
  replaceWorkflowStep,
  it,
  autoCheck,
  isConnected,
}) => {
  console.log(item, flag, replaceWorkflowStep, it, autoCheck, 'neausdasg');
  // Helper function to recursively check children
  const areChildrenValid = children => {
    const childrenStepCheck = children.every(
      child => child.step_complete === 1,
    );

    // Update step completion based on children status
    updateStepComplete(item?.workorder_step_id, !childrenStepCheck);
    item.step_complete = childrenStepCheck ? 1 : 0;

    return childrenStepCheck; // Return the result of children validation
  };

  // Independent validation for notes and images
  const isNoteValid =
    item.note_required === 1
      ? item.notes?.workorder_workflow_step_notes?.length > 0
      : true;
  const isImageValid =
    item.image_required === 1 ? item.attachment_list?.length > 0 : true;

  // Content validity check based on item type (only relevant when step_required is true)
  const isContentValid =
    (item.type === ContentTypes.NUMERIC && item.content_note) ||
    (item.type === ContentTypes.CREATEEQUIPMENT && it?.Equipments.length > 0) ||
    (item.type === ContentTypes.CONTENT_TYPE &&
      item.attachment_list?.length > 0) ||
    (item.type === ContentTypes.COMPLETEFORM &&
      item.attachment_list?.length > 0 &&
      item.notes?.workorder_workflow_step_notes?.length > 0) ||
    (item.type === ContentTypes.CREATESERIES &&
      item.attachment_list?.length > 0 &&
      item.notes?.workorder_workflow_step_notes?.length > 0) ||
    (item.type === ContentTypes.TABLE &&
      item.attachment_list?.length > 0 &&
      item.notes?.workorder_workflow_step_notes?.length > 0) ||
    (item.type === ContentTypes.MULTIPLECHOICE && item.choice_result) ||
    (item.type === ContentTypes.YESNO && item.choice_result);

  //If step_required is false, and both note_required and image_required are false, directly return true
  if (
    !item.step_required &&
    !(item.note_required === 1 || item.image_required === 1) &&
    item.step_complete !== 1 &&
    isContentValid
  ) {
    return true;
  }

  // Handle case where step is required and conditions are met
  if (item.step_required) {
    if (isNoteValid && isImageValid && isContentValid) {
      if (flag) {
        if (
          item.type === ContentTypes.CREATESERIES &&
          item.children?.length > 0
        ) {
          // Recursively validate children
          return areChildrenValid(item.children);
        }
        replaceWorkflowStep(it, item); // Step is valid, so replace
      }
      return true; // Step is valid
    }
  } else if (!item.step_required && item.step_complete === 1) {
    // Handle case where step is not required and already marked as complete
    return true;
  }

  // Handle case where step is not required but other conditions need validation
  if (!item.step_required && isNoteValid && isImageValid) {
    if (item.type === ContentTypes.CREATESERIES && item.children?.length > 0) {
      return areChildrenValid(item.children);
    }
    if (autoCheck) {
      return true;
    }
    return false;
  }

  // Fallback condition
  return false;
};

export const checkChildrenStepRules = item => {
  const incompleteChildren = item?.children?.filter(
    child => child.step_complete !== 1,
  );
  return incompleteChildren;
};
