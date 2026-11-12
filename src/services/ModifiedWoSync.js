import AsyncStorage from '@react-native-async-storage/async-storage';
import db from '../sqlDatabase/SqliteMainDb';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import { upsertTimeSheet } from '../sqlDatabase/LocalDbComponents/localdbTimeSheet';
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
  attachment: ['id'],
  attachment_link: ['attachment_link_id'],
  activity_line: ['workflow_activity_id'],
};

const COMPARE_FIELDS = {
  attachment: ['file_name'],
  attachment_link: ['attachment_id', 'reference_id', 'reference_type', 'primary'],
  activity_line: ['status', 'start_time', 'end_time', 'total_time', 'is_started_workflow'],
};

const LOCAL_FIELD_ALIASES = {
  attachment_link: { primary: 'is_primary' },
};

const SCOPED_LOOKUPS = {
  attachment: [
    { column: 'id', valuesOf: row => [row.id] },
    { column: 'file_name', valuesOf: row => [row.file_name] },
  ],
  attachment_link: [{ column: 'attachment_link_id', valuesOf: row => [row.attachment_link_id] }],
};

const MAX_LOOKUP_VALUES = 400;

const ATTACHMENT_TABLES = ['attachment', 'attachment_link'];

const SOCKET_ROUTED_TABLES = [...ATTACHMENT_TABLES, 'activity_line'];

const APPLIED_EDITS_KEY = 'attachmentAppliedModifiedDates';
const EDIT_TOLERANCE_MS = 2000;
const MAX_TRACKED_EDITS = 2000;
let appliedEdits = null;

export const withoutSocketRoutedTables = tables =>
  Array.isArray(tables) ? tables.filter(table => !SOCKET_ROUTED_TABLES.includes(table?.tableName)) : tables;

const normalizeResponseTables = response =>
  (Array.isArray(response?.data) ? response.data : []).map(table =>
    table?.tableName === 'attachment' && Array.isArray(table.objects)
      ? {
          ...table,
          objects: table.objects.map(row => ({
            ...row,
            id: row.id ?? row.attachment_id,
            file_name: row.file_name ?? row.filename,
          })),
        }
      : table,
  );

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

const hasSameValues = (table, serverRow, localRow, fields = Object.keys(serverRow)) =>
  fields.every(key => {
    const localKey = LOCAL_FIELD_ALIASES[table]?.[key] ?? key;
    return (
      localRow[localKey] === undefined ||
      normalizeValue(serverRow[key]) === normalizeValue(localRow[localKey])
    );
  });

const isChanged = (table, serverRow, localRow) => {
  if (!localRow) return true;
  const serverTime = toTime(serverRow?.modified_date);
  const localTime = toTime(localRow?.modified_date);
  if (serverTime !== null && localTime !== null) return serverTime > localTime;
  return !hasSameValues(table, serverRow, localRow, COMPARE_FIELDS[table]);
};

const appliedEditsStorageKey = () =>
  `${APPLIED_EDITS_KEY}_${useLoginDetailsStore.getState()?.[Strings.SPONSOR] ?? ''}`;

const loadAppliedEdits = async () => {
  const key = appliedEditsStorageKey();
  if (appliedEdits?.key === key) return appliedEdits.map;
  let stored = {};
  try {
    stored = JSON.parse((await AsyncStorage.getItem(key)) || '{}') || {};
  } catch (e) {
    stored = {};
  }
  appliedEdits = { key, map: new Map(Object.entries(stored)) };
  return appliedEdits.map;
};

const rememberAppliedEdits = async rows => {
  if (!rows?.length) return;
  const map = await loadAppliedEdits();
  rows.forEach(row => {
    const time = toTime(row?.modified_date);
    if (time === null) return;
    const id = normalizeId(row.id);
    map.delete(id);
    map.set(id, time);
  });
  while (map.size > MAX_TRACKED_EDITS) map.delete(map.keys().next().value);
  try {
    await AsyncStorage.setItem(appliedEdits.key, JSON.stringify(Object.fromEntries(map)));
  } catch (e) {}
};

const hasNewerEdit = (serverRow, localRow, appliedMap) => {
  const serverTime = toTime(serverRow?.modified_date);
  if (serverTime === null || !localRow) return false;
  const baseline = appliedMap.get(normalizeId(serverRow.id)) ?? toTime(localRow.created_date);
  return baseline !== null && serverTime > baseline + EDIT_TOLERANCE_MS;
};

