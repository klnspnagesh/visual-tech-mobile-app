import db from '../SqliteMainDb';
import {waitForCriticalWrites} from '../DbWriteQueue';

/**
 * Local-database maintenance for scoped sync.
 *
 * The server sends `work_order_ids` on every sync response: the authoritative
 * set for the technician's current date. Anything held locally outside that
 * list has been rescheduled away, unassigned or closed, and no delete event
 * is ever sent for it — pruneWorkOrders is the only thing that removes it.
 */

/** Child tables keyed by work_order_id, deleted before the parent. */
const WORK_ORDER_CHILD_TABLES = [
  'assignment',
  'work_order_workflow',
  'work_order_workflow_step',
  'work_order_equipment',
  'attachment',
  'note',
  'tag',
];

/** Primary key per table, for targeted deletes from DELETE change rows. */
const PRIMARY_KEYS = {
  work_order: 'work_order_id',
  assignment: 'assignment_id',
  work_order_equipment: 'equipment_id',
  work_order_workflow: 'work_order_workflow_id',
  work_order_workflow_step: 'work_order_workflow_step_id',
  equipment: 'equipment_id',
  attachment: 'id',
  attachment_link: 'attachment_link_id',
  contact: 'contact_id',
  customer: 'customer_id',
  work_Flows: 'workflow_id',
  workflow_step: 'workflow_step_id',
  workflow_step_choice: 'workflow_step_choice_id',
  master_form: 'master_form_id',
  division: 'division_id',
  equipment_type: 'equipment_type_id',
  manufacturer: 'manufacturer_id',
  call_type: 'call_type_id',
  work_order_type: 'work_order_type_id',
};

/** Server table name -> local table name. */
const TABLE_NAME_MAP = {workflow: 'work_Flows'};

const localTable = name => TABLE_NAME_MAP[name] ?? name;

/**
 * SQLite caps a statement at 999 bind parameters, and a technician returning
 * from leave can easily exceed that, so id lists are chunked.
 */
const CHUNK = 900;

const chunked = (items, size = CHUNK) => {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
};

const runSql = (tx, sql, params = []) =>
  new Promise((resolve, reject) => {
    tx.executeSql(sql, params, (_, result) => resolve(result), (_, err) => {
      reject(err);
      return true; // stop the transaction on error
    });
  });

const transaction = work =>
  new Promise((resolve, reject) => {
    db.transaction(work, reject, resolve);
  });

/**
 * Removes rows by primary key — used for DELETE entries in a sync response.
 *
 * @param tableName server-side table name
 * @param ids       primary key values
 * @param pkOverride optional, when the caller knows the key
 */
export const deleteRecordsByIds = async (tableName, ids, pkOverride) => {
  if (!ids?.length) return;

  const table = localTable(tableName);
  const pk = pkOverride ?? PRIMARY_KEYS[table] ?? PRIMARY_KEYS[tableName];

  if (!pk) {
    console.warn(`deleteRecordsByIds: no primary key known for ${tableName}`);
    return;
  }

  await waitForCriticalWrites();

  await transaction(tx => {
    chunked(ids).forEach(batch => {
      const placeholders = batch.map(() => '?').join(',');
      runSql(tx, `DELETE FROM ${table} WHERE ${pk} IN (${placeholders})`, batch)
        .catch(err => console.error(`Delete from ${table} failed:`, err?.message));
    });
  });
};

/**
 * Per-work-order tables reconciled against a single-work-order GetTechData
 * response. pendingCheck: the table carries the Transactions id of an offline
 * write, so rows still waiting to be pushed are kept.
 */
const WO_RECONCILE_TABLES = [
  {table: 'work_order_equipment', pk: 'equipment_id', pendingCheck: true},
  {table: 'note', pk: 'note_id', pendingCheck: true},
  {table: 'tag', pk: 'tag_id'},
  {table: 'recent_view', pk: 'recent_view_id'},
];

const normaliseId = id => String(Number(id));

// Offline-created rows carry a UUID (or nothing) until the server assigns an id.
const isServerId = id => id !== null && id !== undefined && id !== '' && Number.isFinite(Number(id));

/**
 * Removes this work order's equipment links, notes, tags and recent views that
 * the server no longer returns — deletes made on web never reach the device
 * while live sync is off. Only tables present in the response are touched, and
 * only when the response actually contains this work order.
 *
 * @param workOrderId the work order (sono)
 * @param serverData  GetTechData `data`: [{tableName, objects}]
 * @returns {Promise<Object<string, Array>>} deleted ids per table
 */
