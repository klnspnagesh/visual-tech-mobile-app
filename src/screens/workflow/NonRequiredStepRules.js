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

export const NonRequiredStepRules = (
  item,
  flag,
  replaceWorkflowStep,
  it
) => {
  // Check if the note is required or exists
  const hasNotes = !item.note_required || (item.notes?.workorder_workflow_step_notes?.length > 0);
  
  // Check if the image is required or exists
  const hasImages = !item.image_required || (item.attachment_list?.length > 0);
  
  // Check if content is valid based on item type and other conditions
  const isContentValid =
    (item.type === ContentTypes.NUMERIC && item.content_note !== "") ||
    (item.type === ContentTypes.CREATEEQUIPMENT && item.content_note !== "") ||
    (item.type === ContentTypes.CONTENT_TYPE && item.content_note === "") ||
    (item.type === ContentTypes.COMPLETEFORM && hasImages && hasNotes) ||
    (item.type === ContentTypes.TABLE && hasImages && hasNotes) ||
    (item.type === ContentTypes.MULTIPLECHOICE && item.choice_result) ||
    (item.type === ContentTypes.YESNO && item.choice_result);

  // Independently check for step_required and non-step_required cases
  if (isContentValid) {
    // Handling when step is required
    if (item.step_required) {
      if (hasNotes && hasImages) {
        if (flag) {
          replaceWorkflowStep(it, item);
        }
        return true;
      }
    }
    // Handling when step is not required
    else if (!item.step_required) {
      if (hasNotes && hasImages) {
        if (flag) {
          replaceWorkflowStep(it, item);
        }
        return true;
      }
    }
  }

  return false;
};
