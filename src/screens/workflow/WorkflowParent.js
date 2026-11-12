/**
 * What the shared Workflows screen (WorkFlow.js and everything it renders) is
 * running against: a work order or an estimate.
 *
 * The estimate tables on the device (estimate_workflow, estimate_workflow_step,
 * estimate_equipment) have the SAME columns as their work order twins
 * (work_order_workflow_id, work_order_id, work_order_workflow_step_id, ...;
 * work_order_id holds the estimate_id). The estimate download / save responses
 * are mapped to those columns (toLocalEstimateTables), so the workflow SQL only
 * swaps table names (workflowSql) and the reference types for notes, tags,
 * attachments and memory board come from the parent (referenceTypes).
 *
 * Which parent applies:
 *  - DB / API helpers take an optional `parent` argument. Background code
 *    (socket handlers, the transaction uploader, login sync) passes
 *    WORK_ORDER_PARENT explicitly, so it never touches estimate tables.
 *  - Anything else falls back to the ACTIVE parent: the one the mounted
 *    Workflows screen set (setActiveWorkflowParent). It is the work order
 *    parent unless an estimate's Workflows tab is open.
 *
 * Estimate changes are online only: the helpers send them to
 * POST /VTSWorkOrders/Estimate/{table}/Save (EstimateWorkflowSync) and never
 * queue a Transactions row (the uploader only knows work order endpoints).
 */
import {notesTagsTypes} from '../../utils/constants';

export const WORK_ORDER_PARENT = Object.freeze({
  kind: 'work_order',
  // role permission keys for the Workflows screen: <prefix>.view, .create, .memoryBoard.create, ...
  permissionPrefix: 'workOrders.details.tabs.workflows',
  mediaPermissionPrefix: 'workOrders.details.tabs.mediaCenter',
  tables: Object.freeze({
    workflow: 'work_order_workflow',
    step: 'work_order_workflow_step',
    equipment: 'work_order_equipment',
  }),
  referenceTypes: Object.freeze({
    parent: notesTagsTypes.work_order, // 100
    workflow: notesTagsTypes.work_order_work_flow, // 101
    step: notesTagsTypes.work_order_step, // 102
  }),
  // Work order only behaviour the estimate screen hides
  features: Object.freeze({
    timer: true, // activity lines / labour timer on workflows
    status: true, // work order / assignment status changes, signature gate
    forms: true, // Complete Form / checkout PDF steps
    parts: true, // Add Parts / Collect Payment / Warranty steps (ERP work order)
    automation: true, // automation workflows started from a step answer
  }),
});

export const ESTIMATE_PARENT = Object.freeze({
  kind: 'estimate',
  // same sub-keys as the work order screen, granted separately (2.36.0 _seed_perm_estimate_tabs.sql)
  permissionPrefix: 'estimates.details.tabs.workflows',
  mediaPermissionPrefix: 'estimates.details.tabs.mediaCenter',
  tables: Object.freeze({
    workflow: 'estimate_workflow',
    step: 'estimate_workflow_step',
    equipment: 'estimate_equipment',
  }),
  referenceTypes: Object.freeze({
    parent: notesTagsTypes.estimate, // 110
    workflow: notesTagsTypes.estimate_workflow, // 112
    step: notesTagsTypes.estimate_workflow_step, // 113
  }),
  features: Object.freeze({
    timer: false,
    status: false,
    forms: false,
    parts: false,
    automation: false,
  }),
});

let activeParent = WORK_ORDER_PARENT;
// Which screen set it (useWorkflowParentClaim): only that screen may hand it back
let activeOwner = null;

/**
 * Make the given parent active. owner: the claiming screen's token; releaseWorkflowParent(owner)
 * resets to the work order parent only if that screen is still the owner.
 */
export const setActiveWorkflowParent = (parent, owner = null) => {
  activeParent = parent || WORK_ORDER_PARENT;
  activeOwner = owner;
};

export const releaseWorkflowParent = owner => {
  if (owner !== null && activeOwner === owner) {
    activeParent = WORK_ORDER_PARENT;
    activeOwner = null;
  }
};

export const getActiveWorkflowOwner = () => activeOwner;

export const getActiveWorkflowParent = () => activeParent;

const isParent = value =>
  value === WORK_ORDER_PARENT ||
  value === ESTIMATE_PARENT ||
  Boolean(value && typeof value === 'object' && value.kind && value.tables);

