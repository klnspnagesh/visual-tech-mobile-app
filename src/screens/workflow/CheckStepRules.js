import {ContentTypes} from '../../utils/constants';

export const checkStepRules = (
  item,
  flag,
  replaceWorkflowStep,
  it,
  forciblyCompletesFalse,
  wWfId,
  softRelaodCheck,
) => {
  console.log(item, 'line9878');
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
      // item.type === ContentTypes.CREATESERIES || //ADDED NEWLY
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
      replaceWorkflowStep(it, item);
    }
    return true;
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
    return true;
  }
  return false;
};
