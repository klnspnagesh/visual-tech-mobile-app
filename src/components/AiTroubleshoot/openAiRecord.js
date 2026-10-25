// Opens a record the AI assistant linked to: a work order (optionally on its
// Workflows tab), a piece of equipment or a customer. Straight to the record's
// screen when it is already on this device, with the same params the app's own
// lists use. A work order that is not on the device yet is downloaded first
// (services/WorkOrderDownload, the same download Global Search runs) and then
// opened. Global search, filled in with the record, is only the fallback:
// offline, or when the work order has several assignments and none is the
// user's, so they pick one there.

import db from '../../sqlDatabase/SqliteMainDb';
import Strings from '../../utils/Strings';
import {
  GLOBALSEARCH,
  TOP_TABS_NAVIGATION,
  TOP_CUST_TABS_NAVIGATION,
} from '../../utils/constants';
import { getRolePermission } from '../../utils/rolePermissions';
import { useAuthStore, useLoginDetailsStore } from '../../store/globalStore';
import { useWorkOrderListStore } from '../../screens/workorder/Store/WorkOrderListStore';
import { getReadOnlyParams } from '../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import InternetConnectionCheck from '../molecules/InternetConnectionCheck';
import {
  downloadWorkOrder,
  findWorkOrderOnServer,
  parseWorkOrderAssignments,
  pickOwnAssignment,
} from '../../services/WorkOrderDownload';

const FROM_SCREEN = 'ai_assistant';
const sameId = (a, b) => a != null && b != null && String(Math.trunc(Number(a))) === String(Math.trunc(Number(b)));

const firstRow = (sql, params) =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        sql,
        params,
        (_tx, res) => resolve(res.rows.length ? res.rows.item(0) : null),
        () => resolve(null),
      );
    });
  });

const openSearch = (link, navigation) => {
  if (!link?.search) return false;
  navigation.navigate(GLOBALSEARCH, { initialSearch: link.search, from_screen: FROM_SCREEN });
  return true;
};

const openWorkOrder = async (link, navigation, subscribedPackages, onWorkflows, onStatus) => {
  if (!getRolePermission('workOrders.details.view')) return false;
  const store = useWorkOrderListStore.getState();
  const assignmentId = Object.keys(store.assignments || {}).find(aid =>
    sameId(store.assignments[aid]?.woId, link.id),
  );
  if (!assignmentId) return downloadAndOpenWorkOrder(link, navigation, onWorkflows, onStatus);

  const item = store.workOrdersById[assignmentId] || {};
  const customer = store.customersById[store.assignments[assignmentId]?.customerId] || {};
  let readOnlyParams = {};
  try {
    readOnlyParams = await getReadOnlyParams(subscribedPackages, assignmentId, item.id ?? link.id);
  } catch {}
  navigation.navigate(TOP_TABS_NAVIGATION, {
    sono: item.id ?? link.id,
    interfacenumber: item.interfacenumber,
    custNo: customer?.id,
    customerName: customer?.name,
    customerDesc: customer?.description || '',
    woId: item.id ?? link.id,
    custId: customer?.id,
    woObject: item,
    woName: item.name || '',
    assignmentId,
    screen: onWorkflows ? Strings.WORKFLOW : Strings.DETAILS,
    workorderPreferences: useAuthStore.getState()?.preferences?.work_order,
    from_screen: FROM_SCREEN,
    ...readOnlyParams,
  });
  return true;
};

// Not on this device yet: find it on the server, download it for the user's
// assignment and open it. Falls back to global search (which can ask which
// assignment) when that cannot be done here.
const downloadAndOpenWorkOrder = async (link, navigation, onWorkflows, onStatus) => {
  try {
    if (!(await InternetConnectionCheck())) return openSearch(link, navigation);
    onStatus?.(Strings.AI_FINDING_WORK_ORDER);
    const item = await findWorkOrderOnServer({ search: link.search, workOrderId: link.id });
    if (!item) return openSearch(link, navigation);
    const assignment = pickOwnAssignment(parseWorkOrderAssignments(item));
    if (!assignment) return openSearch(link, navigation);
    onStatus?.(Strings.AI_DOWNLOADING_WORK_ORDER);
    const result = await downloadWorkOrder(item, assignment, FROM_SCREEN);
    if (!result) return openSearch(link, navigation);
    navigation.navigate(TOP_TABS_NAVIGATION, {
      ...result.navParams,
      ...(onWorkflows ? { screen: Strings.WORKFLOW } : {}),
    });
    return true;
  } catch (error) {
    console.error('[openAiRecord] download failed:', error);
    return openSearch(link, navigation);
  }
};

const openEquipment = async (link, navigation) => {
  if (!getRolePermission('equipment.details.view')) return false;
  const row = link.id
    ? await firstRow('SELECT * FROM equipment WHERE equipment_id = ? LIMIT 1', [link.id])
    : null;
  if (!row) return openSearch(link, navigation);
  navigation.navigate(Strings.TOP_EQUIP_TABS_NAVIGATION, {
    equipmentName: row.equipment_type,
    equipmentId: row.equipment_id,
    id: useLoginDetailsStore.getState()?.[Strings.EMPID],
    equipObj: row,
    editable: false,
    interfacenumber: row.interface_number,
    screen: Strings.EQUIPMENT_INFO,
    from_screen: FROM_SCREEN,
  });
  return true;
};

const openCustomer = async (link, navigation) => {
  if (!getRolePermission('customers.details.view')) return false;
  const row = link.id
    ? await firstRow('SELECT customer_id, interface_number FROM customer WHERE customer_id = ? LIMIT 1', [link.id])
    : null;
  if (!row) return openSearch(link, navigation);
  navigation.navigate(TOP_CUST_TABS_NAVIGATION, {
    screen: 'INFO_CUSTOMER',
    custItem: row.customer_id,
    custName: link.label ?? '',
    interfacenumber: row.interface_number,
    from_screen: FROM_SCREEN,
  });
  return true;
};

// options.onStatus(text) reports progress while a work order is found and
// downloaded, so the caller can keep the chat up and say what is happening.
const openAiRecord = async (link, navigation, subscribedPackages, { onStatus } = {}) => {
  if (!link || !navigation?.navigate) return false;
  switch (link.type) {
    case 'workflow':
      return openWorkOrder(link, navigation, subscribedPackages, true, onStatus);
    case 'work_order':
      return openWorkOrder(link, navigation, subscribedPackages, false, onStatus);
    case 'equipment':
      return openEquipment(link, navigation);
    case 'customer':
      return openCustomer(link, navigation);
    default:
      return openSearch(link, navigation);
  }
};

export default openAiRecord;
