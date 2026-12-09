/* eslint-env jest */
// The Work Orders list's sort and filter from the Filters sheet (woListSort),
// on the list's own rows (Store/woListItems): Sort by (Date, Work Order Number,
// Status, Call Type) ascending / descending, starting from the rows' original
// scheduled order; statuses / call types ticked; the list store keeps the choice.
import {act} from 'react-test-renderer';
import {
  DEFAULT_LIST_FILTERS,
  DEFAULT_LIST_SORT,
  arrangeListRows,
  filterListRows,
  hasListFilters,
  isDefaultListSort,
  listRowFields,
  sortListRows,
} from '../src/screens/workorder/workorder/workOrderUtils/woListSort';
import {applyListOrder, buildScheduleList} from '../src/screens/workorder/Store/woListItems';
import {useWorkOrderListStore} from '../src/screens/workorder/Store/WorkOrderListStore';
import {useWoListOrderStore} from '../src/screens/workorder/Store/WoListOrderStore';

// Dummy records, as the stores hold them.
const STORES = {
  workOrdersById: {
    w1: {interfacenumber: 402191, status: 'ACCTG', call_type_code: 'WEB'},
    w2: {interfacenumber: 99, status: 'opened', call_type_code: 'PHONE'},
    w3: {interfacenumber: '', status: '', call_type_code: ''},
  },
  tasksById: {t1: {task_id: 7, interface_number: 402190, status: 'ACCTG', scheduled: '2026-12-08', scheduled_time: '09:30:00'}},
  estimatesById: {e1: {estimate_id: 5, interface_number: 402193, status: 'QUOTE', estimate_date: '2026-12-08T07:00:00'}},
};
const getFields = row => listRowFields(row, STORES);

// The rows in their original scheduled order (Store/woListItems), 7:00 to 11:00, and one unscheduled.
const SCHEDULED = buildScheduleList({
  workOrders: [
    {assignmentId: 'w1', scheduled: '2026-12-08', scheduled_time: '08:00:00'},
    {assignmentId: 'w2', scheduled: '2026-12-08', scheduled_time: '11:00:00'},
    {assignmentId: 'w3', scheduled: '', scheduled_time: ''},
  ],
  tasks: [{taskId: 't1', ...STORES.tasksById.t1}],
  estimates: [{estimateId: 'e1', ...STORES.estimatesById.e1}],
});
const keys = rows => rows.map(row => row.key);
const sorted = (sort, order) => keys(sortListRows(SCHEDULED, {sort, order}, getFields));

it('the rows start in their scheduled order (estimate 7:00, w1 8:00, task 9:30, w2 11:00, unscheduled last)', () => {
  expect(keys(SCHEDULED)).toEqual(['estimate:e1', 'wo:w1', 'task:t1', 'wo:w2', 'wo:w3']);
});

describe('listRowFields: one reader for every row', () => {
  it('a work order, a task (its work order number), an estimate (its own)', () => {
    expect(getFields({assignmentId: 'w1'})).toMatchObject({interfacenumber: 402191, status: 'ACCTG'});
    expect(getFields({taskId: 't1'})).toEqual({interfacenumber: 402190, status: 'ACCTG', call_type_code: undefined});
    expect(getFields({estimateId: 'e1'})).toMatchObject({interfacenumber: 402193, status: 'QUOTE'});
  });

  it('failure: a record that is gone reads as null', () => {
    expect(getFields({assignmentId: 'gone'})).toBeNull();
    expect(getFields({taskId: 'gone'})).toBeNull();
    expect(getFields({estimateId: 'gone'})).toBeNull();
    expect(listRowFields(null)).toBeNull();
  });
});

