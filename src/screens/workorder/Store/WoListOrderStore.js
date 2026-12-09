import {create} from 'zustand';
import {createMMKV} from 'react-native-mmkv';
import Strings from '../../../utils/Strings';
import {useLoginDetailsStore} from '../../../store/globalStore';
import {DEFAULT_LIST_SORT, LIST_ORDERS, LIST_SORTS} from '../workorder/workOrderUtils/woListSort';

/**
 * The tech's own order for the Work Orders list (work orders, tasks and
 * estimates), kept on this device only.
 *
 * `order` is a list of row keys from woListItems ("wo:812", "task:88",
 * "estimate:5"); empty means the schedule order. Saved per sponsor and user (a
 * shared phone keeps each tech's order apart) in the app's MMKV instance, so it
 * is read synchronously before the list paints. Nothing is sent to the server:
 * another device, or a reinstall, starts from the schedule order again.
 */

const STORAGE_ID = 'visual-tech-storage';

let storage = null;
try {
  storage = createMMKV({id: STORAGE_ID});
} catch (error) {
  // The list still works in schedule order; the custom order just won't persist.
  console.warn('[WoListOrderStore] MMKV unavailable, list order will not persist:', error);
}

const userSuffix = () => {
  const login = useLoginDetailsStore.getState();
  return `${login?.[Strings.SPONSOR] ?? ''}.${login?.[Strings.USER_ID] ?? ''}`;
};
const storageKey = () => `woListOrder.${userSuffix()}`;
const sortStorageKey = () => `woListSort.${userSuffix()}`;

const SORTS = Object.values(LIST_SORTS);
const ORDERS = Object.values(LIST_ORDERS);

// A missing sort or direction falls back to the usual (Date, ascending), and so
// does one that isn't a Sort by option or direction (an old or damaged saved
// value): the list goes back to its scheduled order rather than guessing.
const toListSort = listSort => {
  const sort = listSort?.sort || DEFAULT_LIST_SORT.sort;
  const order = listSort?.order || DEFAULT_LIST_SORT.order;
  return SORTS.includes(sort) && ORDERS.includes(order) ? {sort, order} : DEFAULT_LIST_SORT;
};

const readSort = () => {
  try {
    const raw = storage?.getString(sortStorageKey());
    const listSort = raw ? toListSort(JSON.parse(raw)) : DEFAULT_LIST_SORT;
    // Nothing usable saved: drop it, so the usual order stays next time too.
    if (raw && listSort === DEFAULT_LIST_SORT) storage?.delete(sortStorageKey());
    return listSort;
  } catch (error) {
    storage?.delete(sortStorageKey());
    return DEFAULT_LIST_SORT;
  }
};

// The usual sort isn't stored: nothing saved reads back as the usual.
const writeSort = listSort => {
  try {
    const isUsual = listSort.sort === DEFAULT_LIST_SORT.sort && listSort.order === DEFAULT_LIST_SORT.order;
    if (isUsual) storage?.delete(sortStorageKey());
    else storage?.set(sortStorageKey(), JSON.stringify(listSort));
  } catch (error) {
    console.warn('[WoListOrderStore] Could not save list sort:', error);
  }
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

export const useWoListOrderStore = create(set => ({
  order: [],

  // The Filters sheet's Sort by chip + direction (ascending / descending).
  listSort: DEFAULT_LIST_SORT,

  setListSort: listSort => {
    const next = toListSort(listSort);
    writeSort(next);
    set({listSort: next});
  },

  // Re-read the order and the sort for whoever is signed in now.
  loadOrder: () => set({order: readOrder(), listSort: readSort()}),

  saveOrder: keys => {
    const order = keys.map(String);
    writeOrder(order);
    set({order});
  },

  // Back to the schedule order, for every row.
  resetOrder: () => {
    writeOrder([]);
    set({order: []});
  },
}));
