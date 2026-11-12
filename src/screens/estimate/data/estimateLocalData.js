import {
  fetchEstimateById,
  fetchEstimates,
  localdbEstimates,
  upsertEstimate,
} from '../../../sqlDatabase/LocalDbComponents/DbEstimate';
import useEstimateStore from '../store/useEstimateStore';
import {getRolePermission} from '../../../utils/rolePermissions';

// Roles without estimates.view get no estimates: nothing is downloaded at login and the
// work order list shows none (even if rows from an earlier login are still on the device).
const canViewEstimates = () => getRolePermission('estimates.view');

// Longest the work order list waits for the login estimate download, so a
// slow API never hides the work orders.
const SYNC_WAIT_MS = 8000;

let pendingSync = null;

/**
 * Login download (GET /GetEstimates/TechData -> estimate tables), then the list.
 * Skipped for roles without estimates.view.
 */
export const syncEstimatesFromServer = () => {
  if (!canViewEstimates()) {
    useEstimateStore.getState().setEstimates([]);
    return Promise.resolve();
  }
  pendingSync = localdbEstimates()
    .then(refreshEstimatesFromDb)
    .finally(() => {
      pendingSync = null;
    });
  return pendingSync;
};

/**
 * For the work order list's first load: estimates in the store before the
 * list shows, so both card types render together. Waits for a login download
 * still running (up to SYNC_WAIT_MS), else reads the local table. Never throws.
 */
export const loadEstimatesForList = async () => {
  if (pendingSync) {
    await Promise.race([
      pendingSync.catch(() => null),
      new Promise(resolve => setTimeout(resolve, SYNC_WAIT_MS)),
    ]);
  }
  await refreshEstimatesFromDb();
};

/** Reload the store from the local estimate table (empty for roles without estimates.view). */
export const refreshEstimatesFromDb = async () => {
  if (!canViewEstimates()) {
    useEstimateStore.getState().setEstimates([]);
    return;
  }
  try {
    const rows = await fetchEstimates();
    useEstimateStore.getState().setEstimates(rows);
  } catch (error) {
    console.error('Error loading estimates from local DB:', error);
  }
};

/**
 * Persist an estimate returned by the API (create / edit / download) and put
 * the stored row into the store, so every screen shows the same shape.
 */
export const storeServerEstimate = async serverEstimate => {
  await upsertEstimate(serverEstimate);
  const row = await fetchEstimateById(serverEstimate?.estimate_id);
  if (row) {
    useEstimateStore.getState().upsertEstimate(row);
  }
  return row;
};