describe('sortListRows: from the scheduled order', () => {
  it('Date ascending: the usual order, nothing re-sorted', () => {
    expect(sorted('Date', 'asc')).toEqual(keys(SCHEDULED));
    expect(isDefaultListSort(DEFAULT_LIST_SORT)).toBe(true);
    expect(isDefaultListSort(null)).toBe(true);
  });

  it('Date descending: by scheduled time, latest first; unscheduled still last', () => {
    expect(sorted('Date', 'desc')).toEqual(['wo:w2', 'task:t1', 'wo:w1', 'estimate:e1', 'wo:w3']);
  });

  it('Work Order Number: by the number (not as text), both ways; no number last', () => {
    expect(sorted('Work Order Number', 'asc')).toEqual(['wo:w2', 'task:t1', 'wo:w1', 'estimate:e1', 'wo:w3']);
    expect(sorted('Work Order Number', 'desc')).toEqual(['estimate:e1', 'wo:w1', 'task:t1', 'wo:w2', 'wo:w3']);
  });

  it('Work Order Number with letters (e.g. 402185-A): sorted by its text among the numbers, not dropped last', () => {
    const stores = {workOrdersById: {a: {interfacenumber: '402185-A'}, b: {interfacenumber: 402186}, c: {interfacenumber: 9}}};
    const rows = [{key: 'b', assignmentId: 'b'}, {key: 'a', assignmentId: 'a'}, {key: 'c', assignmentId: 'c'}];
    const order = o => keys(sortListRows(rows, {sort: 'Work Order Number', order: o}, row => listRowFields(row, stores)));
    expect(order('asc')).toEqual(['c', 'a', 'b']);
    expect(order('desc')).toEqual(['b', 'a', 'c']);
  });

  it('Status: A-Z / Z-A, any case; ties keep the scheduled order; no status last', () => {
    expect(sorted('Status', 'asc')).toEqual(['wo:w1', 'task:t1', 'wo:w2', 'estimate:e1', 'wo:w3']);
    expect(sorted('Status', 'desc')).toEqual(['estimate:e1', 'wo:w2', 'wo:w1', 'task:t1', 'wo:w3']);
  });

  it('Call Type: rows without one last', () => {
    expect(sorted('Call Type', 'asc')).toEqual(['wo:w2', 'wo:w1', 'estimate:e1', 'task:t1', 'wo:w3']);
  });

  it('failure: an unknown sort or no rows leave things as they are', () => {
    expect(sorted('Colour', 'asc')).toEqual(keys(SCHEDULED));
    expect(sortListRows(undefined, {sort: 'Status', order: 'asc'}, getFields)).toEqual([]);
  });
});

describe('filterListRows: only the ticked statuses / call types', () => {
  const only = filters => keys(filterListRows(SCHEDULED, filters, getFields));

  it('ACCTG only: just the ACCTG rows (any case), in their order', () => {
    expect(only({statuses: ['acctg']})).toEqual(['wo:w1', 'task:t1']);
  });

  it('several statuses: any of them; call types too; both: must match both', () => {
    expect(only({statuses: ['ACCTG', 'QUOTE']})).toEqual(['estimate:e1', 'wo:w1', 'task:t1']);
    expect(only({callTypes: ['PHONE']})).toEqual(['wo:w2']);
    expect(only({statuses: ['ACCTG'], callTypes: ['WEB']})).toEqual(['wo:w1']);
  });

  it('nothing ticked: every row', () => {
    expect(only(DEFAULT_LIST_FILTERS)).toEqual(keys(SCHEDULED));
    expect(only(null)).toEqual(keys(SCHEDULED));
    expect(hasListFilters(DEFAULT_LIST_FILTERS)).toBe(false);
    expect(hasListFilters({statuses: ['ACCTG']})).toBe(true);
    expect(hasListFilters({statuses: ['', null]})).toBe(false);
  });

  it('failure: a row whose record is gone, or a status nobody has, shows nothing - not everything', () => {
    const withGone = [...SCHEDULED, {key: 'wo:gone', assignmentId: 'gone'}];
    expect(keys(filterListRows(withGone, {statuses: ['ACCTG']}, getFields))).toEqual(['wo:w1', 'task:t1']);
    expect(only({statuses: ['NO_SUCH_STATUS']})).toEqual([]);
  });
});

