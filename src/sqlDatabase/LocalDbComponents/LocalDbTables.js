import db from '../SqliteMainDb';
import { TransactionTable_Values } from '../../utils/constants';

const withThumbnail = item => ({
  ...item,
  thumbnail: item.thumbnail_url || item.original_path_url || item.path_url,
});

// Tables listed under Logs > All Tables. Rows are read when a table is opened or
// exported, not when Logs opens, so a big table (parts) doesn't slow the screen down.
// exportKey is the table's key in the downloaded logs_data.txt.
export const LOCAL_DB_TABLES = [
  {
    id: 1,
    title: 'Work Order',
    queryKey: 'SELECT_Work_order',
    exportKey: 'Work_orders',
  },
  { id: 2, title: 'Tags', queryKey: 'SELECT_Tag', exportKey: 'Tags' },
  {
    id: 3,
    title: 'Equipment',
    queryKey: 'SELECT_Equipment',
    exportKey: 'Equipments',
  },
  {
    id: 4,
    title: 'Customer',
    queryKey: 'SELECT_Customer',
    exportKey: 'Customers',
  },
  {
    id: 5,
    title: 'Attachment',
    queryKey: 'SELECT_Attachment',
    exportKey: 'Attachments',
    processRow: withThumbnail,
  },
  { id: 6, title: 'Note', queryKey: 'SELECT_Notes', exportKey: 'Notes' },
  {
    id: 7,
    title: 'Technician',
    queryKey: 'SELECT_Technician',
    exportKey: 'Technicians',
  },
  {
    id: 8,
    title: 'Work Order Workflow',
    queryKey: 'SELECT_Work_order_workflow',
    exportKey: 'Workorder_workflow',
  },
  {
    id: 9,
    title: 'Work Order Step',
    queryKey: 'SELECT_Work_order_step',
    exportKey: 'work_order_step',
  },
  {
    id: 10,
    title: 'Workflow',
    queryKey: 'SELECT_Work_Flows',
    exportKey: 'work_Flows',
  },
  {
    id: 11,
    title: 'Workflow Step Choice',
    queryKey: 'SELECT_Workflow_step_choice',
    exportKey: 'workflow_step_choice',
  },
  {
    id: 12,
    title: 'Workflow Step Table',
    queryKey: 'SELECT_Workflow_step',
    exportKey: 'workflow_step',
  },
  {
    id: 13,
    title: 'Sponsor',
    queryKey: 'SELECT_Sponsor',
    exportKey: 'sponsor',
  },
  {
    id: 14,
    title: 'Contact',
    queryKey: 'SELECT_Contact',
    exportKey: 'Contact',
  },
  {
    id: 15,
    title: 'WorkOrder Equipment',
    queryKey: 'SELECT_Work_order_equipment',
    exportKey: 'Work_order_equipment',
  },
  { id: 16,
    title: 'UUID',
    queryKey: 'SELECT_UUID',
    exportKey: 'UUID' },
  {
    id: 17,
    title: 'assignment',
    queryKey: 'SELECT_Assignment',
    exportKey: 'Assignment',
  },
  {
    id: 18,
    title: 'manufacturer',
    queryKey: 'SELECT_MANUFACTURER',
    exportKey: 'manufacturer',
  },
  {
    id: 19,
    title: 'Equipment Type',
    queryKey: 'SELECT_EQUIPMENT_TYPE',
    exportKey: 'equipment_type',
  },
  {
    id: 20,
    title: 'Division',
    queryKey: 'SELECT_DIVISION',
    exportKey: 'division',
  },
  {
    id: 21,
    title: 'Work Order Type',
    queryKey: 'SELECT_WORK_ORDER_TYPE',
    exportKey: 'work_order_type',
  },
  {
    id: 22,
    title: 'master_Form',
    queryKey: 'SELECT_MASTER_FORM',
    exportKey: 'master_form',
  },
  {
    id: 23,
    title: 'call Type',
    queryKey: 'SELECT_CALLTYPE',
    exportKey: 'calltype',
  },
  { id: 24,
    title: 'browse',
    queryKey: 'SELECT_BROWSE',
    exportKey: 'browse'
  },
  { id: 25,
    title: 'reason',
    queryKey: 'SELECT_REASON',
    exportKey: 'reason'
  },
  {
    id: 26,
    title: 'Recent View',
    queryKey: 'SELECT_RECENTVIEW',
    exportKey: 'recent_view',
  },
  { id: 27, title: 'status', queryKey: 'SELECT_STATUS', exportKey: 'status' },
  { id: 28, title: 'user', queryKey: 'SELECT_USER', exportKey: 'user' },
  {
    id: 29,
    title: 'master_Field',
    queryKey: 'SELECT_MASTERFIELD',
    exportKey: 'master_field',
  },
  {
    id: 30,
    title: 'sponsor_maintenance',
    queryKey: 'SELECT_SPONSORMAINTENANCE',
    exportKey: 'sponsor_maintenance',
  },
  {
    id: 31,
    title: 'AI Alias',
    queryKey: 'SELECT_AI_ALIAS',
    exportKey: 'AI_Alias',
  },
  {
    id: 32,
    title: 'Estimate',
    queryKey: 'SELECT_ESTIMATE',
    exportKey: 'estimate',
  },
  {
    id: 33,
    title: 'Estimate Equipment',
    queryKey: 'SELECT_ESTIMATE_EQUIPMENT',
    exportKey: 'estimate_equipment',
  },
  {
    id: 34,
    title: 'Estimate Workflow',
    queryKey: 'SELECT_ESTIMATE_WORKFLOW',
    exportKey: 'estimate_workflow',
  },
  {
    id: 35,
    title: 'Estimate Workflow Step',
    queryKey: 'SELECT_ESTIMATE_WORKFLOW_STEP',
    exportKey: 'estimate_workflow_step',
  },
  {
    id: 36,
    title: 'Proposal',
    queryKey: 'SELECT_PROPOSAL',
    exportKey: 'proposal',
  },
  {
    id: 37,
    title: 'Activity Line',
    queryKey: 'SELECT_ACTIVITY_LINE',
    exportKey: 'activity_line',
  },
  {
    id: 38,
    title: 'Timesheet',
    queryKey: 'SELECT_TIMESHEET',
    exportKey: 'timesheet',
  },
  {
    id: 39,
    title: 'Attachment Link',
    queryKey: 'SELECT_ATTACHMENT_LINK',
    exportKey: 'attachment_link',
  },
  {
    id: 40,
    title: 'Link Relation',
    queryKey: 'SELECT_LINK_RELATION',
    exportKey: 'link_relation',
  },
  {
    id: 41,
    title: 'Workflow Folder',
    queryKey: 'SELECT_WORKFLOW_FOLDER',
    exportKey: 'workflow_folder',
  },
  {
    id: 42,
    title: 'Tag Maintenance',
    queryKey: 'SELECT_TAG_MAINTENANCE',
    exportKey: 'tag_maintenance',
  },
  { id: 43, title: 'Parts', queryKey: 'SELECT_PARTS', exportKey: 'parts' },
];

// The download also carries Transactions, which Logs shows in its own tab.
export const EXPORT_TABLES = [
  { queryKey: 'SELECT_Transactions', exportKey: 'Transactions' },
  ...LOCAL_DB_TABLES,
];

export const findLocalDbTable = id =>
  LOCAL_DB_TABLES.find(table => table.id === id);

// Resolves [] when the table doesn't exist on this device (e.g. no estimates module).
export const fetchLocalTableRows = ({ queryKey, processRow }) =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        TransactionTable_Values[queryKey],
        [],
        (_tx, res) => {
          const rows = [];
          for (let i = 0; i < res.rows.length; ++i) {
            const item = res.rows.item(i);
            rows.push(processRow ? processRow(item) : item);
          }
          resolve(rows);
        },
        () => {
          resolve([]);
          return false;
        },
      );
    });
  });
