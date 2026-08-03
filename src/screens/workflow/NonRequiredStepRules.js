// import {ContentTypes} from '../../utils/constants';

// export const NonRequiredStepRules = (
//   item,
//   flag,
//   replaceWorkflowStep,
//   it,
//   forciblyCompletesFalse,
//   wWfId,
// ) => {
//   if (
//     item.step_required &&
//     (item.note_required
//       ? item.notes.workorder_workflow_step_notes.length > 0
//       : true) &&
//     (item.image_required ? item.attachment_list.length > 0 : true) &&
//     ((item.type === ContentTypes.NUMERIC && item.content_note !== '') ||
//       (item.type === ContentTypes.CREATEEQUIPMENT &&
//         item.content_note !== '') ||
//       item.type === ContentTypes.CONTENT_TYPE ||
//       (item.type === ContentTypes.COMPLETEFORM &&
//         item?.attachment_list?.length > 0 &&
//         item?.notes?.workorder_workflow_step_notes.length > 0) ||
//       (item.type === ContentTypes.TABLE &&
//         item?.attachment_list?.length > 0 &&
//         item?.notes?.workorder_workflow_step_notes.length > 0) ||
//       (item.type === ContentTypes.MULTIPLECHOICE && item.choice_result) ||
//       (item.type === ContentTypes.YESNO && item.choice_result))
//   ) {
//     if (flag) {
//       replaceWorkflowStep(it, item);
//     }
//     return true;
//   } else if (
//     !item.step_required &&
//     (item?.note_required
//       ? item?.notes.workorder_workflow_step_notes?.length > 0
//       : true) &&
//     (item.image_required ? item.attachment_list.length > 0 : true) &&
//     ((item.type === ContentTypes.NUMERIC && item.content_note !== '') ||
//       (item.type === ContentTypes.CREATEEQUIPMENT &&
//         item.content_note !== '') ||
//       (item.type === ContentTypes.CONTENT_TYPE && item.content_note === '') ||
//       (item.type === ContentTypes.COMPLETEFORM &&
//         item?.attachment_list?.length > 0 &&
//         item?.notes?.workorder_workflow_step_notes.length > 0) ||
//       (item.type === ContentTypes.TABLE &&
//         item?.attachment_list?.length > 0 &&
//         item?.notes?.workorder_workflow_step_notes.length > 0) ||
//       (item.type === ContentTypes.MULTIPLECHOICE && item.choice_result) ||
//       (item.type === ContentTypes.YESNO && item.choice_result))
//   ) {
//     return true;
//   }
//   return false;
// };




import { ContentTypes } from '../../utils/constants';

// export const NonRequiredStepRules = (
//   item,
//   flag,
//   replaceWorkflowStep,
//   it
// ) => {

//   // Independent validation for notes and images
//   const isNoteValid =
//     item.note_required === true
//       ? item.notes?.workorder_workflow_step_notes?.length > 0
//       : true;
//   const isImageValid =
//     item.image_required === true ? item.attachment_list?.length > 0 : true;

//   // Content validity check based on item type
//   const isContentValid =
//     (item.type === ContentTypes.NUMERIC && item.content_note !== "") ||
//     (item.type === ContentTypes.CREATEEQUIPMENT && item.content_note !== "") ||
//     (item.type === ContentTypes.CONTENT_TYPE && item.content_note === "") ||
//     (item.type === ContentTypes.COMPLETEFORM && isImageValid && isNoteValid) ||
//     (item.type === ContentTypes.TABLE && isImageValid && isNoteValid) ||
//     (item.type === ContentTypes.MULTIPLECHOICE && item.choice_result) ||
//     (item.type === ContentTypes.YESNO && item.choice_result);

//   // If step_required is false, check if either note_required or image_required is true
//   if (
//     !item.step_required &&
//     !(item.note_required === true || item.image_required === true) &&
//     item.step_complete !== 1 &&
//     isContentValid
//   ) {
//     return true;
//   }

