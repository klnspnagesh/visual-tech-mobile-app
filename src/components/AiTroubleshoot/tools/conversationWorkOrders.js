// The work orders a conversation is talking about, for a conversation that is
// not tied to one (started away from any record) when a workflow is to be
// built. Matched on what was said: an equipment serial or model number, or a
// work order number. The technician picks one before anything is built; this
// only finds the candidates.
//
//   findConversationWorkOrders - on this device. A piece of equipment on
//     several work orders gives one candidate per work order.
//   searchServerWorkOrders - Global Search, for work orders (or customers and
//     their equipment) that were never downloaded to this device.
//   prepareWorkOrderCandidate - downloads a server candidate the way Global
//     Search does, so the workflow can be built on it.

import db from '../../../sqlDatabase/SqliteMainDb';
import { getRolePermission } from '../../../utils/rolePermissions';
import { useLoginDetailsStore } from '../../../store/globalStore';
import Strings from '../../../utils/Strings';
import { GlobalSearchAsync } from '../../../services/GlobalSearchServices';
import {
  downloadWorkOrder,
  parseWorkOrderAssignments,
  pickOwnAssignment,
} from '../../../services/WorkOrderDownload';

const MAX_CANDIDATES = 8;
const MAX_TOKENS = 200;
// Global Search calls per lookup: the most identifier-like terms said.
const MAX_SERVER_TERMS = 3;
// How much each kind of match counts towards a work order.
const SCORE = { serial: 3, workOrderNumber: 3, model: 1 };

const wholeId = id => (id == null || id === '' ? '' : String(Math.trunc(Number(id))));

const readRows = (sql, params) =>
  new Promise(resolve => {
    db.readTransaction(tx => {
      tx.executeSql(
        sql,
        params,
        (_tx, res) => {
          const rows = [];
          for (let i = 0; i < res.rows.length; i++) rows.push(res.rows.item(i));
          resolve(rows);
        },
        () => {
          resolve([]);
          return false;
        },
      );
    });
  });

const textOf = messages =>
  (messages || [])
    .map(m => String(m?.content ?? ''))
    .join(' ')
    .toLowerCase();

// Serials and models read off dataplate photos in the conversation
// (readDataplatePhoto), whole: a model like "EEE-143 FFFX ST" has spaces, so
// its words alone would never match it. Serials first - they are unique.
const photoFactsOf = messages => {
  const photos = (messages || []).flatMap(m => m?.photos || []).map(p => p?.dataplate).filter(Boolean);
  return [
    ...new Set(
      [...photos.map(d => d.serial), ...photos.map(d => d.model)]
        .map(v => String(v || '').trim().toLowerCase())
        .filter(v => v.length >= 3),
    ),
  ];
};

// Words that could be a serial or model number, and digit runs that could be a
// work order number ("WO-401645", "#401645").
const tokensOf = messages => {
  const text = textOf(messages);
  const words = [
    ...new Set([...photoFactsOf(messages), ...text.split(/[^a-z0-9\-_./]+/).filter(w => w.length >= 3)]),
  ].slice(0, MAX_TOKENS);
  const numbers = [...new Set(text.match(/\d{5,}/g) || [])].slice(0, MAX_TOKENS);
  return { words, numbers };
};

const placeholders = list => list.map(() => '?').join(', ');

const canFindWorkOrders = () => getRolePermission('workOrders.details.view');

