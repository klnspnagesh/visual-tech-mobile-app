
export const RECORD_ID_KEYS = {
  customer: 'customer_id',
  work_order: 'work_order_id',
  equipment: 'equipment_id',
  estimate: 'estimate_id',
  contact: 'contact_id',
};


export const RECORD_LOGS_FROM = new Date(0).toISOString();


export const normalizeRecordId = value =>
  value === undefined || value === null ? '' : String(value).trim().replace(/\.0+$/, '');

export const recordLogParams = (recordType, recordId) => {
  const id = normalizeRecordId(recordId);
  if (!RECORD_ID_KEYS[recordType] || id === '') {
    return null;
  }
  return {
    from: RECORD_LOGS_FROM,
    record_type: recordType,
    record_id: id,
  };
};


export const rowMatchesRecord = (row, recordType, recordId) => {
  const idKey = RECORD_ID_KEYS[recordType];
  if (!idKey || !row) {
    return false;
  }
  const rowIds = [row[idKey], row.record_type === recordType ? row.record_id : undefined]
    .map(normalizeRecordId)
    .filter(id => id !== '');
  if (rowIds.length === 0) {
    return true;
  }
  const wanted = normalizeRecordId(recordId);
  return rowIds.every(id => id === wanted);
};
