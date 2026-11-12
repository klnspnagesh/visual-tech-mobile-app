import {useWorkOrderListStore} from '../../Store/WorkOrderListStore';
import {useAuthStore} from '../../../../store/globalStore';
import {getReadOnlyParams} from './WorkOrderUtils';

// Opening a work order that's already in the list store straight from it, like WoCard does,
// instead of re-downloading it from the API and re-writing the store.

// API ids and store keys can be spelled differently ('401678.0' on Android vs 401678).
const normalizeIdKey = value =>
  value === null || value === undefined || value === '' ? null : String(value).replace(/\.0+$/, '');

// '0' is the "no interface number" placeholder, so it never identifies a work order.
const toMatchKey = value => {
  const key = normalizeIdKey(value);
  return key && key !== '0' ? key : null;
};

// Store key (assignment id) of a fully downloaded copy of an API work order row, or null.
// The row's work_order_id can be the device's interface_number (see fetchLocalWorkOrderAndAssignment),
// so the row's numbers are matched against both of the stored work order's numbers.
export const findStoredAssignmentKey = item => {
  const {assignments, workOrdersById} = useWorkOrderListStore.getState();
  const storedKeys = Object.keys(assignments ?? {}).filter(
    key => !workOrdersById?.[key]?.isRemotePreview,
  );

  const rowAssignmentIds = new Set(
    (Array.isArray(item?.assignments) ? item.assignments : [])
      .map(a => normalizeIdKey(a?.assignment_id))
      .filter(Boolean),
  );
  const assignmentMatch = storedKeys.find(key => rowAssignmentIds.has(normalizeIdKey(key)));
  if (assignmentMatch) {
    return assignmentMatch;
  }

  const rowNumbers = new Set([item?.work_order_id, item?.interface_number].map(toMatchKey).filter(Boolean));
  const woMatch = storedKeys.find(key => {
    const storedWo = workOrdersById?.[key] ?? {};
    return [assignments[key]?.woId, storedWo?.id, storedWo?.interfacenumber, storedWo?.interface_number]
      .map(toMatchKey)
      .some(n => n && rowNumbers.has(n));
  });
  return woMatch ?? null;
};

// The TopTabsNavigation params WoCard's navigateTo passes for a stored work order.
export const buildStoredWorkOrderParams = async (assignmentKey, subscribedPackages) => {
  const {workOrdersById, assignments, customersById} = useWorkOrderListStore.getState();
  const woObject = workOrdersById[assignmentKey];
  const customer = customersById[assignments[assignmentKey]?.customerId];
  const {id, interfacenumber, name, attachments} = woObject || {};

  let readOnlyParams = {};
  try {
    readOnlyParams = await getReadOnlyParams(subscribedPackages, assignmentKey, id);
  } catch (e) {
    console.error('getReadOnlyParams failed, navigating without readOnly check:', e);
  }

  return {
    sono: id,
    interfacenumber,
    custNo: customer?.id,
    customerName: customer?.name,
    customerDesc: customer?.description || '',
    woId: id,
    custId: customer?.id,
    attachment: attachments,
    woObject,
    woName: name || '',
    assignmentId: assignmentKey,
    workorderPreferences: useAuthStore.getState().preferences?.work_order,
    isRemoveAssignment: false,
    ...readOnlyParams,
  };
};