// On this device: [{ source: 'device', workOrderId, interfaceNumber, name,
// status, date, equipment }], best match first, then newest.
export const findConversationWorkOrders = async messages => {
  if (!canFindWorkOrders()) return [];
  const { words, numbers } = tokensOf(messages);
  const found = new Map();
  const add = (row, equipment, kind) => {
    const key = wholeId(row.work_order_id);
    const entry = found.get(key) || {
      source: 'device',
      workOrderId: key,
      interfaceNumber: wholeId(row.interface_number) || key,
      name: row.wo_name || '',
      status: row.status || '',
      date: row.work_order_date || '',
      equipment: null,
      score: 0,
    };
    entry.score += SCORE[kind];
    // The equipment that matched is what the workflow is about.
    if (equipment && !entry.equipment) entry.equipment = equipment;
    found.set(key, entry);
  };

  if (words.length) {
    const rows = await readRows(
      `SELECT w.work_order_id, w.interface_number, w.name AS wo_name, w.status, w.work_order_date,
              e.equipment_id, e.equipment_type, e.model_number, e.serial_number, e.location, e.note,
              LOWER(TRIM(e.serial_number)) AS serial_key
         FROM equipment e
         JOIN work_order_equipment we ON we.equipment_id = e.equipment_id
         JOIN work_order w ON CAST(w.work_order_id AS INTEGER) = CAST(we.work_order_id AS INTEGER)
        WHERE LOWER(TRIM(e.serial_number)) IN (${placeholders(words)})
           OR LOWER(TRIM(e.model_number)) IN (${placeholders(words)})`,
      [...words, ...words],
    );
    const said = new Set(words);
    rows.forEach(row => {
      const equipment = {
        equipment_id: row.equipment_id,
        equipment_type: row.equipment_type,
        model_number: row.model_number,
        serial_number: row.serial_number,
        location: row.location,
        note: row.note,
      };
      add(row, equipment, row.serial_key && said.has(row.serial_key) ? 'serial' : 'model');
    });
  }

  if (numbers.length) {
    const rows = await readRows(
      `SELECT work_order_id, interface_number, name AS wo_name, status, work_order_date FROM work_order
        WHERE CAST(interface_number AS INTEGER) IN (${placeholders(numbers)})
           OR CAST(work_order_id AS INTEGER) IN (${placeholders(numbers)})`,
      [...numbers, ...numbers],
    );
    rows.forEach(row => add(row, null, 'workOrderNumber'));
  }

  return [...found.values()]
    .sort((a, b) => b.score - a.score || String(b.date).localeCompare(String(a.date)))
    .slice(0, MAX_CANDIDATES)
    .map(({ score, ...candidate }) => candidate);
};

// Every work order on this device with its customer, newest first, for picking
// which one to diagnose when the assistant is opened away from any record:
// [{ workOrderId, interfaceNumber, name, status, date, customerId, customerName }].
export const listWorkOrdersForAi = async () => {
  if (!canFindWorkOrders()) return [];
  const rows = await readRows(
    `SELECT w.work_order_id, w.interface_number, w.name AS wo_name, w.status, w.work_order_date,
            w.customer_id, c.name AS customer_name
       FROM work_order w
       LEFT JOIN customer c ON CAST(c.customer_id AS INTEGER) = CAST(w.customer_id AS INTEGER)
      ORDER BY w.work_order_date DESC, CAST(w.interface_number AS INTEGER) DESC`,
    [],
  );
  return rows.map(row => ({
    workOrderId: wholeId(row.work_order_id),
    interfaceNumber: wholeId(row.interface_number) || wholeId(row.work_order_id),
    name: row.wo_name || '',
    status: row.status || '',
    date: row.work_order_date || '',
    customerId: wholeId(row.customer_id),
    customerName: row.customer_name || '',
  }));
};

