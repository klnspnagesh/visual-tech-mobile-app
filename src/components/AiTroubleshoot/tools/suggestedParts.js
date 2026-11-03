// Parts the AI picks for a work order. The device's side: its own catalog
// (the `parts` table, per warehouse, with stock) is searched for the AI's terms
// and sent along as candidates; the picks come back with stock looked up here;
// and the ones the technician keeps are saved through the Parts screen's own
// save (savePartsToCartAsync), so they sync, or queue offline, like any add.

import db from '../../../sqlDatabase/SqliteMainDb';
import { useLoginDetailsStore } from '../../../store/globalStore';
import usePartsStore from '../../../store/PartsStore';
import Strings from '../../../utils/Strings';
import { notesTagsTypes, partsCostMethod } from '../../../utils/constants';
import { savePartsToCartAsync, getRegistryDataAync } from '../../../services/PartsService';
import { generateUuiduuidv4 } from '../../../services/Uuid';
import {
  getRegistryCartSnapshot,
  getRegistryCartItems,
} from '../../../sqlDatabase/LocalDbComponents/DbRegistryCart';
import {
  recordAiAddedParts,
  getAiAddedParts,
  setAiAddedPartLineId,
} from '../../../sqlDatabase/LocalDbComponents/DbAiAddedParts';
import InternetConnectionCheck from '../../molecules/InternetConnectionCheck';

const CANDIDATES_PER_TERM = 15;

const rows = (sql, params) =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        sql,
        params,
        (_tx, res) => {
          const out = [];
          for (let i = 0; i < res.rows.length; i++) out.push(res.rows.item(i));
          resolve(out);
        },
        () => resolve([]),
      );
    });
  });

const sponsorId = () => useLoginDetailsStore.getState()?.[Strings.SPONSOR] || 0;
const defaultWarehouse = () => useLoginDetailsStore.getState()?.[Strings.WAREHOUSECODE] || '';

const termWords = term =>
  String(term || '')
    .split(/[\s,;]+/)
    .map(w => w.trim())
    .filter(w => w.length >= 2)
    .slice(0, 5);

// One row per part: the technician's own warehouse when it stocks the part,
// else the warehouse with the most on hand.
const bestRowPerPart = list => {
  const own = defaultWarehouse();
  const byPart = {};
  list.forEach(row => {
    const current = byPart[row.part_number];
    const better =
      !current ||
      (row.whs_code === own && current.whs_code !== own) ||
      (current.whs_code !== own && Number(row.quantity_on_hand || 0) > Number(current.quantity_on_hand || 0));
    if (better) byPart[row.part_number] = row;
  });
  return byPart;
};

// The device catalog's matches for the AI's terms: every word of a term in the
// description, or the term as a part number.
export const findDeviceParts = async terms => {
  const found = [];
  for (const term of terms || []) {
    const words = termWords(term);
    if (words.length === 0) continue;
    const byWords = words.map(() => 'description LIKE ?').join(' AND ');
    const matches = await rows(
      `SELECT part_number, description, whs_code, quantity_on_hand, cost_method FROM parts
        WHERE sponsor_id = ? AND (part_number LIKE ? OR (${byWords}))
        LIMIT ${CANDIDATES_PER_TERM * 3}`,
      [sponsorId(), `%${term}%`, ...words.map(w => `%${w}%`)],
    );
    found.push(...matches);
  }
  return Object.values(bestRowPerPart(found))
    .slice(0, CANDIDATES_PER_TERM * 3)
    .map(row => ({
      part_number: row.part_number,
      description: row.description,
      quantity_on_hand: row.quantity_on_hand == null ? null : Number(row.quantity_on_hand),
    }));
};

// The AI's picks with what this device knows: warehouse, stock and whether
// the part is serial-tracked (those need serials picked on the Parts screen).
export const withDeviceStock = async parts => {
  const numbers = (parts || []).map(p => p.part_number).filter(Boolean);
  if (numbers.length === 0) return [];
  const stock = bestRowPerPart(
    await rows(
      `SELECT part_number, description, whs_code, quantity_on_hand, cost_method FROM parts
        WHERE sponsor_id = ? AND part_number IN (${numbers.map(() => '?').join(',')})`,
      [sponsorId(), ...numbers],
    ),
  );
  return parts.map(part => {
    const row = stock[part.part_number];
    const costMethod = row?.cost_method == null ? '' : String(row.cost_method);
    const serialized = partsCostMethod.includes(costMethod);
    return {
      ...part,
      description: part.description || row?.description || '',
      whscode: row?.whs_code || defaultWarehouse(),
      onHand: row?.quantity_on_hand == null ? null : Number(row.quantity_on_hand),
      inCatalog: !!row,
      costMethod,
      serialized,
      // Serial-tracked parts cannot be added without picking serials.
      selected: !serialized,
    };
  });
};