const attachmentDedupeKey = row =>
  `${normalizeId(row?.work_order_id)}|${row?.file_name ?? ''}|${normalizeId(row?.reference_id)}`;

const lookupVariants = value => {
  if (value === null || value === undefined || value === '') return [];
  const normalized = normalizeId(value);
  return [...new Set([String(value), normalized, `${normalized}.0`])];
};

const runSelect = (sql, args) =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        sql,
        args,
        (_, resultSet) => {
          const rows = [];
          for (let i = 0; i < resultSet.rows.length; i++) rows.push(resultSet.rows.item(i));
          resolve(rows);
        },
        () => {
          resolve([]);
          return false;
        },
      );
    });
  });

const readLocalRows = async (table, objects) => {
  const lookups = SCOPED_LOOKUPS[table];
  const rows = new Map();
  if (!lookups) {
    (await runSelect(`SELECT * FROM ${table}`, [])).forEach(row => rows.set(rowKey(table, row), row));
    return rows;
  }
  for (const { column, valuesOf } of lookups) {
    const values = [
      ...new Set(
        objects.flatMap(row => valuesOf(row)).flatMap(value =>
          column === 'file_name' ? (value ? [String(value)] : []) : lookupVariants(value),
        ),
      ),
    ];
    for (let i = 0; i < values.length; i += MAX_LOOKUP_VALUES) {
      const chunk = values.slice(i, i + MAX_LOOKUP_VALUES);
      const found = await runSelect(
        `SELECT * FROM ${table} WHERE ${column} IN (${chunk.map(() => '?').join(', ')})`,
        chunk,
      );
      found.forEach(row => rows.set(rowKey(table, row), row));
    }
  }
  return rows;
};

const STEP_REFERENCE_TYPE = '102';

const readIdSet = async (table, column, ids) => {
  const values = [...new Set(ids.flatMap(lookupVariants))];
  const found = new Set();
  for (let i = 0; i < values.length; i += MAX_LOOKUP_VALUES) {
    const chunk = values.slice(i, i + MAX_LOOKUP_VALUES);
    const rows = await runSelect(
      `SELECT ${column} AS id FROM ${table} WHERE ${column} IN (${chunk.map(() => '?').join(', ')})`,
      chunk,
    );
    rows.forEach(row => found.add(normalizeId(row.id)));
  }
  return found;
};

const readPendingDeletes = async () => {
  const rows = await runSelect(
    "SELECT table_name, request_uri FROM Transactions WHERE server_sync = 0 AND table_name IN ('workorder_workflow Delete', 'Attachment Delete')",
    [],
  );
  const workflowIds = new Set();
  const attachmentIds = new Set();
  rows.forEach(({ table_name, request_uri }) => {
    const uri = String(request_uri ?? '');
    if (table_name === 'Attachment Delete') {
      const match = uri.match(/\/attachment\/attachment\/([^/?]+)\/delete/);
      if (match) attachmentIds.add(normalizeId(match[1]));
    } else {
      const match = uri.match(/[?&]work_order_workflow_id=([^&]+)/);
      if (match) workflowIds.add(normalizeId(decodeURIComponent(match[1])));
    }
  });
  return { workflowIds, attachmentIds };
};

const responseRowsOf = (responseTables, tableName) =>
  responseTables
    .filter(table => table?.tableName === tableName && Array.isArray(table.objects))
    .flatMap(table => table.objects);

