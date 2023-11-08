export const checkStepRules = item => {
  console.log(item, 'StatusCheck');
  console.log('checkStepRules', item);

  if (
    item.required &&
    (item.note_required ? item.notes.length > 0 : true) &&
    (item.image_required ? item.attachment_list.length > 0 : true) &&
    (item.share_customeritem ? item.resallowCustomerView : true) &&
    (item.type === 'Attach Content' || item.content_note !== '')
  ) {
    return true;
  } else if (
    !item.required &&
    (item.note_required ? item.notes.length > 0 : true) &&
    (item.image_required ? item.attachment_list.length > 0 : true) &&
    (item.share_customeritem ? item.resallowCustomerView : true) &&
    (item.type === 'Attach Content' || item.content_note !== '')
  ) {
    return true;
  }

  return false;
};
