import {
  applyListOrder,
  buildScheduleList,
  mergeVisibleOrder,
  woItemKey,
  taskItemKey,
  estimateItemKey,
} from '../src/screens/workorder/Store/woListItems';

const wo = (assignmentId, scheduled, scheduled_time) => ({assignmentId, scheduled, scheduled_time});
const task = (taskId, scheduled, scheduled_time, task_id = taskId) => ({taskId, scheduled, scheduled_time, task_id});
const estimate = (estimateId, estimate_date) => ({estimateId, estimate_date});
const keys = list => list.map(row => row.key);

describe('buildScheduleList', () => {
  it('puts work orders, tasks and estimates in one list by date and time', () => {
    const list = buildScheduleList({
      workOrders: [wo('1', '2026-12-07', '09:00:00Z'), wo('2', '2026-12-07', '15:00:00Z')],
      tasks: [task('10', '2026-12-07', '12:00:00Z')],
      estimates: [estimate('5', '2026-12-07T08:00:00'), estimate('6', '2026-12-07T13:00:00')],
    });
    expect(keys(list)).toEqual(['estimate:5', 'wo:1', 'task:10', 'estimate:6', 'wo:2']);
  });

  it('at the same time: work order, then task, then estimate', () => {
    const list = buildScheduleList({
      workOrders: [wo('1', '2026-12-07', '10:00:00Z')],
      tasks: [task('10', '2026-12-07', '10:00:00Z')],
      estimates: [estimate('5', '2026-12-07T10:00:00')],
    });
    expect(keys(list)).toEqual(['wo:1', 'task:10', 'estimate:5']);
  });

  it('reads work order times as the local clock time the card shows, against an estimate timestamp', () => {
    // Estimate at 1:18 PM local (a real UTC timestamp); work orders at 12:25 PM and 5:32 PM on the card.
    const estimateAt = new Date(2026, 11, 7, 13, 18).toISOString();
    const list = buildScheduleList({
      workOrders: [wo('1', '2026-12-07', '12:25:00Z'), wo('2', '2026-12-07', '17:32:00')],
      estimates: [estimate('5', estimateAt)],
    });
    expect(keys(list)).toEqual(['wo:1', 'estimate:5', 'wo:2']);
  });

  it('keeps the work orders in the order they arrive when their times tie', () => {
    const list = buildScheduleList({
      workOrders: [wo('9', '2026-12-07', '10:00:00Z'), wo('3', '2026-12-07', '10:00:00Z')],
    });
    expect(keys(list)).toEqual(['wo:9', 'wo:3']);
  });

  it('puts anything without a date at the bottom', () => {
    const list = buildScheduleList({
      workOrders: [wo('1', '', '')],
      tasks: [task('10', '2026-12-07', '12:00:00Z')],
      estimates: [estimate('5', null)],
    });
    expect(keys(list)).toEqual(['task:10', 'wo:1', 'estimate:5']);
  });

  it('orders tasks at the same time by creation (offline placeholders last)', () => {
    const list = buildScheduleList({
      tasks: [
        task('-1765100000000', '2026-12-07', '10:00:00Z'),
        task('20', '2026-12-07', '10:00:00Z'),
        task('12', '2026-12-07', '10:00:00Z'),
      ],
    });
    expect(keys(list)).toEqual(['task:12', 'task:20', 'task:-1765100000000']);
  });
});

describe('applyListOrder', () => {
  const schedule = buildScheduleList({
    workOrders: [wo('1', '2026-12-07', '09:00:00Z'), wo('2', '2026-12-07', '11:00:00Z')],
    tasks: [task('10', '2026-12-07', '10:00:00Z')],
    estimates: [estimate('5', '2026-12-07T12:00:00')],
  });

  it('returns the schedule order when nothing was saved', () => {
    expect(applyListOrder(schedule, [])).toBe(schedule);
  });

  it('moves any type of row to its saved place', () => {
    const order = [estimateItemKey('5'), woItemKey('2'), taskItemKey('10'), woItemKey('1')];
    expect(keys(applyListOrder(schedule, order))).toEqual(order);
  });

  it('keeps a new row next to the row it follows in schedule order', () => {
    // Task 10 (10:00, after wo 1) was added after the order was saved.
    const order = [woItemKey('2'), woItemKey('1'), estimateItemKey('5')];
    expect(keys(applyListOrder(schedule, order))).toEqual(['wo:2', 'wo:1', 'task:10', 'estimate:5']);
  });

  it('puts new rows that come before every placed row at the top', () => {
    const order = [estimateItemKey('5'), woItemKey('2')];
    expect(keys(applyListOrder(schedule, order))).toEqual(['wo:1', 'task:10', 'estimate:5', 'wo:2']);
  });

  it('ignores saved keys for rows that are gone', () => {
    const order = ['wo:999', woItemKey('2'), woItemKey('1'), taskItemKey('10'), estimateItemKey('5')];
    expect(keys(applyListOrder(schedule, order))).toEqual(['wo:2', 'wo:1', 'task:10', 'estimate:5']);
  });
});

describe('mergeVisibleOrder', () => {
  it('fills the visible rows into their own slots; hidden rows stay put', () => {
    const full = ['wo:1', 'wo:2', 'task:3', 'wo:4', 'estimate:5'];
    // wo:2 and wo:4 are hidden by the Open/All toggle.
    const dragged = ['estimate:5', 'wo:1', 'task:3'];
    expect(mergeVisibleOrder(full, dragged)).toEqual(['estimate:5', 'wo:2', 'wo:1', 'wo:4', 'task:3']);
  });

  it('adds visible rows the full list does not have yet', () => {
    expect(mergeVisibleOrder(['wo:1', 'wo:2'], ['task:9', 'wo:2', 'wo:1'])).toEqual(['task:9', 'wo:2', 'wo:1']);
  });
});