describe('arrangeListRows: what the list shows', () => {
  // The tech dragged w2 to the top on the Reorder List page.
  const USUAL = applyListOrder(SCHEDULED, ['wo:w2', 'estimate:e1', 'wo:w1', 'task:t1', 'wo:w3']);
  const arrange = (listSort, listFilters = DEFAULT_LIST_FILTERS) =>
    keys(arrangeListRows({scheduledRows: SCHEDULED, usualRows: USUAL, listSort, listFilters, getFields}));

  it('Date ascending: the usual order - the saved Reorder List order kept', () => {
    expect(arrange(DEFAULT_LIST_SORT)).toEqual(['wo:w2', 'estimate:e1', 'wo:w1', 'task:t1', 'wo:w3']);
  });

  it('any other sort starts from the original scheduled order, not the saved one', () => {
    expect(arrange({sort: 'Date', order: 'desc'})).toEqual(['wo:w2', 'task:t1', 'wo:w1', 'estimate:e1', 'wo:w3']);
    expect(arrange({sort: 'Status', order: 'asc'})).toEqual(['wo:w1', 'task:t1', 'wo:w2', 'estimate:e1', 'wo:w3']);
  });

  it('filters then sort: ACCTG only, by work order number descending', () => {
    expect(arrange({sort: 'Work Order Number', order: 'desc'}, {statuses: ['ACCTG']})).toEqual(['wo:w1', 'task:t1']);
  });

  it('filters with the usual order: the saved order, filtered', () => {
    expect(arrange(DEFAULT_LIST_SORT, {statuses: ['ACCTG', 'OPENED']})).toEqual(['wo:w2', 'wo:w1', 'task:t1']);
  });
});

it('the usual sort with no filters hands back the same rows (same array), so the list does not re-render', () => {
  const usual = [...SCHEDULED];
  expect(arrangeListRows({scheduledRows: SCHEDULED, usualRows: usual, listSort: DEFAULT_LIST_SORT, listFilters: DEFAULT_LIST_FILTERS, getFields})).toBe(usual);
});

describe('the list stores keep the choice', () => {
  beforeEach(() => {
    act(() => {
      useWorkOrderListStore.setState({listFilters: DEFAULT_LIST_FILTERS});
      useWoListOrderStore.setState({listSort: DEFAULT_LIST_SORT});
    });
  });

  it('keeps the chosen sort and direction', () => {
    act(() => useWoListOrderStore.getState().setListSort({sort: 'Work Order Number', order: 'desc'}));
    expect(useWoListOrderStore.getState().listSort).toEqual({sort: 'Work Order Number', order: 'desc'});
  });

  it('keeps the ticked statuses and call types; none ticked clears them', () => {
    act(() => useWorkOrderListStore.getState().setListFilters({statuses: ['ACCTG'], callTypes: ['WEB', '']}));
    expect(useWorkOrderListStore.getState().listFilters).toEqual({statuses: ['ACCTG'], callTypes: ['WEB']});
    act(() => useWorkOrderListStore.getState().setListFilters(null));
    expect(useWorkOrderListStore.getState().listFilters).toEqual(DEFAULT_LIST_FILTERS);
  });

  it('failure: an empty or missing pick falls back to the usual order', () => {
    act(() => useWoListOrderStore.getState().setListSort(null));
    expect(useWoListOrderStore.getState().listSort).toEqual(DEFAULT_LIST_SORT);
    act(() => useWoListOrderStore.getState().setListSort({sort: undefined, order: undefined}));
    expect(useWoListOrderStore.getState().listSort).toEqual(DEFAULT_LIST_SORT);
  });

  it('failure: a sort or direction that is not an option falls back to the usual order', () => {
    act(() => useWoListOrderStore.getState().setListSort({sort: 'Priority', order: 'asc'}));
    expect(useWoListOrderStore.getState().listSort).toEqual(DEFAULT_LIST_SORT);
    act(() => useWoListOrderStore.getState().setListSort({sort: 'Work Order Number', order: 'sideways'}));
    expect(useWoListOrderStore.getState().listSort).toEqual(DEFAULT_LIST_SORT);
  });
});
