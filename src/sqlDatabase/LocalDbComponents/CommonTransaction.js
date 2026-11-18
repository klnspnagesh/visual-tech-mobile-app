import { UpdateTransactionTransactionUploader } from '../../services/DbInteractor';
import { addTransactionInUUID } from '../../services/uuidOperations';
import {notesTagsTypes, tableName, transactionType, transactionTypePriority} from '../../utils/constants';
import {MathTruncStringHandler} from '../../components/MathTruncHandler';
import db from '../SqliteMainDb';

const queryRows = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        sql,
        params,
        (_, { rows }) => resolve(rows.raw()),
        (_, error) => { reject(error); return true; },
      );
    });
  });

export const getTransactionIdFun = async clientId => {
  
  try {
    const data = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT transaction_id FROM Transactions WHERE client_id = ?',
          [clientId],
          (_, { rows }) => {
            const data = rows.raw();
            resolve(data);
          },
          (_, error) => {
            reject(error);
            return true;
          }
        );
      });
    });

    return data;
  } catch (error) {
    console.error('Error in getTransactionIdFun:', error);
    throw error;
  }
};
const deletePendingTransactionRow = client_id =>
  queryRows('DELETE FROM Transactions WHERE client_id = ? AND server_sync = 0', [client_id]);

export const deletePendingTransactionByClientId = async (client_id, matchItem) => {
  if (!client_id) { return; }

  try {
    if (!matchItem) {
      await deletePendingTransactionRow(client_id);
      return;
    }

    const rows = await queryRows(
      'SELECT transaction_data FROM Transactions WHERE client_id = ? AND server_sync = 0',
      [client_id],
    );
    if (!rows.length) { return; }

    let parsed;
    try {
      parsed = JSON.parse(rows[0].transaction_data);
    } catch (e) {
      parsed = null;
    }
    if (!Array.isArray(parsed)) {
      await deletePendingTransactionRow(client_id);
      return;
    }

    const remaining = parsed.filter(entry => !(
      String(entry?.itemno ?? '') === String(matchItem.itemNo ?? '') &&
      String(entry?.whscode ?? '') === String(matchItem.whsCode ?? '')
    ));
    if (remaining.length === 0) {
      await deletePendingTransactionRow(client_id);
    } else {
      await UpdateReqBodyInTransactionBasedOnClientId(client_id, JSON.stringify(remaining));
    }
  } catch (error) {
    console.error('deletePendingTransactionByClientId error:', error);
  }
};


export const getUnsyncedRegistryCartEdits = async wono => {
  if (!wono) { return []; }

  try {
    const rows = await queryRows(
      'SELECT transaction_data FROM Transactions WHERE server_sync = 0 AND table_name = ? AND transaction_type = ? ORDER BY transaction_id ASC',
      [tableName?.parts_cart, transactionType?.TYPE_ADD],
    );
    const edits = [];
    rows.forEach(row => {
      try {
        const parsed = JSON.parse(row.transaction_data);
        if (Array.isArray(parsed)) {
          parsed.forEach(entry => {
            if (entry?.line_item_id && String(entry?.wono) === String(wono)) {
              edits.push(entry);
            }
          });
        }
      } catch (e) {
        // skip malformed rows
      }
    });
    return edits;
  } catch (error) {
    console.error('getUnsyncedRegistryCartEdits error:', error);
    return [];
  }
};

export const checkForExistedTransaction = (client_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx2 => {
      tx2.executeSql(
        'SELECT * FROM Transactions WHERE client_id = ? AND server_sync = ?',
        [client_id,0],
        (tx2, selectResults) => {
          if (selectResults.rows.length > 0) {
            let row = selectResults.rows.item(0);
            // Fix double-stringified data (just in case)
            if(typeof row?.transaction_data === 'string'){
              row = JSON.parse(row?.transaction_data);
            }
            resolve(row); // ✅ return the full row
          }else{
            resolve(null);
          }
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

export const UpdateReqBodyInTransactionBasedOnClientId = (client_id, transData) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE Transactions SET transaction_data = ? WHERE client_id = ?',
          [transData, client_id],
          (_, updateResult) => {
            if (updateResult.rowsAffected === 0) {
              reject(new Error('No transaction found for the given client_id'));
              return;
            }
             resolve(updateResult);
          },
          (_, error) => {
            console.error('Transactions Update error:', error);
            reject(error);
          },
        );
      },
      error => {
        console.error('Transaction error:', error);
        reject(error);
      },
    );
  });
};

