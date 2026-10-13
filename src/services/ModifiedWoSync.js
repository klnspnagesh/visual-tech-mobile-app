import db from '../sqlDatabase/SqliteMainDb';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import { useLoginDetailsStore } from '../store/globalStore';
import Strings from '../utils/Strings';

const PRIMARY_KEYS = {
  work_order: ['work_order_id'],
  assignment: ['assignment_id'],
  note: ['note_id'],
  tag: ['tag_id'],
  recent_view: ['recent_view_id'],
  work_order_workflow: ['work_order_workflow_id'],
  work_order_workflow_step: ['work_order_workflow_step_id'],
  work_order_equipment: ['work_order_id', 'equipment_id'],
  equipment: ['equipment_id'],
  contact: ['contact_id'],
  customer: ['customer_id'],
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/;
const NUMBER_PATTERN = /^-?\d+(\.\d+)?$/;

const normalizeId = value => {
  if (value === null || value === undefined || value === '') return '';
  const asNumber = Number(value);
  return Number.isFinite(asNumber) ? String(Math.trunc(asNumber)) : String(value);
};

const rowKey = (table, row) =>
  PRIMARY_KEYS[table].map(key => normalizeId(row?.[key])).join('|');

const toTime = value => {
  if (!value) return null;
  const time = Date.parse(String(value).replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1'));
  return Number.isNaN(time) ? null : time;
};

const normalizeValue = value => {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (typeof value === 'object') return JSON.stringify(value);
  const text = String(value).trim();
  if (NUMBER_PATTERN.test(text)) return String(Number(text));
  if (DATE_PATTERN.test(text)) {
    const time = toTime(text);
    if (time !== null) return String(time);
  }
  return text;
};

const hasSameValues = (serverRow, localRow) =>
  Object.keys(serverRow).every(key =>
    localRow[key] === undefined || normalizeValue(serverRow[key]) === normalizeValue(localRow[key]),
  );

const isChanged = (serverRow, localRow) => {
  if (!localRow) return true;
  const serverTime = toTime(serverRow?.modified_date);
  const localTime = toTime(localRow?.modified_date);
  if (serverTime !== null && localTime !== null) return serverTime > localTime;
  return !hasSameValues(serverRow, localRow);
};

const readLocalRows = table =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM ${table}`,
        [],
        (_, resultSet) => {
          const rows = new Map();
          for (let i = 0; i < resultSet.rows.length; i++) {
            const row = resultSet.rows.item(i);
            rows.set(rowKey(table, row), row);
          }
          resolve(rows);
        },
        () => {
          resolve(new Map());
          return false;
        },
      );
    });
  });

const entry = (tableName, operation, objects, extra = {}) => ({
  tableName,
  operation,
  work_order_id: objects?.[0]?.work_order_id,
  ...extra,
  objects,
});

const collectChanges = async responseTables => {
  const changes = {};
  for (const { tableName, objects } of responseTables) {
    if (!PRIMARY_KEYS[tableName] || !Array.isArray(objects) || !objects.length) continue;
    const localRows = await readLocalRows(tableName);
    changes[tableName] = {
      localRows,
      responseByKey: new Map(objects.map(row => [rowKey(tableName, row), row])),
      changed: objects
        .filter(row => isChanged(row, localRows.get(rowKey(tableName, row))))
        .map(row => ({
          row,
          operation: localRows.has(rowKey(tableName, row)) ? 'UPDATE' : 'INSERT',
        })),
    };
  }
  return changes;
};

export const buildSyncEventsFromModifiedWo = async response => {
  const responseTables = Array.isArray(response?.data) ? response.data : [];
  const changes = await collectChanges(responseTables);
  const changedOf = table => changes[table]?.changed ?? [];
  const techId = normalizeId(useLoginDetailsStore.getState()?.[Strings.TECH_ID]);

  const events = [];
  const silentRows = {};
  const addSilent = (table, row) => {
    (silentRows[table] = silentRows[table] || []).push(row);
  };

  const changedAssignmentsByWo = new Map();
  changedOf('assignment').forEach(item => {
    const woId = normalizeId(item.row.work_order_id);
    const isMine = normalizeId(item.row.technician_code) === techId;
    if (!isMine) {
      addSilent('assignment', item.row);
    } else if (woId === '0' || woId === '') {
      events.push([entry('assignment', item.operation, [item.row])]);
    } else {
      changedAssignmentsByWo.set(woId, item);
    }
  });

  const workOrderIds = new Set([
    ...changedOf('work_order').map(item => normalizeId(item.row.work_order_id)),
    ...changedAssignmentsByWo.keys(),
  ]);
  const workOrderEvents = [];
  workOrderIds.forEach(woId => {
    const workOrderRow =
      changes.work_order?.responseByKey.get(woId) ?? changes.work_order?.localRows.get(woId);
    const assignmentItem = changedAssignmentsByWo.get(woId);
    if (!workOrderRow) {
      if (assignmentItem) addSilent('assignment', assignmentItem.row);
      return;
    }
    const workOrderOperation = changes.work_order?.localRows.has(woId) ? 'UPDATE' : 'INSERT';
    const workOrderEntry = entry('work_order', workOrderOperation, [workOrderRow]);
    workOrderEvents.push(
      assignmentItem
        ? [workOrderEntry, entry('assignment', assignmentItem.operation, [assignmentItem.row])]
        : [workOrderEntry],
    );
  });

  const consumedSteps = new Set();
  changedOf('work_order_workflow').forEach(item => {
    const workflowId = normalizeId(item.row.work_order_workflow_id);
    if (item.operation === 'INSERT') {
      const steps = changedOf('work_order_workflow_step').filter(
        step => step.operation === 'INSERT' && normalizeId(step.row.work_order_workflow_id) === workflowId,
      );
      steps.forEach(step => consumedSteps.add(step));
      events.push(
        steps.length
          ? [
              entry('work_order_workflow', 'INSERT', [item.row]),
              entry('work_order_workflow_step', 'INSERT', steps.map(step => step.row)),
            ]
          : [entry('work_order_workflow', 'INSERT', [item.row])],
      );
    } else {
      events.push([entry('work_order_workflow', 'UPDATE', [item.row])]);
    }
  });
  changedOf('work_order_workflow_step')
    .filter(step => !consumedSteps.has(step))
    .forEach(step => events.push([entry('work_order_workflow_step', step.operation, [step.row])]));

  const consumedEquipment = new Set();
  const linkedEquipmentIds = new Set(
    [...(changes.work_order_equipment?.localRows.values() ?? [])].map(row => normalizeId(row.equipment_id)),
  );
  changedOf('work_order_equipment').forEach(item => {
    const equipmentId = normalizeId(item.row.equipment_id);
    linkedEquipmentIds.add(equipmentId);
    const equipmentRow =
      changes.equipment?.responseByKey.get(equipmentId) ?? changes.equipment?.localRows.get(equipmentId);
    if (!equipmentRow) {
      events.push([entry('work_order_equipment', item.operation, [item.row])]);
      return;
    }
    consumedEquipment.add(equipmentId);
    const equipmentOperation = changes.equipment?.localRows.has(equipmentId) ? 'UPDATE' : 'INSERT';
    events.push([
      entry('work_order_equipment', item.operation, [item.row]),
      entry('equipment', equipmentOperation, [equipmentRow], { work_order_id: item.row.work_order_id }),
    ]);
  });
  changedOf('equipment').forEach(item => {
    const equipmentId = normalizeId(item.row.equipment_id);
    if (consumedEquipment.has(equipmentId)) return;
    if (linkedEquipmentIds.has(equipmentId)) {
      events.push([entry('equipment', item.operation, [item.row], { type: 'maintenance' })]);
    } else {
      addSilent('equipment', item.row);
    }
  });

  ['note', 'tag', 'recent_view'].forEach(table => {
    changedOf(table).forEach(item => events.push([entry(table, item.operation, [item.row])]));
  });

  ['contact', 'customer'].forEach(table => {
    changedOf(table).forEach(item => addSilent(table, item.row));
  });

  events.push(...workOrderEvents);

  const silentTables = Object.entries(silentRows).map(([tableName, objects]) => ({ tableName, objects }));
  return { events, silentTables };
};

export const applyModifiedWoResponse = async (response, routeUpdateEvent) => {
  const { events, silentTables } = await buildSyncEventsFromModifiedWo(response);
  if (silentTables.length) {
    await insertOrReplaceBulkObjects(silentTables);
  }
  for (const event of events) {
    await routeUpdateEvent(event);
  }
  return { events: events.length, silentTables: silentTables.length };
};