// The cart lines PartsCreate made, from each item's vt_response (a JSON string).
const createdLines = response =>
  (Array.isArray(response?.data) ? response.data : [])
    .map(item => {
      try {
        return JSON.parse(item?.vt_response || 'null')?.data;
      } catch (e) {
        return null;
      }
    })
    .filter(line => line?.part_number);

// Saves the kept parts to the work order, as the Parts screen's Save does, and
// records them as the conversation's (see loadAiAddedParts).
// Returns { ok, offline, count, error }.
export const addSuggestedParts = async (workOrderId, parts, sessionId) => {
  const keep = (parts || []).filter(p => p.selected && !p.serialized && Number(p.quantity) > 0);
  if (!workOrderId || keep.length === 0) return { ok: false, count: 0, error: 'Pick at least one part.' };
  const payload = keep.map(part => ({
    itemno: part.part_number,
    description: part.description,
    whscode: part.whscode,
    cost_method: part.costMethod,
    serialnumbers: [],
    qtyshipped: Number(part.quantity),
    schrowid: 0,
    reference_type: String(notesTagsTypes.work_order),
    userid: useLoginDetailsStore.getState()?.[Strings.USERINTERFACENUMBER],
    wono: String(workOrderId),
    interface_number: '0',
    line_item_id: 0,
  }));
  const response = await savePartsToCartAsync(payload, await generateUuiduuidv4());
  if (response?.success === false) {
    return { ok: false, count: 0, error: response?.message || 'The parts could not be added.' };
  }
  // Queued offline there is no line id yet; it is filled in once the cart is
  // read with the part in it.
  const lines = createdLines(response);
  await recordAiAddedParts(
    sessionId,
    workOrderId,
    keep.map(part => {
      const line = lines.find(l => String(l.part_number).trim() === String(part.part_number).trim());
      return {
        part_number: part.part_number,
        line_item_id: line?.line_item_id ?? null,
        description: part.description,
      };
    }),
  );
  usePartsStore.getState().notifyPartsChanged(workOrderId);
  return { ok: true, offline: !!response?.offline, count: keep.length };
};

// The parts the AI added in this conversation that are still on their work
// order, with the quantity the work order has now: the work order's cart (the
// Registry tab's own read, or its cached copy offline, plus parts still
// queued) narrowed to the lines recorded at add time. A line removed from the
// work order drops out. interfaceNumberOf resolves a work order id to the
// number the cart is read by.
export const loadAiAddedParts = async (sessionId, interfaceNumberOf) => {
  const added = await getAiAddedParts(sessionId);
  if (added.length === 0) return [];
  const out = [];
  for (const wono of [...new Set(added.map(a => a.wono))]) {
    let cart = null;
    if (await InternetConnectionCheck()) {
      try {
        const number = await interfaceNumberOf(wono);
        if (number) cart = await getRegistryDataAync(number);
      } catch (e) {
        cart = null;
      }
    }
    if (!Array.isArray(cart)) cart = await getRegistryCartSnapshot(wono);
    const synced = cart.filter(
      item => partsCostMethod.includes(String(item?.cost_method ?? '')) || Number(item?.line_item_count || 0) > 0,
    );
    const pending = await getRegistryCartItems(wono);
    for (const row of added.filter(a => a.wono === wono)) {
      const samePart = item => String(item.part_number).trim() === String(row.part_number).trim();
      const line =
        (row.line_item_id && synced.find(item => String(item.line_item_id) === String(row.line_item_id))) ||
        synced.find(samePart);
      if (line) {
        if (!row.line_item_id && line.line_item_id != null) {
          setAiAddedPartLineId(sessionId, wono, row.part_number, line.line_item_id);
        }
        out.push({
          part_number: row.part_number,
          description: line.description || row.description,
          quantity: Number(line.line_item_count || 0),
          pending: false,
        });
        continue;
      }
      const queued = pending.find(samePart);
      if (queued) {
        out.push({
          part_number: row.part_number,
          description: queued.description || row.description,
          quantity: Number(queued.line_item_count || 0),
          pending: true,
        });
      }
    }
  }
  return out;
};
