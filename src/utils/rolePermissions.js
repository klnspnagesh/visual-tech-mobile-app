import { useRolePermissionsStore } from '../store/globalStore';

/**
 * Retrieves a role permission value by dot-notation key.
 *
 * @param {string} key - Dot-separated path into the permissions object.
 *   Examples:
 *     'workOrders.details.edit'           → true / false
 *     'workOrders.details.tabs.workflows' → object with view, timer, create, …
 *     'customers.list.view'               → true / false
 *
 * @returns {*} The value at the given path, or undefined if the path does not exist.
 */
export const getRolePermission = (key) => {
  const permissions = useRolePermissionsStore.getState().rolePermissions;
  if (!key || !permissions) return undefined;

  const result = key.split('.').reduce((node, segment) => {
    if (node === null || node === undefined) return undefined;
    return node[segment];
  }, permissions);

  // console.log(`[rolePermissions] key="${key}" →`, result);
  return result;
};
