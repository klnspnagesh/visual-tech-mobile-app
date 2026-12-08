import { useRolePermissionsStore } from '../store/globalStore';
import { workflowPermission } from '../screens/workflow/WorkflowParent';

const readPermission = (permissions, key) => {
  if (!key || !permissions) return false;

  const result = key.split('.').reduce((node, segment) => {
    if (node === null || node === undefined) return undefined;
    return node[segment];
  }, permissions);

  return Boolean(result);
};

/**
 * Retrieves a role permission value by dot-notation key.
 *
 * @param {string} key - Dot-separated path into the permissions object.
 *   Examples:
 *     'workOrders.details.edit'                → true / false
 *     'workOrders.details.tabs.workflows.view' → true / false
 *     'customers.list.view'                    → true / false
 *
 *   Always address the leaf flag. A path that stops on a group - say
 *   'workOrders.details.tabs.workflows' - is truthy merely because the group
 *   object exists, regardless of the flags inside it.
 *
 * @returns {boolean} Whether the permission at the given path is granted.
 */
export const getRolePermission = (key) =>
  readPermission(useRolePermissionsStore.getState().rolePermissions, key);

/**
 * Reactive counterpart to getRolePermission. Subscribes the caller to the
 * permissions store, so a component re-renders when permissions arrive.
 * Needed wherever layout is derived from permissions: the store is persisted,
 * and the post-login fetch (and, on the first launch after an update, the
 * rehydration from storage) land after the first paint, so a plain getState()
 * read would stay stuck on the empty pre-load value.
 */
export const useRolePermission = (key) =>
  useRolePermissionsStore(state => readPermission(state.rolePermissions, key));

/**
 * Like useRolePermission, but for features every user gets unless a role turns
 * them off: granted when the key is missing, denied only when it is set to false.
 */
export const useRolePermissionUnlessDenied = (key) =>
  useRolePermissionsStore(state => {
    const value = key?.split('.').reduce((node, segment) => node?.[segment], state.rolePermissions);
    return value === undefined || value === null || Boolean(value);
  });

/**
 * False until permissions have been rehydrated from storage or fetched. Gate
 * permission-driven layout on this so the empty pre-load state is not shown to
 * the user as "everything denied".
 */
export const useRolePermissionsReady = () =>
  useRolePermissionsStore(state => state.rolePermissionsLoaded);

/**
 * For flags that default to granted: true unless the leaf is explicitly
 * false, so a key the server doesn't send yet still allows the feature.
 * False until permissions have loaded, so a denied user never sees it flash.
 */
export const useRolePermissionNotDenied = (key) =>
  useRolePermissionsStore(state => {
    if (!state.rolePermissionsLoaded) return false;
    const value = key.split('.').reduce(
      (node, segment) => (node === null || node === undefined ? undefined : node[segment]),
      state.rolePermissions,
    );
    return value !== false;
  });

export const getIsManualWorkflow = () => {
  const canUseManualWorkflow = getRolePermission(workflowPermission('Manual'));
  const canUseAutomationWorkflow = getRolePermission(workflowPermission('Automation'));

  if (canUseManualWorkflow === canUseAutomationWorkflow) return true;
  return !!canUseManualWorkflow;
};