export const deleteWoRecordsMissingFromServer = async (workOrderId, serverData) => {
  const woId = Number(workOrderId);
  if (!Number.isFinite(woId) || !Array.isArray(serverData)) return {};

  const section = name => serverData.find(t => t?.tableName === name)?.objects;
  const serverWorkOrders = section('work_order');
  if (!serverWorkOrders?.some(wo => normaliseId(wo?.work_order_id) === normaliseId(woId))) {
    return {};
  }

  await waitForCriticalWrites();

  const pendingClause =
    'AND (transaction_id IS NULL OR transaction_id = 0 OR transaction_id NOT IN (SELECT transaction_id FROM Transactions WHERE server_sync = 0))';

  const localRows = {};
  await transaction(tx => {
    WO_RECONCILE_TABLES.forEach(({table, pk, pendingCheck}) => {
      if (!Array.isArray(section(table))) return;
      runSql(
        tx,
        `SELECT ${pk} AS id FROM ${table} WHERE work_order_id = ? ${pendingCheck ? pendingClause : ''}`,
        [woId],
      )
        .then(res => {
          localRows[table] = Array.from({length: res.rows.length}, (_, i) => res.rows.item(i).id);
        })
        .catch(err => console.error(`Reconcile read ${table} failed:`, err?.message));
    });
  });

  const toDelete = {};
  WO_RECONCILE_TABLES.forEach(({table, pk}) => {
    if (!localRows[table]) return;
    const serverIds = new Set(section(table).map(o => o?.[pk]).filter(isServerId).map(normaliseId));
    const ids = localRows[table].filter(isServerId).filter(id => !serverIds.has(normaliseId(id)));
    if (ids.length) toDelete[table] = ids;
  });

  if (!Object.keys(toDelete).length) return toDelete;

  await transaction(tx => {
    WO_RECONCILE_TABLES.forEach(({table, pk}) => {
      chunked(toDelete[table] ?? []).forEach(batch => {
        runSql(
          tx,
          `DELETE FROM ${table} WHERE work_order_id = ? AND ${pk} IN (${batch.map(() => '?').join(',')})`,
          [woId, ...batch],
        ).catch(err => console.error(`Reconcile delete ${table} failed:`, err?.message));
      });
    });
  });

  return toDelete;
};

/**
 * Reference-level (customer, equipment) tables reconciled against a server
 * response, with the same pending rules as WO_RECONCILE_TABLES.
 */
const REFERENCE_RECONCILE_TABLES = [
  {table: 'note', pk: 'note_id', pendingCheck: true},
  {table: 'tag', pk: 'tag_id'},
  {table: 'recent_view', pk: 'recent_view_id'},
];

/**
 * Removes one reference's notes, tags and recent views (rows with this
 * reference_type and reference_id) that the server no longer returns. Mirrors
 * deleteWoRecordsMissingFromServer: only tables present in the response are
 * touched, offline-created rows (non-numeric ids) and notes still waiting to be
 * pushed are kept.
 *
 * @param referenceId   the customer / equipment id
 * @param referenceType notesTagsTypes.customer / notesTagsTypes.equipment
 * @param serverData    [{tableName, objects}]
 * @returns {Promise<Object<string, Array>>} deleted ids per table
 */
export const deleteReferenceRecordsMissingFromServer = async (referenceId, referenceType, serverData) => {
  const refId = Math.trunc(Number(referenceId));
  if (!refId || referenceType == null || !Array.isArray(serverData)) return {};

  const section = name => serverData.find(t => t?.tableName === name)?.objects;

  await waitForCriticalWrites();

  const pendingClause =
    'AND (transaction_id IS NULL OR transaction_id = 0 OR transaction_id NOT IN (SELECT transaction_id FROM Transactions WHERE server_sync = 0))';
  // reference_id is stored as 123, '123' or '123.0' depending on the write path.
  const referenceClause = 'reference_type = ? AND CAST(reference_id AS INTEGER) = ?';

  const localRows = {};
  await transaction(tx => {
    REFERENCE_RECONCILE_TABLES.forEach(({table, pk, pendingCheck}) => {
      if (!Array.isArray(section(table))) return;
      runSql(
        tx,
        `SELECT ${pk} AS id FROM ${table} WHERE ${referenceClause} ${pendingCheck ? pendingClause : ''}`,
        [referenceType, refId],
      )
        .then(res => {
          localRows[table] = Array.from({length: res.rows.length}, (_, i) => res.rows.item(i).id);
        })
        .catch(err => console.error(`Reference reconcile read ${table} failed:`, err?.message));
    });
  });

  const toDelete = {};
  REFERENCE_RECONCILE_TABLES.forEach(({table, pk}) => {
    if (!localRows[table]) return;
    const serverIds = new Set(section(table).map(o => o?.[pk]).filter(isServerId).map(normaliseId));
    const ids = localRows[table].filter(isServerId).filter(id => !serverIds.has(normaliseId(id)));
    if (ids.length) toDelete[table] = ids;
  });

  if (!Object.keys(toDelete).length) return toDelete;

  await transaction(tx => {
    REFERENCE_RECONCILE_TABLES.forEach(({table, pk}) => {
      chunked(toDelete[table] ?? []).forEach(batch => {
        runSql(
          tx,
          `DELETE FROM ${table} WHERE ${referenceClause} AND ${pk} IN (${batch.map(() => '?').join(',')})`,
          [referenceType, refId, ...batch],
        ).catch(err => console.error(`Reference reconcile delete ${table} failed:`, err?.message));
      });
    });
  });

  return toDelete;
};

export const deleteCustomerRecordsMissingFromServer = (customerId, referenceType, serverData) =>
  deleteReferenceRecordsMissingFromServer(customerId, referenceType, serverData);

