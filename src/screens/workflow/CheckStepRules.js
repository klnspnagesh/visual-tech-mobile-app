export const checkStepRules = item => {
  console.log(item, 'StatusCheck');
  // console.log(item.type,'checkStepRules', item?.attachment_list?.length,item?.notes?.length);

  if (
    item.required &&
    (item.note_required ? item.notes.length > 0 : true) &&
    (item.image_required ? item.attachment_list.length > 0 : true) &&
    // (item.share_customeritem ? item.resallowCustomerView : true) &&
    ((item.type === 'Add Input Field' && item.content_note !== '') ||
      (item.type === 'Create Equipment' && item.content_note !== '') ||
      (item.type === 'Attach Content' && item.content_note === '') ||
      (item.type === 'Complete Form' &&
        item?.attachment_list?.length > 0 &&
        item?.notes?.length > 0) ||
      (item.type === 'Fill Out Table' &&
        item?.attachment_list?.length > 0 &&
        item?.notes?.length > 0) ||
      (item.type === 'Create Drop Down' && item.choice_result !== '') ||
      (item.type === 'Yes/No Selection' && item.choice_result !== ''))
  ) {
    return true;
  } else if (
    !item.required &&
    (item.note_required ? item.notes.length > 0 : true) &&
    (item.image_required ? item.attachment_list.length > 0 : true) &&
    // (item.share_customeritem ? item.resallowCustomerView : true) &&
    ((item.type === 'Add Input Field' && item.content_note !== '') ||
      (item.type === 'Create Equipment' && item.content_note !== '') ||
      (item.type === 'Attach Content' && item.content_note === '') ||
      (item.type === 'Complete Form' &&
        item?.attachment_list?.length > 0 &&
        item?.notes?.length > 0) ||
      (item.type === 'Fill Out Table' &&
        item?.attachment_list?.length > 0 &&
        item?.notes?.length > 0) ||
      (item.type === 'Create Drop Down' && item.choice_result !== '') ||
      (item.type === 'Yes/No Selection' && item.choice_result !== ''))
  ) {
    return true;
  }

  return false;
};
