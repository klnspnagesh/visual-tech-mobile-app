import moment from 'moment';

/**
 * The rows of the Work Orders list (work orders, tasks and estimates) in one
 * place, so the list and the reorder screen always show the same rows.
 *
 * Every row carries a `key` that names its type and id ("wo:812", "task:88",
 * "estimate:5"). The tech's saved order (WoListOrderStore) is a list of these
 * keys, so any row can be moved anywhere.
 */

export const WO_ITEM = 'wo';
export const TASK_ITEM = 'task';
export const ESTIMATE_ITEM = 'estimate';

export const woItemKey = assignmentId => `${WO_ITEM}:${assignmentId}`;
export const taskItemKey = taskId => `${TASK_ITEM}:${taskId}`;
export const estimateItemKey = estimateId => `${ESTIMATE_ITEM}:${estimateId}`;

// Scheduled date + time as a number, read as the local clock time the work
// order and task cards show (moment(time, 'HH:mm:ss')), so it compares
// correctly with an estimate's real timestamp. Any zone suffix on the time is
// ignored, as the cards ignore it. Unscheduled / unreadable: Infinity, at the bottom.
export const scheduleSortValue = (scheduled, scheduledTime) => {
  const day = String(scheduled ?? '').slice(0, 10);
  if (!day) return Infinity;
  const time = String(scheduledTime ?? '').slice(0, 8) || '00:00:00';
  const value = moment(`${day} ${time}`, ['YYYY-MM-DD HH:mm:ss', 'YYYY-MM-DD HH:mm'], true);
  return value.isValid() ? value.valueOf() : Infinity;
};

// An estimate's estimate_date is a full timestamp (the card shows it in local time).
export const estimateSortValue = estimateDate => {
  const date = estimateDate ? moment(estimateDate) : null;
  return date?.isValid() ? date.valueOf() : Infinity;
};

/**
 * Work orders, tasks and estimates in one list by scheduled date and time,
 * earliest first.
 *
 * - workOrders: the visible assignment rows, already in schedule order
 *   (allWoAssignAndWoIds); they keep that order among themselves.
 * - tasks: task rows (scheduled, scheduled_time, task_id).
 * - estimates: estimate rows (estimate_id, estimate_date).
 *
 * At the same time: work order, then task, then estimate.
 */
export const buildScheduleList = ({workOrders = [], tasks = [], estimates = []}) => {
  const woRows = workOrders.map(wo => ({
    ...wo,
    type: WO_ITEM,
    key: woItemKey(wo?.assignmentId),
    sortAt: scheduleSortValue(wo?.scheduled, wo?.scheduled_time),
  }));

  const taskRows = tasks
    .map(task => ({
      type: TASK_ITEM,
      key: taskItemKey(task.taskId),
      taskId: task.taskId,
      sortAt: scheduleSortValue(task?.scheduled, task?.scheduled_time),
      // An offline task's placeholder id is -(time created): newer than every
      // synced task, in the order they were created.
      createdOrder: Math.abs(Number(task?.task_id)) || 0,
    }))
    // Same time: the older (lower id) one first.
    .sort((a, b) => a.sortAt - b.sortAt || a.createdOrder - b.createdOrder);

  const estimateRows = estimates.map(estimate => ({
    type: ESTIMATE_ITEM,
    key: estimateItemKey(estimate.estimateId),
    estimateId: estimate.estimateId,
    sortAt: estimateSortValue(estimate?.estimate_date),
  }));

  // Array.sort is stable: equal times keep work order -> task -> estimate, and
  // each type keeps its own order.
  return [...woRows, ...taskRows, ...estimateRows].sort((a, b) => {
    if (a.sortAt === b.sortAt) return 0;
    return a.sortAt < b.sortAt ? -1 : 1;
  });
};

/**
 * Puts `list` (rows with a `key`, in schedule order) into the saved `order`.
 * A row the tech has never placed (one added since the last reorder) stays
 * right after the row it follows in schedule order, so it shows up where the
 * schedule puts it instead of at the bottom.
 */
export const applyListOrder = (list, order) => {
  if (!order?.length || !list?.length) return list;
  const rank = new Map(order.map((key, index) => [String(key), index]));

  const placed = [];
  const followers = new Map(); // key of the placed row before them (or null) -> unplaced rows
  let previousPlaced = null;
  for (const row of list) {
    if (rank.has(row.key)) {
      placed.push(row);
      previousPlaced = row.key;
    } else {
      if (!followers.has(previousPlaced)) followers.set(previousPlaced, []);
      followers.get(previousPlaced).push(row);
    }
  }
  placed.sort((a, b) => rank.get(a.key) - rank.get(b.key));

  const ordered = [...(followers.get(null) ?? [])];
  for (const row of placed) {
    ordered.push(row, ...(followers.get(row.key) ?? []));
  }
  return ordered;
};

/**
 * The order to save after the tech drags the rows they can see. `fullKeys` is
 * every row on the device in its current order; the visible ones take the
 * dragged order in the slots they already hold, so rows the list doesn't show
 * right now (the Open/All toggle) keep their place.
 */
export const mergeVisibleOrder = (fullKeys, visibleKeys) => {
  const visible = new Set(visibleKeys.map(String));
  const full = fullKeys.map(String);
  const missing = visibleKeys.map(String).filter(key => !full.includes(key));
  let next = 0;
  return [...full, ...missing].map(key => (visible.has(key) ? String(visibleKeys[next++]) : key));
};
