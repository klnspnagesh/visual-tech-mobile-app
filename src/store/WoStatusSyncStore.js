import { create } from 'zustand';

// Sync state of each work order's LAST status change, for the sync icon beside its status:
//   pending (yellow) - being sent to the ERP, or queued offline until the next sync
//   synced  (green)  - the ERP accepted it
//   error   (red)    - the ERP refused it; message is the ERP's own text (tap the icon to read it)
// Set by wostatusasync (online) and TransactionUploader (queued changes). Kept for the app session.
export const WO_STATUS_SYNC = Object.freeze({
  PENDING: 'pending',
  SYNCED: 'synced',
  ERROR: 'error',
});

// One key per work order, whatever form its id arrives in (number, "56395", "56395.0").
export const woSyncKey = workOrderId => {
  if (workOrderId === undefined || workOrderId === null || workOrderId === '') return null;
  const n = Math.trunc(Number(workOrderId));
  return Number.isFinite(n) ? String(n) : String(workOrderId);
};

export const useWoStatusSyncStore = create(set => ({
  byWorkOrder: {},
  setSync: (workOrderId, state, message = '') => {
    const key = woSyncKey(workOrderId);
    if (!key) return;
    set(s => ({ byWorkOrder: { ...s.byWorkOrder, [key]: { state, message: message || '' } } }));
  },
  clear: () => set({ byWorkOrder: {} }),
}));

export const setWoStatusSync = (workOrderId, state, message) =>
  useWoStatusSyncStore.getState().setSync(workOrderId, state, message);

export const useWoStatusSync = workOrderId => {
  const key = woSyncKey(workOrderId);
  return useWoStatusSyncStore(s => (key ? s.byWorkOrder[key] ?? null : null));
};

// The API's own text from a failed call (HTTP 400 { success:false, message }), or '' when there is none.
export const apiErrorMessage = err =>
  err?.response?.data?.message || err?.response?.data?.reason || err?.response?.data?.error || '';
