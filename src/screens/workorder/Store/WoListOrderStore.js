import {create} from 'zustand';
import {createMMKV} from 'react-native-mmkv';
import Strings from '../../../utils/Strings';
import {useLoginDetailsStore} from '../../../store/globalStore';
import {useWorkOrderListStore} from './WorkOrderListStore';

/**
 * The tech's own order for the Work Orders list, kept on this device only.
 *
 * Saved per sponsor and user (a shared phone keeps each tech's order apart) in
 * the app's MMKV instance, so it is read synchronously before the list paints.
 * Nothing is sent to the server: another device, or a reinstall, starts from
 * the schedule order again.
 */

const STORAGE_ID = 'visual-tech-storage';

let storage = null;
try {
  storage = createMMKV({id: STORAGE_ID});
} catch (error) {
  // The list still works in schedule order; the custom order just won't persist.
  console.warn('[WoListOrderStore] MMKV unavailable, list order will not persist:', error);
}

const storageKey = () => {
  const login = useLoginDetailsStore.getState();
  return `woListOrder.${login?.[Strings.SPONSOR] ?? ''}.${login?.[Strings.USER_ID] ?? ''}`;
};

const readOrder = () => {
  try {
    const raw = storage?.getString(storageKey());
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch (error) {
    return [];
  }
};

const writeOrder = order => {
  try {
    if (order.length) storage?.set(storageKey(), JSON.stringify(order));
    else storage?.delete(storageKey());
  } catch (error) {
    console.warn('[WoListOrderStore] Could not save list order:', error);
  }
};

const scheduleKey = row => `${row?.scheduled ?? ''}T${row?.scheduled_time ?? ''}`;

// The draft holds only the rows on screen. Every work order on the device, in
// its current order, takes the new order in the slots the visible ones hold, so
// rows hidden by the Open/All toggle keep their place.
const mergedOrder = (draftIds, savedOrder) => {
  const master = [...(useWorkOrderListStore.getState().allWoAssignAndWoIdsMaster ?? [])]
    .sort((a, b) => scheduleKey(a).localeCompare(scheduleKey(b)));
  const fullIds = applyWoListOrder(master, savedOrder).map(row => String(row.assignmentId));
  const missing = draftIds.filter(id => !fullIds.includes(id));
  return mergeVisibleOrder([...fullIds, ...missing], draftIds);
};

export const useWoListOrderStore = create((set, get) => ({
  // assignmentIds (as strings) in the tech's order; empty means schedule order.
  order: [],
  // Reorder mode is open (WoReorderList holds the rows being moved).
  isReordering: false,
  // The rows on screen (assignmentIds) as last dropped or reset, or null while
  // nothing has moved. Nothing is saved until saveDraft (the header's Save).
  draftIds: null,
  // The draft was last put back in schedule order with Reset.
  draftIsSchedule: false,

  // Re-read for whoever is signed in now.
  loadOrder: () => set({order: readOrder()}),

  saveOrder: assignmentIds => {
    const order = assignmentIds.map(String);
    writeOrder(order);
    set({order});
  },

  resetOrder: () => {
    writeOrder([]);
    set({order: []});
  },

  startReordering: () => set({isReordering: true, draftIds: null, draftIsSchedule: false}),

  setDraft: (assignmentIds, draftIsSchedule = false) =>
    set({draftIds: assignmentIds.map(String), draftIsSchedule}),

  // Cancel, or leaving the screen: the draft is dropped.
  stopReordering: () => set({isReordering: false, draftIds: null, draftIsSchedule: false}),

  saveDraft: () => {
    const {draftIds, draftIsSchedule, order} = get();
    // Back in schedule order: nothing to keep, so new work orders follow the schedule.
    if (draftIsSchedule) get().resetOrder();
    else if (draftIds) get().saveOrder(mergedOrder(draftIds, order));
    get().stopReordering();
  },
}));

/**
 * Puts `list` (rows with an assignmentId, already in schedule order) into the
 * saved order. Rows the tech has never placed - new work orders since the last
 * reorder - stay next to the row they follow in schedule order, so they show up
 * where the schedule puts them instead of all landing at the bottom.
 */
export const applyWoListOrder = (list, order) => {
  if (!order?.length || !list?.length) return list;
  const rank = new Map(order.map((id, index) => [String(id), index]));

  const placed = [];
  const followers = new Map(); // assignmentId of the placed row before them (or null) -> unplaced rows
  let previousPlaced = null;
  for (const row of list) {
    const id = String(row?.assignmentId);
    if (rank.has(id)) {
      placed.push(row);
      previousPlaced = id;
    } else {
      if (!followers.has(previousPlaced)) followers.set(previousPlaced, []);
      followers.get(previousPlaced).push(row);
    }
  }
  placed.sort((a, b) => rank.get(String(a.assignmentId)) - rank.get(String(b.assignmentId)));

  const ordered = [...(followers.get(null) ?? [])];
  for (const row of placed) {
    ordered.push(row, ...(followers.get(String(row.assignmentId)) ?? []));
  }
  return ordered;
};

/**
 * The order to save after the tech drags the rows they can see. `fullIds` is
 * every work order on the device in its current order; the visible ones take
 * the dragged order in the slots they already hold, so rows hidden by the
 * Open/All toggle keep their place.
 */
export const mergeVisibleOrder = (fullIds, visibleIds) => {
  const visible = new Set(visibleIds.map(String));
  let next = 0;
  return fullIds.map(String).map(id => (visible.has(id) ? String(visibleIds[next++]) : id));
};