//   // Handle case where step is required and conditions are met
//   if (item.step_required) {
//     if (isNoteValid && isImageValid && isContentValid) {
//       if (flag) {
//         replaceWorkflowStep(it, item); // Step is valid, so replace
//       }
//       return true; // Step is valid
//     }
//   } 
//   // Handle case where step is not required but already marked as complete
//   else if (!item.step_required && item.step_complete === 1) {
//     return true;
//   }

//   // Handle case where step is not required but notes or images are required and conditions are valid
//   // if (!item.step_required && (isNoteValid || isImageValid)) {
//   //   return true;
//   // }

//   // Fallback condition
//   return false;
// };
export const NonRequiredStepRules = (
  item,
  flag,
  replaceWorkflowStep,
  it
) => {
  const choiceId = item?.choice_result;
  const matchedChoice = item?.step_choice.find(
    choice => choice.choice_id === choiceId,
  );
  // Normalize boolean-like fields
  const isChoiceType =
    item.type === ContentTypes.YESNO || item.type === ContentTypes.MULTIPLECHOICE;

  const toBoolean = value => value === true || value === 1;

  const stepRequired = toBoolean(item.step_required);

  const noteRequired = toBoolean(
    isChoiceType
      ? item.note_required || (matchedChoice?.note_required ?? item.note_required)
      : item.note_required,
  );

  const imageRequired = toBoolean(
    isChoiceType
      ? item.image_required || (matchedChoice?.image_required ?? item.image_required)
      : item.image_required,
  );
 
  // Independent validation for notes and images
  const isNoteValid = noteRequired
    ? item.notes?.workorder_workflow_step_notes?.length > 0
    : true;
 
  const isImageValid = imageRequired
    ? item.attachment_list?.length > 0
    : true;
 
  // Content validity check based on item type
  const isContentValid =
    (item.type === ContentTypes.NUMERIC && item.content_note !== "") ||
    (item.type === ContentTypes.CREATEEQUIPMENT &&
      it?.Equipments?.length > 0) ||
    (item.type === ContentTypes.CONTENT_TYPE &&  item.attachment_list?.length > 0) ||
    (item.type === ContentTypes.COMPLETEFORM && isImageValid && isNoteValid) ||
    (item.type === ContentTypes.TABLE && isImageValid && isNoteValid) ||
    (item.type === ContentTypes.MULTIPLECHOICE && item.choice_result) ||
    (item.type === ContentTypes.YESNO && item.choice_result);
  // Case 1: Step not required, no note/image required, not complete, but content is valid
  if (!stepRequired && !noteRequired && !imageRequired && item.step_complete !== 1 && isContentValid) {
    return true;
  }
 
  // Case 2: Step is required and all validations pass
  if (stepRequired) {
    if (isNoteValid && isImageValid && isContentValid) {
      if (flag) {
        replaceWorkflowStep(it, item); // Step is valid, so replace
      }
      return true;
    }
  }
 
  // Case 3: Step not required but already marked as complete
  if (!stepRequired && item.step_complete === 1 && isContentValid && isNoteValid && isImageValid) {
    return true;
  }
 
  // Fallback
  return false;
};



export function checkNonReqStepValidity(item) {
  return (
    (item.type === ContentTypes.NUMERIC && item.content_note !== "") ||
    (item.type === ContentTypes.CREATEEQUIPMENT &&
      item?.step_complete === 1) ||
    (item.type === ContentTypes.CONTENT_TYPE &&
      item.attachment_list?.length > 0) ||
    (item.type === ContentTypes.COMPLETEFORM && isImageValid && isNoteValid) ||
    // (item.type === ContentTypes.CREATESERIES && isImageValid && isNoteValid) ||
    (item.type === ContentTypes.TABLE &&
      item.attachment_list?.length > 0 &&
      item.notes?.workorder_workflow_step_notes?.length > 0) ||
   (item.type === ContentTypes.MULTIPLECHOICE && item.choice_result != null && item.choice_result !== "") ||
(item.type === ContentTypes.YESNO && item.choice_result != null && item.choice_result !== "")
  );
}
