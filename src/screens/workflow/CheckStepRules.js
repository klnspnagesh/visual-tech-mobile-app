import {Alert} from 'react-native';
import {updateStepComplete} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {CONTENT_TYPE, ContentTypes} from '../../utils/constants';

export const checkStepRules = (
  item,
  flag,
  replaceWorkflowStep,
  it,
  autoCheck,
) => {
  console.log(item, 'kasjdh', autoCheck);
  // Helper function to recursively check children
  const areChildrenValid = children => {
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
    (item.note_required === 1
      ? item.notes.workorder_workflow_step_notes.length > 0
      : true) &&
    (item.image_required === 1 ? item.attachment_list.length > 0 : true) &&
    ((item.type === ContentTypes.NUMERIC && item.content_note !== null) ||
      (item.type === ContentTypes.NUMERIC && item.content_note !== '') ||
      (item.type === ContentTypes.CREATEEQUIPMENT &&
        item.content_note !== '') ||
      (item.type === ContentTypes.CONTENT_TYPE &&
        item.attachment_list.length > 0) ||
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
        // Recursively validate children
        return areChildrenValid(item.children);
      }
      replaceWorkflowStep(it, item);
    }
    // if (
    //   item.notes.workorder_workflow_step_notes.length > 0 &&
    //   item.attachment_list.length > 0
    // ) {
    if (item.type === ContentTypes.NUMERIC) {
      if (item.content_note === '' || item.content_note === null) {
        return false;
      }
    }
    //     return true;
    //   }
    //   // Check `item.content_note` only if it's non-empty
    //   // if (!item.content_note) {
    //   //   return false;
    //   // }
    //   return true;
    // }

    return true;

    // return item.notes.workorder_workflow_step_notes.length > 0 &&
    //   item.attachment_list.length > 0 &&
    //   item.type === ContentTypes.NUMERIC &&
    //   item.content_note !== ''
    //   ? true
    //   : false;
  } else if (!item?.step_required && item?.step_complete === 1) {
    return true;
  } else if (
    !item.step_required &&
    (item?.note_required
      ? item?.notes.workorder_workflow_step_notes?.length > 0
      : true) &&
    (item.image_required ? item.attachment_list.length > 0 : true) &&
    (item.type === ContentTypes.NUMERIC ||
      item.type === ContentTypes.CREATEEQUIPMENT ||
      item.type === ContentTypes.CONTENT_TYPE ||
      (item.type === ContentTypes.CREATESERIES &&
        item?.attachment_list?.length > 0 &&
        item?.notes?.workorder_workflow_step_notes.length > 0) ||
      item.type === ContentTypes.COMPLETEFORM ||
      //  &&
      // item?.attachment_list?.length > 0 &&
      // item?.notes?.workorder_workflow_step_notes.length > 0
      item.type === ContentTypes.TABLE ||
      // &&
      // item?.attachment_list?.length > 0 &&
      // item?.notes?.workorder_workflow_step_notes.length > 0
      item.type === ContentTypes.MULTIPLECHOICE ||
      // && item.choice_result
      item.type === ContentTypes.YESNO)
  ) {
    if (
      item?.type === ContentTypes.CREATESERIES &&
      item?.children?.length > 0
    ) {
      // Recursively validate children
      return areChildrenValid(item.children);
    } else {
      if (autoCheck) {
        return true;
      }
      return false;
    }
  }

  // Fallback condition
  return false;
};
// import {updateStepComplete} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
// import {ContentTypes} from '../../utils/constants';

// export const checkStepRules = (
//   item,
//   flag,
//   replaceWorkflowStep,
//   it,
//   forciblyCompletesFalse,
//   wWfId,
//   softReloadCheck,
// ) => {
//   console.log(item, 'clicked');

//   // Helper to validate conditions for content types
//   const isContentTypeValid = () => {
//     const hasNotes = item?.notes?.workorder_workflow_step_notes?.length > 0;
//     const hasAttachments = item?.attachment_list?.length > 0;

//     switch (item.type) {
//       case ContentTypes.NUMERIC:
//       case ContentTypes.CREATEEQUIPMENT:
//         return item.content_note !== '';
//       case ContentTypes.COMPLETEFORM:
//       case ContentTypes.CREATESERIES:
//       case ContentTypes.TABLE:
//         return hasNotes && hasAttachments;
//       case ContentTypes.MULTIPLECHOICE:
//       case ContentTypes.YESNO:
//         return !!item.choice_result;
//       case ContentTypes.CONTENT_TYPE:
//         return true;
//       default:
//         return false;
//     }
//   };

//   // Helper to recursively check children
//   const areChildrenValid = children => {
//     console.log(children, 'children');
//     const allChildrenValid = children.every(
//       child => checkStepRules(child, false) && child.step_complete === 1,
//     );

//     updateStepComplete(item?.workorder_step_id, !allChildrenValid);
//     item.step_complete = allChildrenValid ? 1 : 0;

//     return allChildrenValid;
//   };

//   // Main validation logic
//   const isStepValid =
//     (!item.step_required || isContentTypeValid()) &&
//     (!item.note_required ||
//       item?.notes?.workorder_workflow_step_notes?.length > 0) &&
//     (!item.image_required || item?.attachment_list?.length > 0);

//   if (isStepValid) {
//     if (flag) {
//       if (
//         item?.type === ContentTypes.CREATESERIES &&
//         item?.children?.length > 0
//       ) {
//         console.log('children', item.children);
//         return areChildrenValid(item.children);
//       }
//       replaceWorkflowStep(it, item);
//     }
// <<<<<<< Updated upstream
//     return item.notes.workorder_workflow_step_notes.length > 0 &&
//       item.attachment_list.length > 0
//       ? true
//       : false;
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
//     console.log(item?.children?.length, 'liasdasnekj');
//     if (
//       item?.type === ContentTypes.CREATESERIES &&
//       item?.children?.length > 0
//     ) {
//       console.log('childrem', item?.children);
//       // Recursively validate children
//       return areChildrenValid(item.children);
//     } else {
//       return true;
//     }
// =======
//     return true;
// >>>>>>> Stashed changes
//   }

//   // Check optional non-required steps
//   if (!item.step_required && item.step_complete === 1) return true;

//   if (
//     !item.step_required &&
//     isContentTypeValid() &&
//     item?.type === ContentTypes.CREATESERIES &&
//     item?.children?.length > 0
//   ) {
//     console.log('children', item.children);
//     return areChildrenValid(item.children);
//   }

//   // Fallback case
//   return false;
// };
