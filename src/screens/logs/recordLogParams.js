// Logs for one record (a work order, an equipment, ...), shown in that record's
// details page. Same VTAPI /activity-log route as All Logs, narrowed to the
// record.
//
// VTAPI narrows the log with record_type + record_id ("record_type and
// record_id must name one record" otherwise). The section and the tests read
// the query from this file only.

// The record types the log knows, and the row field that holds each one's id.
export const RECORD_ID_KEYS = {
  customer: 'customer_id',
  work_order: 'work_order_id',
  equipment: 'equipment_id',
  estimate: 'estimate_id',
  contact: 'contact_id',
};

// VTAPI returns only the last 24 hours when no `from` is sent; a record's
// history goes back to the start.
export const RECORD_LOGS_FROM = new Date(0).toISOString();

// Android hands ids over as '402038.0'; VTAPI only finds the record as 402038.
export const normalizeRecordId = value =>
  value === undefined || value === null ? '' : String(value).trim().replace(/\.0+$/, '');

// Query params for one record's logs, or null for a record type or id the log
// doesn't know (the section then renders nothing).
export const recordLogParams = (recordType, recordId) => {
  const id = normalizeRecordId(recordId);
  if (!RECORD_ID_KEYS[recordType] || id === '') {
    return null;
  }
  return {
    from: RECORD_LOGS_FROM,
    record_type: recordType,
    // OLD: [RECORD_ID_KEYS[recordType]]: recordId - VTAPI 422s on it.
    // OLD: record_id: recordId - '402038.0' from Android 422s too.
    record_id: id,
  };
};

// Whether a row may be shown for the record. VTAPI already narrows by
// record_type + record_id; this drops only a row that names a different record
// of this type (by its per-type id, or by record_type + record_id), so a details
// page never shows another record's changes. A row with neither id field is
// kept on VTAPI's word.
// OLD: dropped every row without the per-type id field, so a row carrying only
// record_type + record_id was hidden and the section read "No changes".
// export const rowMatchesRecord = (row, recordType, recordId) => {
//   const idKey = RECORD_ID_KEYS[recordType];
//   if (!idKey || row?.[idKey] === undefined || row?.[idKey] === null) {
//     return false;
//   }
//   return normalizeRecordId(row[idKey]) === normalizeRecordId(recordId);
// };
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