/**
 * The parent a helper should use: the one passed in, else the active one.
 * Anything that is not a parent object is ignored: some existing callers pass
 * extra arguments (a uuid, a flag) where `parent` now sits.
 */
export const resolveWorkflowParent = parent => (isParent(parent) ? parent : activeParent);

export const isEstimateParent = parent => resolveWorkflowParent(parent).kind === 'estimate';

export const workflowFeature = (feature, parent) =>
  Boolean(resolveWorkflowParent(parent).features[feature]);

/**
 * The role permission key for a Workflows screen action, e.g. workflowPermission('tags.create')
 * -> 'workOrders.details.tabs.workflows.tags.create' or 'estimates.details.tabs.workflows.tags.create'.
 */
export const workflowPermission = (suffix, parent) =>
  `${resolveWorkflowParent(parent).permissionPrefix}.${suffix}`;

/** The role permission key for a Media tab action, e.g. mediaPermission('delete'). */
export const mediaPermission = (suffix, parent) =>
  `${resolveWorkflowParent(parent).mediaPermissionPrefix}.${suffix}`;

/** Reference types (parent / workflow / step) for notes, tags, attachments, memory board. */
export const workflowReferenceTypes = parent => resolveWorkflowParent(parent).referenceTypes;

const TABLE_PATTERNS = [
  // longest first: work_order_workflow is a prefix of work_order_workflow_step
  ['step', /\bwork_order_workflow_step\b/g],
  ['workflow', /\bwork_order_workflow\b/g],
  ['equipment', /\bwork_order_equipment\b/g],
];

/**
 * The work order workflow SQL with its table names swapped for the parent's.
 * Only whole table names change: columns such as work_order_workflow_id or
 * work_order_id stay (the estimate tables use the same column names).
 */
export const workflowSql = (sql, parent) => {
  const {tables, kind} = resolveWorkflowParent(parent);
  if (kind === WORK_ORDER_PARENT.kind) {
    return sql;
  }
  return TABLE_PATTERNS.reduce((out, [key, pattern]) => out.replace(pattern, tables[key]), sql);
};

const wrapTx = (tx, parent) => ({
  executeSql: (sql, params, onSuccess, onError) =>
    tx.executeSql(
      workflowSql(sql, parent),
      params,
      onSuccess && ((innerTx, result) => onSuccess(wrapTx(innerTx, parent), result)),
      onError && ((innerTx, error) => onError(wrapTx(innerTx, parent), error)),
    ),
});

/**
 * A stand-in for the SQLite db object (transaction / readTransaction) whose
 * statements run through workflowSql. The parent is fixed when the transaction
 * starts, so one transaction never mixes work order and estimate tables.
 * parent: pass one to pin it (background code passes WORK_ORDER_PARENT);
 * leave it out to follow the active Workflows screen.
 */
export const workflowDb = (baseDb, parent) => ({
  transaction: (fn, onError, onSuccess) => {
    const pinned = resolveWorkflowParent(parent);
    return baseDb.transaction(tx => fn(wrapTx(tx, pinned)), onError, onSuccess);
  },
  readTransaction: (fn, onError, onSuccess) => {
    const pinned = resolveWorkflowParent(parent);
    return (baseDb.readTransaction ?? baseDb.transaction).call(
      baseDb,
      tx => fn(wrapTx(tx, pinned)),
      onError,
      onSuccess,
    );
  },
});

// Server (estimate_*) keys -> the work-order-shaped columns of the device tables
const ESTIMATE_KEY_MAP = {
  estimate_workflow: {
    estimate_workflow_id: 'work_order_workflow_id',
    estimate_id: 'work_order_id',
  },
  estimate_workflow_step: {
    estimate_workflow_step_id: 'work_order_workflow_step_id',
    estimate_workflow_id: 'work_order_workflow_id',
    estimate_id: 'work_order_id',
  },
  estimate_equipment: {
    estimate_id: 'work_order_id',
  },
};

const renameKeys = (row, map) =>
  Object.fromEntries(Object.entries(row).map(([key, value]) => [map[key] ?? key, value]));

/**
 * [{tableName, objects}] from GetEstimates/TechData or Estimate/{table}/Save,
 * with the estimate child tables' rows renamed to the device columns.
 * Other tables pass through unchanged.
 */
export const toLocalEstimateTables = tables =>
  (tables ?? []).map(table => {
    const map = ESTIMATE_KEY_MAP[table?.tableName];
    return map ? {...table, objects: (table.objects ?? []).map(row => renameKeys(row, map))} : table;
  });
