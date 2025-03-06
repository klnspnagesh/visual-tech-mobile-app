import {Alert} from 'react-native';
import {updateStepComplete} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {CONTENT_TYPE, ContentTypes} from '../../utils/constants';

export const checkStepRules = ({
  item,
  flag,
  replaceWorkflowStep,
  it,
  autoCheck,
}) => {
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
      : item.notes.workorder_workflow_step_notes.length > 0) &&
    (item.image_required === 1
      ? item.attachment_list.length > 0
      : item.attachment_list.length > 0) &&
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
    (item?.note_required === 1
      ? item?.notes.workorder_workflow_step_notes?.length > 0
      : item?.notes.workorder_workflow_step_notes?.length > 0) &&
    (item.image_required === 1
      ? item.attachment_list.length > 0
      : item.attachment_list.length > 0) &&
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


export const checkChildrenStepRules = (item) =>{
  const incompleteChildren = item?.children?.filter(
    child => child.step_complete !== 1,
  );

return incompleteChildren
}