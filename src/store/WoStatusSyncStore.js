import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Sync state of each work order's LAST status change, for the sync icon beside its status:
//   pending (yellow) - being sent to the ERP, or queued offline until the next sync
//   synced  (green)  - the ERP accepted it; shown for SYNCED_VISIBLE_MS, then removed
//   error   (red)    - the ERP refused it; message is the ERP's own text (tap the icon to read it).
//                      Stays - across app restarts too - until a later status change on that work
//                      order is sent (pending) and accepted (synced) or refused again (error).
// Set by wostatusasync (online) and TransactionUploader (queued changes). Cleared at logout.
export const WO_STATUS_SYNC = Object.freeze({
  PENDING: 'pending',
  SYNCED: 'synced',
  ERROR: 'error',
});

// How long the green icon stays after the ERP accepts a change.
export const SYNCED_VISIBLE_MS = 2 * 60 * 1000;

// One key per work order, whatever form its id arrives in (number, "56395", "56395.0").
export const woSyncKey = workOrderId => {
  if (workOrderId === undefined || workOrderId === null || workOrderId === '') return null;
  const n = Math.trunc(Number(workOrderId));
  return Number.isFinite(n) ? String(n) : String(workOrderId);
};

// Expiry timers for green entries, per key. A new state for the key cancels its timer.
const syncedTimers = new Map();

const cancelSyncedTimer = key => {
  const timer = syncedTimers.get(key);
  if (timer) {
    clearTimeout(timer);
    syncedTimers.delete(key);
  }
};

const withoutKey = (byWorkOrder, key) => {
  if (!(key in byWorkOrder)) return byWorkOrder;
  const next = { ...byWorkOrder };
  delete next[key];
  return next;
};

export const useWoStatusSyncStore = create(
  persist(
    (set, get) => ({
      byWorkOrder: {},

      setSync: (workOrderId, state, message = '') => {
        const key = woSyncKey(workOrderId);
        if (!key) return;
        cancelSyncedTimer(key);
        const at = Date.now();
        set(s => ({ byWorkOrder: { ...s.byWorkOrder, [key]: { state, message: message || '', at } } }));
        if (state === WO_STATUS_SYNC.SYNCED) {
          syncedTimers.set(
            key,
            setTimeout(() => {
              syncedTimers.delete(key);
              // Only if nothing newer replaced it meanwhile.
              const entry = get().byWorkOrder[key];
              if (entry?.state === WO_STATUS_SYNC.SYNCED && entry.at === at) {
                get().removeSync(key);
              }
            }, SYNCED_VISIBLE_MS),
          );
        }
      },

      removeSync: workOrderId => {
        const key = woSyncKey(workOrderId);
        if (!key) return;
        cancelSyncedTimer(key);
        set(s => ({ byWorkOrder: withoutKey(s.byWorkOrder, key) }));
      },

      clear: () => {
        syncedTimers.forEach(clearTimeout);
        syncedTimers.clear();
        set({ byWorkOrder: {} });
      },
    }),
    {
      name: 'wo-status-sync-storage',
      storage: createJSONStorage(() => AsyncStorage),
      // Only red survives a restart. Green is short-lived by design, and yellow is re-set by
      // TransactionUploader when the queued change is sent.
      partialize: state => ({
        byWorkOrder: Object.fromEntries(
          Object.entries(state.byWorkOrder).filter(([, v]) => v?.state === WO_STATUS_SYNC.ERROR),
        ),
      }),
    },
  ),
);

export const setWoStatusSync = (workOrderId, state, message) =>
  useWoStatusSyncStore.getState().setSync(workOrderId, state, message);

export const clearWoStatusSync = () => useWoStatusSyncStore.getState().clear();

export const useWoStatusSync = workOrderId => {
  const key = woSyncKey(workOrderId);
  return useWoStatusSyncStore(s => (key ? s.byWorkOrder[key] ?? null : null));
};

// The API's own text from a failed call (HTTP 400 { success:false, message }), or '' when there is none.
export const apiErrorMessage = err =>
  err?.response?.data?.message || err?.response?.data?.reason || err?.response?.data?.error || '';
