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
import { savePartsToCartAsync } from '../../../services/PartsService';
import { generateUuiduuidv4 } from '../../../services/Uuid';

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

// Saves the kept parts to the work order, as the Parts screen's Save does.
// Returns { ok, offline, count, error }.
export const addSuggestedParts = async (workOrderId, parts) => {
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
  usePartsStore.getState().notifyPartsChanged(workOrderId);
  return { ok: true, offline: !!response?.offline, count: keep.length };
};