// What to look up on the server: what the technician typed first, then the
// AI's replies; terms that look like an identifier (a digit in them, or a long
// number), not ordinary words.
const serverTermsOf = messages => {
  const ordered = [
    ...(messages || []).filter(m => m?.role === 'user'),
    ...(messages || []).filter(m => m?.role !== 'user'),
  ];
  // A dataplate photo's serial and model are the best terms there are.
  const terms = photoFactsOf(messages).slice(0, MAX_SERVER_TERMS);
  for (const term of textOf(ordered).split(/[^a-z0-9\-_./]+/)) {
    if (terms.length >= MAX_SERVER_TERMS) break;
    const cleaned = term.replace(/^(wo|#)-?/, '');
    if (cleaned.length >= 4 && /\d/.test(cleaned) && !terms.includes(cleaned)) terms.push(cleaned);
    if (terms.length >= MAX_SERVER_TERMS) break;
  }
  return terms;
};

// Global Search: { candidates: [{ source: 'server', workOrderId,
// interfaceNumber, name, customerName, status, term, item }], equipment:
// [{ equipment_type, serial_number, model_number }] } - equipment the search
// found with no work order to build on.
export const searchServerWorkOrders = async messages => {
  if (!canFindWorkOrders()) return { candidates: [], equipment: [] };
  const sponsorId = String(useLoginDetailsStore.getState()?.[Strings.SPONSOR] ?? '');
  const byId = new Map();
  const equipment = [];
  for (const term of serverTermsOf(messages)) {
    const res = await GlobalSearchAsync({ SearchTerm: term, SponsorId: sponsorId, PageNo: '1', PageCount: '10' });
    (res?.work_orders || []).forEach(item => {
      const key = wholeId(item?.work_order_id);
      if (!key || byId.has(key)) return;
      byId.set(key, {
        source: 'server',
        workOrderId: key,
        interfaceNumber: wholeId(item?.interface_number) || key,
        name: item?.name || '',
        customerName: item?.customer_name || '',
        status: item?.status || '',
        term,
        item,
      });
    });
    (res?.equipment || []).forEach(e =>
      equipment.push({ equipment_type: e?.equipment_type, serial_number: e?.serial_number, model_number: e?.model_number }),
    );
  }
  // A result already on this device is built on directly, without a download.
  const candidates = [...byId.values()].slice(0, MAX_CANDIDATES);
  if (candidates.length) {
    const ids = candidates.map(c => c.workOrderId);
    const local = await readRows(
      `SELECT work_order_id FROM work_order WHERE CAST(work_order_id AS INTEGER) IN (${placeholders(ids)})`,
      ids,
    );
    const onDevice = new Set(local.map(r => wholeId(r.work_order_id)));
    candidates.forEach(c => {
      if (onDevice.has(c.workOrderId)) c.source = 'device';
    });
  }
  return { candidates, equipment };
};

// The equipment on a work order that the conversation is about: the one whose
// serial or model was said, else the only one.
const equipmentFor = async (workOrderId, messages) => {
  const rows = await readRows(
    `SELECT e.equipment_id, e.equipment_type, e.model_number, e.serial_number, e.location, e.note
       FROM work_order_equipment we JOIN equipment e ON e.equipment_id = we.equipment_id
      WHERE CAST(we.work_order_id AS INTEGER) = CAST(? AS INTEGER)`,
    [workOrderId],
  );
  const text = [textOf(messages), ...photoFactsOf(messages)].join(' ');
  const said = rows.find(e =>
    [e.serial_number, e.model_number].some(v => v && String(v).trim().length >= 3 && text.includes(String(v).trim().toLowerCase())),
  );
  return said || (rows.length === 1 ? rows[0] : null);
};

// Ready to build on: { workOrderId, equipment }. A server candidate is
// downloaded first, for the signed-in technician's assignment when it has one
// (else its first; the workflow belongs to the work order, not an assignment).
// Throws with a message to show when it cannot be.
export const prepareWorkOrderCandidate = async (candidate, messages) => {
  if (candidate.source === 'server') {
    const assignments = parseWorkOrderAssignments(candidate.item);
    const assignment = pickOwnAssignment(assignments) ?? assignments[0];
    if (!assignment) throw new Error(`Work order ${candidate.interfaceNumber} has no assignment to download.`);
    const downloaded = await downloadWorkOrder(candidate.item, assignment, 'ai_assistant');
    if (!downloaded?.navParams?.sono) throw new Error(`Work order ${candidate.interfaceNumber} could not be downloaded.`);
    const workOrderId = wholeId(downloaded.navParams.sono);
    return { workOrderId, equipment: await equipmentFor(workOrderId, messages) };
  }
  return {
    workOrderId: candidate.workOrderId,
    equipment: candidate.equipment ?? (await equipmentFor(candidate.workOrderId, messages)),
  };
};
