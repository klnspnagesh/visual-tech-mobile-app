import {updateStepComplete} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {CONTENT_TYPE, ContentTypes} from '../../utils/constants';

// export const checkStepRules = (
//   item,
//   flag,
//   replaceWorkflowStep,
//   it,
//   forciblyCompletesFalse,
//   wWfId,
//   softRelaodCheck,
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
//       // item.type === ContentTypes.CREATESERIES || //ADDED NEWLY
//       (item.type === ContentTypes.COMPLETEFORM &&
//         item?.attachment_list?.length > 0 &&
//         item?.notes?.workorder_workflow_step_notes.length > 0) ||
//       (item.type === ContentTypes.CREATESERIES &&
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
//   } else if (!item?.step_required && item?.step_complete === 1) {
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
//       (item.type === ContentTypes.CREATESERIES &&
//         item?.attachment_list?.length > 0 &&
//         item?.notes?.workorder_workflow_step_notes.length > 0) ||
//       (item.type === ContentTypes.COMPLETEFORM &&
//         item?.attachment_list?.length > 0 &&
//         item?.notes?.workorder_workflow_step_notes.length > 0) ||
//       (item.type === ContentTypes.TABLE &&
//         item?.attachment_list?.length > 0 &&
//         item?.notes?.workorder_workflow_step_notes.length > 0) ||
//       (item.type === ContentTypes.MULTIPLECHOICE && item.choice_result) ||
//       (item.type === ContentTypes.YESNO && item.choice_result))
//   ) {
//     if (item?.children?.length > 0) {
//       console.log('entered');
//       return false;
//     } else {
//       return true;
//     }
//   }
//   return false;
// };

export const checkStepRules = (
  item,
  flag,
  replaceWorkflowStep,
  it,
  forciblyCompletesFalse,
  wWfId,
  softRelaodCheck,
) => {
  console.log(item, 'clicked');
  // Helper function to recursively check children
  const areChildrenValid = children => {
    console.log(children, 'children');
    const childrenStepCheck = children.every(
      // child => checkStepRules(child, false) && child.step_complete === 1,
      child => child.step_complete === 1,
    );
    childrenStepCheck === true
      ? updateStepComplete(item?.workorder_step_id, false)
      : updateStepComplete(item?.workorder_step_id, true);
    item.step_complete = childrenStepCheck === true ? 1 : 0;
    return childrenStepCheck; // Use recursion for child items
  };

  // Main condition checks
  if (
    item.step_required &&
    (item.note_required
      ? item.notes.workorder_workflow_step_notes.length > 0
      : true) &&
    (item.image_required ? item.attachment_list.length > 0 : true) &&
    ((item.type === ContentTypes.NUMERIC && item.content_note !== '') ||
      (item.type === ContentTypes.CREATEEQUIPMENT &&
        item.content_note !== '') ||
      item.type === ContentTypes.CONTENT_TYPE ||
      (item.type === ContentTypes.COMPLETEFORM &&
        item?.attachment_list?.length > 0 &&
        item?.notes?.workorder_workflow_step_notes.length > 0) ||
      (item.type === ContentTypes.CREATESERIES &&
        item?.attachment_list?.length > 0 &&
        item?.notes?.workorder_workflow_step_notes.length > 0) ||
      (item.type === ContentTypes.TABLE &&
        item?.attachment_list?.length > 0 &&
        item?.notes?.workorder_workflow_step_notes.length > 0) ||
      (item.type === ContentTypes.MULTIPLECHOICE && item.choice_result) ||
      (item.type === ContentTypes.YESNO && item.choice_result))
  ) {
    if (flag) {
      if (
        item?.type === ContentTypes.CREATESERIES &&
        item?.children?.length > 0
      ) {
        console.log('childrem', item?.children);
        // Recursively validate children
        return areChildrenValid(item.children);
      }
      replaceWorkflowStep(it, item);
    }
    return item.notes.workorder_workflow_step_notes.length > 0 &&
      item.attachment_list.length > 0
      ? true
      : false;
  } else if (!item?.step_required && item?.step_complete === 1) {
    return true;
  } else if (
    !item.step_required &&
    (item?.note_required
      ? item?.notes.workorder_workflow_step_notes?.length > 0
      : true) &&
    (item.image_required ? item.attachment_list.length > 0 : true) &&
    ((item.type === ContentTypes.NUMERIC && item.content_note !== '') ||
      (item.type === ContentTypes.CREATEEQUIPMENT &&
        item.content_note !== '') ||
      (item.type === ContentTypes.CONTENT_TYPE && item.content_note === '') ||
      (item.type === ContentTypes.CREATESERIES &&
        item?.attachment_list?.length > 0 &&
        item?.notes?.workorder_workflow_step_notes.length > 0) ||
      (item.type === ContentTypes.COMPLETEFORM &&
        item?.attachment_list?.length > 0 &&
        item?.notes?.workorder_workflow_step_notes.length > 0) ||
      (item.type === ContentTypes.TABLE &&
        item?.attachment_list?.length > 0 &&
        item?.notes?.workorder_workflow_step_notes.length > 0) ||
      (item.type === ContentTypes.MULTIPLECHOICE && item.choice_result) ||
      (item.type === ContentTypes.YESNO && item.choice_result))
  ) {
    console.log(item?.children?.length, 'liasdasnekj');
    if (
      item?.type === ContentTypes.CREATESERIES &&
      item?.children?.length > 0
    ) {
      console.log('childrem', item?.children);
      // Recursively validate children
      return areChildrenValid(item.children);
    } else {
      return true;
    }
  }

  // Fallback condition
  return false;
};
