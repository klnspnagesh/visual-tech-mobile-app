// Which local tables and columns the AI assistant may read, for this user.
//
// The schema comes from the server at login, so tables are matched by name
// (lower case). A table not listed in TABLE_VIEW_PERMISSION is readable with
// the assistant's own data permission alone; a listed one also needs the
// permission that guards the same data on its screen. HIDDEN_* never reach the
// AI at all, whatever the role.

import { getRolePermission } from '../../../utils/rolePermissions';
import { useRolePermissionsStore } from '../../../store/globalStore';

// Turns local data access for the assistant on or off.
export const AI_DATA_PERMISSION = 'aiAssistant.chat';

// Credentials, the sync queue's raw API payloads, and internal bookkeeping.
const HIDDEN_TABLES = new Set([
  'user',
  'users',
  'transactions',
  'uuid',
  'sponsor',
  'sponsor_maintenance',
  'ai_alias',
  'android_metadata',
  'sqlite_sequence',
]);

// Never sent, in any table.
const HIDDEN_COLUMNS = new Set([
  'password',
  'passcode',
  'token',
  'access_token',
  'refresh_token',
  'secret',
  'secret_key',
  'api_key',
  'auth_key',
  // Note author details as stored JSON (ids, e-mail); the note itself is fine.
  'userdetails',
]);

const TABLE_VIEW_PERMISSION = {
  work_order: 'workOrders.details.view',
  assignment: 'workOrders.details.view',
  note: 'workOrders.details.notes.view',
  customer: 'customers.details.view',
  contact: 'customers.details.view',
  equipment: 'equipment.details.view',
  work_order_equipment: 'equipment.details.view',
  work_flows: 'workOrders.details.tabs.workflows.view',
  workflow_step: 'workOrders.details.tabs.workflows.view',
  workflow_step_choice: 'workOrders.details.tabs.workflows.view',
  workflow_folder: 'workOrders.details.tabs.workflows.view',
  work_order_workflow: 'workOrders.details.tabs.workflows.view',
  work_order_workflow_step: 'workOrders.details.tabs.workflows.view',
  attachment: 'workOrders.details.tabs.mediaCenter.view',
  attachment_link: 'workOrders.details.tabs.mediaCenter.view',
  parts: 'parts.list.view',
  registry_cart: 'parts.list.view',
  registry_cart_snapshot: 'parts.list.view',
};

// Columns with their own field permission on the details screens (the same
// keys those screens check).
const COLUMN_VIEW_PERMISSION = {
  work_order: {
    description: 'workOrders.details.fields.description.view',
    reason: 'workOrders.details.fields.reason.view',
    work_comment: 'workOrders.details.fields.work_comment.view',
    bill_comment: 'workOrders.details.fields.bill_comment.view',
    call_type_code: 'workOrders.details.fields.call_type_code.view',
    work_order_type: 'workOrders.details.fields.work_order_type.view',
    work_order_date: 'workOrders.details.fields.work_order_date.view',
    email_id: 'workOrders.details.fields.email_id.view',
    technician_code: 'workOrders.details.fields.technician_code.view',
  },
  equipment: {
    serial_number: 'equipment.details.fields.serial_number.view',
    model_number: 'equipment.details.fields.model_number.view',
    manufacturer_code: 'equipment.details.fields.manufacturer_code.view',
    location: 'equipment.details.fields.location.view',
    note: 'equipment.details.fields.note.view',
    install_date: 'equipment.details.fields.install_date.view',
    warranty_date: 'equipment.details.fields.warranty_date.view',
    equipment_type: 'equipment.details.fields.equipment_type.view',
  },
  customer: {
    name: 'customers.details.fields.name.view',
    email: 'customers.details.fields.email.view',
    telephone: 'customers.details.fields.telephone.view',
    address: 'customers.details.fields.address.view',
  },
};

// The device holds only this technician's own records, so either of the AI's
// data accesses (aiAssistant.dataAccess.technician / .sponsor) reaches them;
// with neither, the AI reads only the record on screen. A role saved before
// dataAccess existed counts as technician, as it does on the server.
export const canQueryLocalData = () => {
  if (!getRolePermission(AI_DATA_PERMISSION)) return false;
  const dataAccess = useRolePermissionsStore.getState().rolePermissions?.aiAssistant?.dataAccess;
  if (!dataAccess || typeof dataAccess !== 'object') return true;
  return (
    getRolePermission('aiAssistant.dataAccess.technician') || getRolePermission('aiAssistant.dataAccess.sponsor')
  );
};

export const isTableHidden = table => HIDDEN_TABLES.has(String(table).toLowerCase());

export const isColumnHidden = column => HIDDEN_COLUMNS.has(String(column).toLowerCase());

export const canViewTable = table => {
  const key = TABLE_VIEW_PERMISSION[String(table).toLowerCase()];
  return canQueryLocalData() && (!key || getRolePermission(key));
};

// Lower-case names of the columns of `table` this user may not see.
export const deniedColumnsFor = table => {
  const fields = COLUMN_VIEW_PERMISSION[String(table).toLowerCase()] || {};
  return new Set(
    Object.entries(fields)
      .filter(([, key]) => !getRolePermission(key))
      .map(([column]) => column),
  );
};
