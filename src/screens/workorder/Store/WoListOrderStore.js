import {create} from 'zustand';
import {createMMKV} from 'react-native-mmkv';
import Strings from '../../../utils/Strings';
import {useLoginDetailsStore} from '../../../store/globalStore';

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

export const useWoListOrderStore = create(set => ({
  order: [],

  // Re-read for whoever is signed in now.
  loadOrder: () => set({order: readOrder()}),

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