/**
 * Removes this source's link_relation rows that the server no longer returns.
 * Only server ids (> 0) are compared; offline links carry a negative temporary
 * id and are kept. Callers skip this while link changes are still queued
 * (hasPendingLinkRelationTransactions).
 *
 * @param sourceId   the source equipment id
 * @param linkType   notesTagsTypes.equipment
 * @param serverRows link_relation objects from the server
 * @returns {Promise<Array>} deleted link_relation ids
 */
export const deleteLinkRelationsMissingFromServer = async (sourceId, linkType, serverRows) => {
  const srcId = Math.trunc(Number(sourceId));
  if (!srcId || linkType == null || !Array.isArray(serverRows)) return [];

  await waitForCriticalWrites();

  let localIds = [];
  await transaction(tx => {
    runSql(
      tx,
      'SELECT link_relation_id AS id FROM link_relation WHERE CAST(source_id AS INTEGER) = ? AND link_type = ?',
      [srcId, linkType],
    )
      .then(res => {
        localIds = Array.from({length: res.rows.length}, (_, i) => res.rows.item(i).id);
      })
      .catch(err => console.error('Link reconcile read failed:', err?.message));
  });

  const isServerLinkId = id => isServerId(id) && Number(id) > 0;
  const serverIds = new Set(serverRows.map(r => r?.link_relation_id).filter(isServerLinkId).map(normaliseId));
  const ids = localIds.filter(isServerLinkId).filter(id => !serverIds.has(normaliseId(id)));
  if (!ids.length) return ids;

  await transaction(tx => {
    chunked(ids).forEach(batch => {
      runSql(
        tx,
        `DELETE FROM link_relation WHERE CAST(source_id AS INTEGER) = ? AND link_type = ? AND link_relation_id IN (${batch.map(() => '?').join(',')})`,
        [srcId, linkType, ...batch],
      ).catch(err => console.error('Link reconcile delete failed:', err?.message));
    });
  });

  return ids;
};

/**
 * Keeps only the work orders the server says are in scope, and everything
 * hanging off them.
 *
 * Children go first so a failure part-way cannot leave rows pointing at a
 * work order that no longer exists. An empty keepIds is meaningful, not a
 * no-op: it means the technician has nothing scheduled, and stale work must
 * still be cleared.
 */
export const pruneWorkOrders = async keepIds => {
  if (!Array.isArray(keepIds)) return;

  await waitForCriticalWrites();

  const ids = keepIds.map(String).filter(Boolean);

  await transaction(tx => {
    if (!ids.length) {
      [...WORK_ORDER_CHILD_TABLES, 'work_order'].forEach(table => {
        runSql(tx, `DELETE FROM ${table}`).catch(err =>
          console.error(`Prune (clear) ${table} failed:`, err?.message),
        );
      });
      return;
    }

    // NOT IN across chunks would delete rows missing from *any* one chunk, so
    // the keep-list is expressed once as a single placeholder set per table.
    // Above CHUNK ids this falls back to a temp table.
    if (ids.length <= CHUNK) {
      const placeholders = ids.map(() => '?').join(',');
      [...WORK_ORDER_CHILD_TABLES, 'work_order'].forEach(table => {
        runSql(
          tx,
          `DELETE FROM ${table} WHERE work_order_id NOT IN (${placeholders})`,
          ids,
        ).catch(err => console.error(`Prune ${table} failed:`, err?.message));
      });
      return;
    }

    runSql(tx, 'CREATE TEMP TABLE IF NOT EXISTS _keep_wo (work_order_id TEXT PRIMARY KEY)')
      .then(() => runSql(tx, 'DELETE FROM _keep_wo'))
      .then(() =>
        Promise.all(
          chunked(ids).map(batch =>
            runSql(
              tx,
              `INSERT OR IGNORE INTO _keep_wo (work_order_id) VALUES ${batch
                .map(() => '(?)')
                .join(',')}`,
              batch,
            ),
          ),
        ),
      )
      .then(() =>
        Promise.all(
          [...WORK_ORDER_CHILD_TABLES, 'work_order'].map(table =>
            runSql(
              tx,
              `DELETE FROM ${table} WHERE work_order_id NOT IN (SELECT work_order_id FROM _keep_wo)`,
            ),
          ),
        ),
      )
      .catch(err => console.error('Prune (temp table) failed:', err?.message));
  });
};

/**
 * Wipes everything scoped to a technician. Called when a different technician
 * logs into the same handset — otherwise they inherit the previous one's work
 * orders, which is both wrong and an exposure of another person's customers.
 *
 * Reference data (workflows, master forms, lookups) is left alone: it is
 * sponsor-wide and will be refreshed by the next maintenance sync.
 */
export const clearAllSyncedData = async () => {
  await waitForCriticalWrites();

  await transaction(tx => {
    [...WORK_ORDER_CHILD_TABLES, 'work_order'].forEach(table => {
      runSql(tx, `DELETE FROM ${table}`).catch(err =>
        console.error(`Clear ${table} failed:`, err?.message),
      );
    });
  });
};
