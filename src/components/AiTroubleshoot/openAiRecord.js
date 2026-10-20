// Opens a record the AI assistant linked to: a work order (optionally on its
// Workflows tab), a piece of equipment or a customer. Straight to the record's
// screen when it is already on this device, with the same params the app's own
// lists use; otherwise through global search filled in with it, which
// downloads it and applies the search screen's checks.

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

const openWorkOrder = async (link, navigation, subscribedPackages, onWorkflows) => {
  if (!getRolePermission('workOrders.details.view')) return false;
  const store = useWorkOrderListStore.getState();
  const assignmentId = Object.keys(store.assignments || {}).find(aid =>
    sameId(store.assignments[aid]?.woId, link.id),
  );
  if (!assignmentId) return openSearch(link, navigation);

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

const openAiRecord = async (link, navigation, subscribedPackages) => {
  if (!link || !navigation?.navigate) return false;
  switch (link.type) {
    case 'workflow':
      return openWorkOrder(link, navigation, subscribedPackages, true);
    case 'work_order':
      return openWorkOrder(link, navigation, subscribedPackages, false);
    case 'equipment':
      return openEquipment(link, navigation);
    case 'customer':
      return openCustomer(link, navigation);
    default:
      return openSearch(link, navigation);
  }
};

export default openAiRecord;