const dropDeletedAndOrphanRows = async (changes, responseTables) => {
  const pending = await readPendingDeletes();
  const filterChanged = (table, keep) => {
    if (changes[table]) changes[table].changed = changes[table].changed.filter(item => keep(item.row));
  };

  const responseWorkflowIds = responseRowsOf(responseTables, 'work_order_workflow')
    .map(row => normalizeId(row.work_order_workflow_id))
    .filter(id => !pending.workflowIds.has(id));
  filterChanged('work_order_workflow', row => !pending.workflowIds.has(normalizeId(row.work_order_workflow_id)));

  const responseSteps = responseRowsOf(responseTables, 'work_order_workflow_step');
  const stepParentIds = [...new Set(responseSteps.map(row => normalizeId(row.work_order_workflow_id)))];
  const availableWorkflowIds = new Set([
    ...responseWorkflowIds,
    ...(await readIdSet('work_order_workflow', 'work_order_workflow_id', stepParentIds)),
  ]);
  pending.workflowIds.forEach(id => availableWorkflowIds.delete(id));
  const hasParentWorkflow = row => availableWorkflowIds.has(normalizeId(row.work_order_workflow_id));
  filterChanged('work_order_workflow_step', hasParentWorkflow);

  const isStepReference = row => normalizeId(row.reference_type) === STEP_REFERENCE_TYPE;
  const attachmentRows = responseRowsOf(responseTables, 'attachment');
  const linkRows = responseRowsOf(responseTables, 'attachment_link');
  const referencedStepIds = [...attachmentRows, ...linkRows]
    .filter(isStepReference)
    .map(row => normalizeId(row.reference_id));
  if (!referencedStepIds.length && !linkRows.length) return;

  const availableStepIds = new Set([
    ...responseSteps.filter(hasParentWorkflow).map(row => normalizeId(row.work_order_workflow_step_id)),
    ...(await readIdSet('work_order_workflow_step', 'work_order_workflow_step_id', referencedStepIds)),
  ]);
  const hasLiveReference = row =>
    !isStepReference(row) || availableStepIds.has(normalizeId(row.reference_id));

  const keepAttachment = row => !pending.attachmentIds.has(normalizeId(row.id)) && hasLiveReference(row);
  filterChanged('attachment', keepAttachment);

  const availableAttachmentIds = new Set([
    ...attachmentRows.filter(keepAttachment).map(row => normalizeId(row.id)),
    ...(await readIdSet('attachment', 'id', linkRows.map(row => normalizeId(row.attachment_id)))),
  ]);
  pending.attachmentIds.forEach(id => availableAttachmentIds.delete(id));
  filterChanged(
    'attachment_link',
    row => availableAttachmentIds.has(normalizeId(row.attachment_id)) && hasLiveReference(row),
  );
};

export const withoutDeletedWorkflowRows = async tables => {
  if (!Array.isArray(tables)) return tables;
  const workflowTable = 'work_order_workflow';
  const stepTable = 'work_order_workflow_step';
  if (!tables.some(table => [workflowTable, stepTable].includes(table?.tableName))) return tables;
  const { workflowIds: pendingWorkflowIds } = await readPendingDeletes();
  const isLiveWorkflow = row => !pendingWorkflowIds.has(normalizeId(row.work_order_workflow_id));
  const responseWorkflowIds = responseRowsOf(tables, workflowTable)
    .filter(isLiveWorkflow)
    .map(row => normalizeId(row.work_order_workflow_id));
  const stepParentIds = [
    ...new Set(responseRowsOf(tables, stepTable).map(row => normalizeId(row.work_order_workflow_id))),
  ];
  const availableWorkflowIds = new Set([
    ...responseWorkflowIds,
    ...(await readIdSet(workflowTable, 'work_order_workflow_id', stepParentIds)),
  ]);
  pendingWorkflowIds.forEach(id => availableWorkflowIds.delete(id));
  return tables.map(table => {
    if (!Array.isArray(table?.objects)) return table;
    if (table.tableName === workflowTable) return { ...table, objects: table.objects.filter(isLiveWorkflow) };
    if (table.tableName === stepTable) {
      return {
        ...table,
        objects: table.objects.filter(row => availableWorkflowIds.has(normalizeId(row.work_order_workflow_id))),
      };
    }
    return table;
  });
};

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
    const localRows = await readLocalRows(tableName, objects);
    const localByDedupeKey =
      tableName === 'attachment'
        ? new Map([...localRows.values()].map(row => [attachmentDedupeKey(row), row]))
        : null;
    const isAlreadyStored = row =>
      Boolean(localByDedupeKey) &&
      !localRows.has(rowKey(tableName, row)) &&
      localByDedupeKey.has(attachmentDedupeKey(row));
    const appliedMap = tableName === 'attachment' ? await loadAppliedEdits() : null;
    const isRowChanged = row => {
      const localRow = localRows.get(rowKey(tableName, row));
      return isChanged(tableName, row, localRow) || (Boolean(appliedMap) && hasNewerEdit(row, localRow, appliedMap));
    };
    changes[tableName] = {
      localRows,
      responseByKey: new Map(objects.map(row => [rowKey(tableName, row), row])),
      changed: objects
        .filter(row => !isAlreadyStored(row))
        .filter(isRowChanged)
        .map(row => ({
          row,
          operation: localRows.has(rowKey(tableName, row)) ? 'UPDATE' : 'INSERT',
        })),
    };
  }
  return changes;
};

