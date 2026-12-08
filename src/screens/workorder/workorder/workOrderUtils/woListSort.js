// Sort and filter for the Work Orders list, from the Filters sheet
// (WoFilterModal): the Sort by chip with its direction, and the statuses /
// call types ticked.
//
// Rows are the list's own rows (Store/woListItems: buildScheduleList, or the
// date-filtered list in WoDateFilterSection): work orders, tasks and estimates,
// each with `sortAt` (its scheduled time) and one of assignmentId / taskId /
// estimateId. Every sort starts from the rows' original scheduled order:
//
//   Date ascending     the list's usual order (schedule, plus the tech's saved
//                      Reorder List order) - nothing to sort
//   Date descending    by scheduled time, latest first
//   Work Order Number  by the number          } ascending or descending;
//   Status / Call Type by the text, any case  } ties keep the scheduled order
//
// A row without the value (no date, number, status...) goes last either way.

export const LIST_SORTS = {
  DATE: 'Date',
  NUMBER: 'Work Order Number',
  STATUS: 'Status',
  CALL_TYPE: 'Call Type',
};
export const LIST_ORDERS = {ASC: 'asc', DESC: 'desc'};
export const DEFAULT_LIST_SORT = Object.freeze({sort: LIST_SORTS.DATE, order: LIST_ORDERS.ASC});
// No status / call type ticked: no filter.
export const DEFAULT_LIST_FILTERS = Object.freeze({statuses: [], callTypes: []});

/** True for the list's usual order (Date ascending, or nothing picked). */
export const isDefaultListSort = listSort =>
  !listSort?.sort || (listSort.sort === LIST_SORTS.DATE && listSort.order !== LIST_ORDERS.DESC);

const codeSet = codes =>
  new Set((codes || []).map(code => String(code ?? '').trim().toUpperCase()).filter(Boolean));

/** True when a status or call type is ticked. */
export const hasListFilters = filters =>
  codeSet(filters?.statuses).size > 0 || codeSet(filters?.callTypes).size > 0;

// ---- Reading a row ----------------------------------------------------------

/**
 * A row's work order number, status and call type, from the stores' records:
 * stores = {workOrdersById, tasksById, estimatesById}. A task reads as its work
 * order's number; an estimate as its own (or its id). null when it's gone.
 */
export const listRowFields = (row, {workOrdersById, tasksById, estimatesById} = {}) => {
  if (row?.estimateId != null) {
    const estimate = estimatesById?.[row.estimateId];
    return estimate
      ? {
          interfacenumber: estimate.interface_number || estimate.estimate_id,
          status: estimate.status,
          call_type_code: estimate.call_type_code,
        }
      : null;
  }
  if (row?.taskId != null) {
    const task = tasksById?.[row.taskId];
    return task ? {interfacenumber: task.interface_number, status: task.status, call_type_code: task.call_type_code} : null;
  }
  return workOrdersById?.[row?.assignmentId] ?? null;
};

const text = value => {
  const s = value == null ? '' : String(value).trim();
  return s || null;
};

// The value a row sorts by for `sort`, or null when it has none.
const sortValue = (row, fields, sort) => {
  switch (sort) {
    case LIST_SORTS.DATE:
      return Number.isFinite(row?.sortAt) ? row.sortAt : null;
    case LIST_SORTS.NUMBER: {
      // A search result not on the phone has '' when it has no number: last, not 0.
      const raw = text(fields?.interfacenumber ?? fields?.interface_number);
      const n = raw == null ? NaN : Number(raw);
      // Not a plain number (e.g. "402185-A"): sorted by its text, digits as numbers.
      return Number.isFinite(n) ? n : raw;
    }
    case LIST_SORTS.STATUS:
      return text(fields?.status);
    case LIST_SORTS.CALL_TYPE:
      return text(fields?.call_type_code ?? fields?.callTypeCode);
    default:
      return null;
  }
};

const compareValues = (a, b) =>
  typeof a === 'number' && typeof b === 'number'
    ? a - b
    : String(a).localeCompare(String(b), undefined, {numeric: true, sensitivity: 'base'});

// ---- Filter and sort --------------------------------------------------------

/**
 * Only the rows whose status is one of the ticked statuses and whose call type
 * is one of the ticked call types (any case). A row without the value, or
 * whose record is gone, doesn't match. getFields(row): listRowFields.
 */
export const filterListRows = (rows, filters, getFields) => {
  const list = [...(rows || [])];
  const statuses = codeSet(filters?.statuses);
  const callTypes = codeSet(filters?.callTypes);
  if (!statuses.size && !callTypes.size) return list;
  const upper = value => String(value ?? '').trim().toUpperCase();
  return list.filter(row => {
    const fields = getFields(row);
    if (!fields) return false;
    if (statuses.size && !statuses.has(upper(fields.status))) return false;
    if (callTypes.size && !callTypes.has(upper(fields.call_type_code))) return false;
    return true;
  });
};

/**
 * The rows (in their original scheduled order) in the chosen order; the usual
 * order (Date ascending) leaves them as they are. Stable on every engine: ties
 * keep the scheduled order. getFields(row): listRowFields.
 */
export const sortListRows = (rows, listSort, getFields) => {
  const list = [...(rows || [])];
  if (isDefaultListSort(listSort) || !Object.values(LIST_SORTS).includes(listSort.sort)) return list;
  const desc = listSort.order === LIST_ORDERS.DESC;
  return list
    .map((row, index) => ({row, index, value: sortValue(row, getFields(row), listSort.sort)}))
    .sort((a, b) => {
      if (a.value == null || b.value == null) {
        if (a.value == null && b.value == null) return a.index - b.index;
        return a.value == null ? 1 : -1;
      }
      const diff = compareValues(a.value, b.value);
      if (diff !== 0) return desc ? -diff : diff;
      return a.index - b.index;
    })
    .map(({row}) => row);
};

/**
 * What the list shows: the rows filtered, then sorted.
 * - scheduledRows: the rows in their original scheduled order (what every sort
 *   starts from);
 * - usualRows: the rows in the list's usual order (the scheduled order with the
 *   tech's saved order on top) - shown for the usual sort (Date ascending).
 */
export const arrangeListRows = ({scheduledRows, usualRows = scheduledRows, listSort, listFilters, getFields}) => {
  const base = isDefaultListSort(listSort) ? usualRows : scheduledRows;
  // Nothing to sort or filter: the same rows (same array), so the list doesn't re-render.
  if (isDefaultListSort(listSort) && !hasListFilters(listFilters)) return base || [];
  return sortListRows(filterListRows(base, listFilters, getFields), listSort, getFields);
};