export const priorityValc = typeData => {
    switch (typeData) {
      case transactionType?.TYPE_ADD:
        return transactionTypePriority.Add;
      case transactionType?.TYPE_EDIT:
      case transactionType?.TYPE_EDIT_ATTACHMENT:
        return transactionTypePriority.Edit;
      case transactionType?.TYPE_DELETE:
        return transactionTypePriority.Delete;
      case transactionType?.TYPE_PUT:
        return transactionTypePriority.Put;
      default:
        return null;
    }
  };

export const hasAlphabets = (value) => /[a-zA-Z]/.test(String(value));

export const insertTransactionFromObject = async (dataObj, uuidData, network) => {
  // if(!network && dataObj?.transaction_type === transactionType?.TYPE_EDIT){
  //   const existing = await checkForExistedTransactionWithClientId(dataObj?.client_id);
  //   if(existing){
  //     UpdateReqBodyInTransactionBasedOnClientId(dataObj?.client_id, dataObj?.transaction_data);
  //     return existing?.transaction_id;
  //   }
  // }
  const columns = Object.keys(dataObj);
  const values = Object.values(dataObj);
  const placeholders = columns.map(() => '?').join(', ');

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO Transactions (${columns.join(', ')}) VALUES (${placeholders})`,
        values,
        (_, transactionResult) => {
          const transactionId = transactionResult.insertId;

          if (!transactionId) {
            reject(new Error('Transaction insert failed — no insertId returned'));
            return;
          }

          const resolvedUuidData = uuidData
            ?? (dataObj.transaction_data
              ? (() => {
                  try {
                    const parsed = JSON.parse(dataObj?.transaction_data);
                    return typeof parsed === 'string' ? JSON.parse(parsed) : parsed;
                  } catch (_) { return null; }
                })()
              : null);

          if (resolvedUuidData) {
            addTransactionInUUID(
              { ...resolvedUuidData, transaction_id: transactionId },
              dataObj.client_id,
            );
          }

          resolve(transactionId);
        },
        (_, error) => reject(error),
      );
    });
  });
};

export const pruneTechnicianCodesInPendingTransactions = async (clientId, remainingTechCodes) => {
  if (!clientId) return;
  const remainingSet = new Set(remainingTechCodes.map(c => String(c)));

  const rows = await new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT transaction_id, transaction_data FROM Transactions WHERE client_id = ? AND server_sync = 0',
        [clientId],
        (_, { rows: r }) => {
          const data = [];
          for (let i = 0; i < r.length; i++) data.push(r.item(i));
          resolve(data);
        },
        (_, error) => reject(error),
      );
    });
  });

  for (const row of rows) {
    let parsed;
    try {
      parsed = JSON.parse(row.transaction_data);
    } catch (_) {
      continue;
    }
    if (!Array.isArray(parsed?.technician_code)) continue;
    const filtered = parsed.technician_code.filter(c => remainingSet.has(String(c)));
    if (filtered.length === parsed.technician_code.length) continue;
    await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'UPDATE Transactions SET transaction_data = ? WHERE transaction_id = ?',
          [JSON.stringify({ ...parsed, technician_code: filtered }), row.transaction_id],
          () => resolve(),
          (_, error) => reject(error),
        );
      });
    });
  }
};


export const deleteSupersededStepCompleteTransactions = async (workorderStepId, excludeClientId) => {
  if (workorderStepId == null) { return; }
  const targetId = String(workorderStepId);

  const rows = await new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT transaction_id, client_id, transaction_data FROM Transactions WHERE server_sync = 0 AND table_name IN (?, ?)',
        [tableName.step_complete, tableName.automation_step_complete],
        (_, { rows: r }) => resolve(r.raw()),
        (_, error) => reject(error),
      );
    });
  });

  const staleTransactionIds = rows
    .filter(row => row.client_id !== excludeClientId)
    .filter(row => {
      try {
        // Only an older workorder_steps/update (content/choice) is superseded by a newer
        // one. upDateStep rows ({wostepId, Type}) are the step's start/complete events and
        // share the 'step complete' table — matching them here deleted the offline
        // completion queued moments earlier by updateStepComplete, so it never synced.
        const json = JSON.parse(row.transaction_data);
        if (json?.workorder_step_id == null) { return false; }
        return String(MathTruncStringHandler(json.workorder_step_id)) === String(MathTruncStringHandler(targetId));
      } catch {
        return false;
      }
    })
    .map(row => row.transaction_id);

  if (staleTransactionIds.length === 0) { return; }

  await Promise.all(staleTransactionIds.map(transactionId => new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'DELETE FROM Transactions WHERE transaction_id = ?',
        [transactionId],
        () => resolve(),
        (_, error) => reject(error),
      );
    });
  })));
};

// ─── Dependent pending-transaction cleanup ───────────────────────────────────
// When a choice is switched or a workflow is deleted, the local step / attachment /
// note rows are removed, but their queued (server_sync = 0) transactions would still
// be replayed once the device is back online. These helpers drop those transactions.

// iOS SQLite can hand back numeric ids as floats ("60813.0"); '0' means "no id".
const normId = id => {
  if (id == null || id === '') { return ''; }
  const str = String(MathTruncStringHandler(id));
  return str === '0' ? '' : str;
};

const SQL_CHUNK = 500;
const chunk = arr => {
  const out = [];
  for (let i = 0; i < arr.length; i += SQL_CHUNK) { out.push(arr.slice(i, i + SQL_CHUNK)); }
  return out;
};

// Pass both the raw and normalised form so INTEGER and TEXT id columns both match.
const idParams = ids => [...new Set(ids.flatMap(id => [String(id), normId(id)]).filter(Boolean))];

const parseChoiceResult = raw => {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

// Walks a set of work_order_workflow ids down through their steps, the nested wosteps
// a choice added (choice_result.wostepsids) and the automation workflows a choice
// created (choice_result.work_order_workflow_ids), returning every id in the tree.
const collectDependentIds = async ({workflowIds = [], stepIds = []}) => {
  const allWf = new Set();
  const allSteps = new Set();
  let wfQueue = workflowIds.map(normId).filter(Boolean);
  let stepQueue = stepIds.map(normId).filter(Boolean);

  const visitRow = (row, nextWf, nextSteps) => {
    for (const id of [row.work_order_workflow_step_id, row.uuid_id]) {
      const n = normId(id);
      if (n) { allSteps.add(n); }
    }
    const choice = parseChoiceResult(row.choice_result);
    for (const id of (choice.wostepsids || [])) {
      const n = normId(id);
      if (n && !allSteps.has(n)) { nextSteps.push(n); }
    }
    for (const id of [...(choice.work_order_workflow_ids || []), ...(choice.automation_work_flow_ids || [])]) {
      const n = normId(id);
      if (n && !allWf.has(n)) { nextWf.push(n); }
    }
  };

  while (wfQueue.length || stepQueue.length) {
    const nextWf = [];
    const nextSteps = [];

    const newWf = [...new Set(wfQueue)].filter(id => !allWf.has(id));
    newWf.forEach(id => allWf.add(id));
    for (const part of chunk(newWf)) {
      const params = idParams(part);
      const rows = await queryRows(
        `SELECT work_order_workflow_step_id, uuid_id, choice_result FROM work_order_workflow_step
         WHERE work_order_workflow_id IN (${params.map(() => '?').join(',')})`,
        params,
      ).catch(() => []);
      rows.forEach(row => visitRow(row, nextWf, nextSteps));
    }

    const newSteps = [...new Set(stepQueue)].filter(id => !allSteps.has(id));
    newSteps.forEach(id => allSteps.add(id));
    for (const part of chunk(newSteps)) {
      const params = idParams(part);
      const ph = params.map(() => '?').join(',');
      const rows = await queryRows(
        `SELECT work_order_workflow_step_id, uuid_id, choice_result FROM work_order_workflow_step
         WHERE work_order_workflow_step_id IN (${ph}) OR uuid_id IN (${ph})`,
        [...params, ...params],
      ).catch(() => []);
      rows.forEach(row => visitRow(row, nextWf, nextSteps));
    }

    wfQueue = nextWf;
    stepQueue = nextSteps;
  }

  return {workflowIds: allWf, stepIds: allSteps};
};

// Transactions that must still go out even if they mention a removed workflow: the
// server-side workflow delete itself, line re-ordering across all WFs, and WO-level calls.
const NEVER_PURGE_TABLES = [
  tableName.workorder_workflow_Delete,
  tableName.workflow_order,
  tableName.work_order,
  tableName.contact,
  tableName.customer,
  tableName.login,
  tableName.update_workorder_status,
  tableName.update_workorder_primary_contact,
  tableName.update_customer_primary_contact,
];

const REF = {wf: 'wf', step: 'step', equipment: 'equipment', other: 'other'};

const refKindOfType = type => {
  switch (String(type ?? '')) {
    case String(notesTagsTypes.work_order_step): return REF.step;
    case String(notesTagsTypes.work_order_work_flow): return REF.wf;
    case String(notesTagsTypes.equipment): return REF.equipment;
    default: return REF.other;
  }
};

// Offline-created ids are 32-char hex UUIDs, so they can't collide across entity types
// and are matched wherever they appear. Server ids are plain numbers and only match
// when the field says it holds that kind of entity.
const isUuidId = id => hasAlphabets(id);

const parseTransactionJson = raw => {
  try {
    let json = JSON.parse(raw);
    if (typeof json === 'string') { json = JSON.parse(json); }
    return json && typeof json === 'object' ? json : null;
  } catch {
    return null;
  }
};

const uriParam = (uri, name) => uri.match(new RegExp(`[?&]${name}=([\\w.-]+)`, 'i'))?.[1];

// Every {id, kind} a transaction points at. Arrays (e.g. line_numbers listing sibling
// WFs) are deliberately not walked — they reference entities the call doesn't depend on.
const referencesOf = (row, json) => {
  const refs = [];
  const add = (id, kind) => { if (normId(id)) { refs.push({id: normId(id), kind}); } };
  const data = json?.data && typeof json.data === 'object' && !Array.isArray(json.data) ? json.data : {};

  if (row.table_name === tableName.work_order_workflow) { add(row.client_id, REF.wf); }

  for (const src of [json || {}, data]) {
    add(src.work_order_workflow_id, REF.wf);
    add(src.workorder_workflow_id, REF.wf);
    add(src.work_order_woworkflowid, REF.wf);
    add(src.woWorkflowid, REF.wf);
    add(src.woWorkflowId, REF.wf);
    add(src.workorder_step_id, REF.step);
    add(src.wostepId, REF.step);
    add(src.equipmentid, REF.equipment);
    const refId = src.reference_id ?? src.referenceId;
    add(refId, refKindOfType(src.reference_type ?? src.referenceType));
  }

  const uri = row.request_uri || '';
  add(uriParam(uri, 'referenceId'), refKindOfType(uriParam(uri, 'referenceType')));
  add(uriParam(uri, 'workorderworkflow_id'), REF.wf);
  add(uriParam(uri, 'work_order_workflow_id'), REF.wf);

  // Delete calls encode their target as {"Equipment":"Delete<id>"} etc.
  for (const value of Object.values(json || {})) {
    const m = typeof value === 'string' && value.match(/^Delete(.+)$/);
    if (m) { add(m[1], row.table_name === tableName.TYPE_DELETE_EQUIPMENT ? REF.equipment : REF.other); }
  }
  return refs;
};

// Ids an offline Add creates, so anything referencing them (a memory-board note on an
// equipment created inside the removed workflow, say) is removed on the next pass.
const createdIdsOf = (row, json) => {
  if (row.transaction_type !== transactionType.TYPE_ADD) { return []; }
  const data = json?.data && typeof json.data === 'object' && !Array.isArray(json.data) ? json.data : {};
  const kind = row.table_name === tableName.equipment ? REF.equipment
    : row.table_name === tableName.work_order_workflow ? REF.wf
    : REF.other;
  const uri = row.request_uri || '';
  return [row.client_id, json?.uuid, json?.uuid_id, json?.uuid_uuid, data.uuid_id, data.equipment_id, uriParam(uri, 'Uuid')]
    .map(normId)
    .filter(id => id && isUuidId(id))
    .map(id => ({id, kind}));
};

const purgeDependentTransactions = async ({workflowIds, stepIds}, label) => {
  const tree = await collectDependentIds({workflowIds, stepIds});
  if (!tree.workflowIds.size && !tree.stepIds.size) { return 0; }

  const dead = {
    [REF.wf]: new Set(tree.workflowIds),
    [REF.step]: new Set(tree.stepIds),
    [REF.equipment]: new Set(),
    uuid: new Set([...tree.workflowIds, ...tree.stepIds].filter(isUuidId)),
  };
  const markDead = ({id, kind}) => {
    if (dead[kind]) { dead[kind].add(id); }
    if (isUuidId(id)) { dead.uuid.add(id); }
  };
  const isDeadRef = ({id, kind}) => (isUuidId(id) ? dead.uuid.has(id) : !!dead[kind]?.has(id));

  const rows = await queryRows(
    `SELECT transaction_id, table_name, transaction_type, client_id, transaction_data, request_uri
     FROM Transactions
     WHERE server_sync = 0 AND table_name NOT IN (${NEVER_PURGE_TABLES.map(() => '?').join(',')})`,
    NEVER_PURGE_TABLES,
  );
  let pending = rows.map(row => ({row, json: parseTransactionJson(row.transaction_data)}));

  const staleIds = [];
  // Cascade until nothing new drops out: removing an equipment Add can orphan a note on it.
  for (let changed = true; changed && pending.length;) {
    changed = false;
    const remaining = [];
    for (const entry of pending) {
      const {row, json} = entry;
      let isStale = referencesOf(row, json).some(isDeadRef);

      // Linking equipment to the WO is only moot when every equipment in it is gone.
      if (!isStale && row.table_name === tableName.work_order_equipment && Array.isArray(json?.equipments) && json.equipments.length) {
        isStale = json.equipments.every(id => isDeadRef({id: normId(id), kind: REF.equipment}));
      }

      if (isStale) {
        staleIds.push(row.transaction_id);
        createdIdsOf(row, json).forEach(markDead);
        changed = true;
      } else {
        remaining.push(entry);
      }
    }
    pending = remaining;
  }

  for (const part of chunk(staleIds)) {
    await queryRows(
      `DELETE FROM Transactions WHERE server_sync = 0 AND transaction_id IN (${part.map(() => '?').join(',')})`,
      part,
    );
  }
  if (staleIds.length) {
    console.log(`[${label}] removed ${staleIds.length} pending transaction(s):`, staleIds);
  }
  return staleIds.length;
};

/**
 * Drops pending transactions for nested steps a previous choice created (and anything
 * nested under them). Call BEFORE the step rows are deleted/reset — the walk reads
 * choice_result from work_order_workflow_step to find deeper descendants.
 */
export const deletePendingTransactionsForSteps = (stepIds = []) =>
  purgeDependentTransactions({stepIds}, 'deletePendingTransactionsForSteps')
    .catch(error => { console.error('deletePendingTransactionsForSteps failed:', error); return 0; });

/**
 * Drops every pending transaction that depends on these work_order_workflows: the
 * workflow Add itself, its steps' complete/update calls, attachments, notes, tags,
 * workflow_complete, plus the same for nested wosteps and automation child workflows.
 * Call BEFORE the step/workflow rows are deleted.
 */
export const deletePendingTransactionsForWorkflows = (workflowIds = [], extraStepIds = []) =>
  purgeDependentTransactions({workflowIds, stepIds: extraStepIds}, 'deletePendingTransactionsForWorkflows')
    .catch(error => { console.error('deletePendingTransactionsForWorkflows failed:', error); return 0; });

export const updateWorkOrderWorkflowNoteAndEquipTransactionIfDeleted = async (
  work_order_workflow_id,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name IN (?, ?)`,
        [tableName.work_order_workflow_note, tableName.update_workorder_workflow_equipment],
        async (_, { rows }) => {
          const data = rows.raw();
          for (let transData of data) {
            let clientId = transData?.client_id;
            if (transData?.transaction_data) {
              let json;
              try {
                json = JSON.parse(transData?.transaction_data);
              } catch (error) {
                continue; // Skip this iteration
              }
              if (json?.woWorkflowId == work_order_workflow_id || json?.work_order_woworkflowid == work_order_workflow_id) {
                await UpdateTransactionTransactionUploader(clientId);
              }
            }
          }
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};