const buildAttachmentEvents = changes => {
  const changedOf = table => changes[table]?.changed ?? [];
  const linksByAttachment = new Map();
  [...(changes.attachment_link?.responseByKey.values() ?? [])].forEach(link => {
    const attachmentId = normalizeId(link.attachment_id);
    linksByAttachment.set(attachmentId, [...(linksByAttachment.get(attachmentId) ?? []), link]);
  });

  const events = [];
  const pairedAttachmentIds = new Set();
  changedOf('attachment').forEach(item => {
    const attachmentId = normalizeId(item.row.id);
    pairedAttachmentIds.add(attachmentId);
    const links = linksByAttachment.get(attachmentId) ?? [];
    const attachmentEntry = entry('attachment', item.operation, [item.row]);
    events.push(links.length ? [attachmentEntry, entry('attachment_link', 'INSERT', links)] : [attachmentEntry]);
  });

  const unpairedLinks = changedOf('attachment_link')
    .filter(item => !pairedAttachmentIds.has(normalizeId(item.row.attachment_id)))
    .map(item => item.row);
  if (unpairedLinks.length) {
    events.push([entry('attachment_link', 'INSERT', unpairedLinks)]);
  }
  return events;
};

const responseAttachmentRows = changes => [...(changes.attachment?.responseByKey.values() ?? [])];

const buildActivityLineEvents = changes => {
  const rows = (changes.activity_line?.changed ?? []).map(item => item.row);
  return rows.length ? [[entry('activity_line', 'UPDATE', rows)]] : [];
};

const collectTables = async (response, tableNames) => {
  const responseTables = normalizeResponseTables(response);
  const tables = responseTables.filter(table => tableNames.includes(table?.tableName));
  if (!tables.length) return {};
  const changes = await collectChanges(tables);
  if (tableNames.some(name => ATTACHMENT_TABLES.includes(name))) {
    await dropDeletedAndOrphanRows(changes, responseTables);
  }
  return changes;
};

export const applyAttachmentSyncEvents = async (response, handleEvent) => {
  const changes = await collectTables(response, ATTACHMENT_TABLES);
  const events = buildAttachmentEvents(changes);
  for (const event of events) {
    await handleEvent(event);
  }
  await rememberAppliedEdits(responseAttachmentRows(changes));
  return events.length;
};

export const applyActivityLineSyncEvents = async (response, onApplied) => {
  const events = buildActivityLineEvents(await collectTables(response, ['activity_line']));
  for (const event of events) {
    for (const row of event[0].objects) {
      await upsertTimeSheet({ activity_line: row }).catch(error =>
        console.warn('[ModifiedWoSync] activity_line upsert failed', error?.message),
      );
    }
    await onApplied?.(event);
  }
  return events.length;
};

export const buildSyncEventsFromModifiedWo = async response => {
  const responseTables = normalizeResponseTables(response);
  const changes = await collectChanges(responseTables);
  await dropDeletedAndOrphanRows(changes, responseTables);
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

  events.push(...buildAttachmentEvents(changes));
  events.push(...buildActivityLineEvents(changes));
  events.push(...workOrderEvents);

  const silentTables = Object.entries(silentRows).map(([tableName, objects]) => ({ tableName, objects }));
  return { events, silentTables, attachmentRows: responseAttachmentRows(changes) };
};

export const applyModifiedWoResponse = async (response, routeUpdateEvent) => {
  const { events, silentTables, attachmentRows } = await buildSyncEventsFromModifiedWo(response);
  if (silentTables.length) {
    await insertOrReplaceBulkObjects(silentTables);
  }
  for (const event of events) {
    await routeUpdateEvent(event);
  }
  await rememberAppliedEdits(attachmentRows);
  return { events: events.length, silentTables: silentTables.length };
};
