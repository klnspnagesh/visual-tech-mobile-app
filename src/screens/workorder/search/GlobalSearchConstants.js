import WorkOrdersIcon from '../../../assets/Images/Workorders.svg';
import ContactsIcon from '../../../assets/Images/Contacts.svg';
import CustomersIcon from '../../../assets/Images/Persons.svg';
import EquipmentIcon from '../../../assets/Images/equipment.svg';

export const SECTIONS = [
  {key: 'work_orders', label: 'Work Orders', Icon: WorkOrdersIcon},
  {key: 'contacts', label: 'Contacts', Icon: ContactsIcon},
  {key: 'customers', label: 'Customers', Icon: CustomersIcon},
  {key: 'equipment', label: 'Equipment', Icon: EquipmentIcon},
];

export const DB_TABLE = {
  work_orders: 'work_order',
  customers: 'customer',
  equipment: 'equipment',
  contacts: 'contact',
};

// Column to query/store against in the local sqlite tables.
export const DB_ID_FIELD = {
  work_orders: 'interface_number',
  customers: 'interface_number',
  equipment: 'interface_number',
  contacts: 'contact_id',
};

// Field on the API search result that holds the id/interface number value.
// For work orders the API now returns a dedicated "interface_number" field
// distinct from "work_order_id" (the real internal work order id) — it used
// to double up as the interface number before the API added this field.
// Equipment search results don't include "equipment_id" at all, only
// "interface_number" — the local equipment table's own equipment_id is a
// separate, server-assigned column that this search payload has no value for.
export const API_ID_FIELD = {
  work_orders: 'interface_number',
  customers: 'interface_number',
  equipment: 'interface_number',
  contacts: 'interface_number',
};

// Search API's "Type" value for each section, used to build the request's
// comma-joined Type param from whichever sections are active in the filter.
export const API_TYPE_FIELD = {
  work_orders: 'work_order',
  contacts: 'contact',
  customers: 'customer',
  equipment: 'equipment',
};

export const PAGE_SIZE = 5;
export const SEARCH_DEBOUNCE_DELAY = 1200;

// Singular, lowercase label used in the "downloaded — navigate?" confirm modal.
export const DOWNLOAD_SUCCESS_LABEL = {
  customers: 'customer',
  workOrders: 'work order',
  equipment: 'equipment',
};
