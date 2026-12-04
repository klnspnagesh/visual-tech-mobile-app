import {fetchRolePermissionBundleAsync} from './AuthService';
import {
  setRolePermissionBundle,
  useLoginDetailsStore,
  useRolePermissionsStore,
} from '../store/globalStore';
import Strings from '../utils/Strings';

// Reloads the user's permissions, page names and order
// (GET /api/Permissions/effective) without a re-login. Called from:
//   - the socket: a permission_version event for this sponsor (a role/user
//     grant, Page Names or Parts Card layout was saved on web)
//   - the sync that runs when the app comes back to the foreground or back
//     online (the socket is off in the background / offline, so events
//     sent then are missed)
//   - pull to refresh on the parts list
// Offline or on a failed call nothing changes: the persisted copy stands.

let inFlight = null;

/**
 * refreshRolePermissions()             - always fetch
 * refreshRolePermissions({version: 7}) - fetch only when 7 differs from the
 *                                        version the app holds
 */
export const refreshRolePermissions = async ({version} = {}) => {
  if (version != null) {
    const held = useRolePermissionsStore.getState().permissionLabelsVersion;
    if (held != null && String(held) === String(version)) return false;
  }
  // Events, resume and pull can land together: one call serves them all.
  if (inFlight) return inFlight;

  inFlight = (async () => {
    try {
      const userId = useLoginDetailsStore.getState()?.[Strings.USER_ID];
      if (!userId) return false;
      const bundle = await fetchRolePermissionBundleAsync(userId);
      if (!bundle) return false;
      setRolePermissionBundle(bundle);
      return true;
    } catch (error) {
      console.warn('[permissions] refresh failed:', error?.message);
      return false;
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
};

// A socket event: [{ tableName: 'permission_version', objects: [{ sponsor_id,
// permission_version_number }] }]. Another sponsor's event is ignored.
export const handlePermissionVersionEvent = async data => {
  const obj = data?.[0]?.objects?.[0];
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  if (!obj || (sponsorId && Number(obj.sponsor_id) !== Number(sponsorId))) return false;
  return refreshRolePermissions({version: obj.permission_version_number});
};
