import {CATALOG_TYPE} from '../../catalogs/catalogTypes';
import {PROPOSAL_ITEM_TYPE} from '../proposals/proposalItemTypes';
import {LINE_ITEMS_FROM_CATALOG, toLineItem, toLineItemRequest} from './proposalModel';

/**
 * The Registry cart is every line item of the estimate: the lines of each
 * proposal plus items added to the cart directly (no proposal). Entry shape:
 *   { key, lineItemId, proposalId (null = cart only), proposalName, catalogId,
 *     type: CATALOG_TYPE, item: catalog row shape the cards / details pages read, quantity }
 */

/** Line type -> the cart group (catalog) it shows under. */
const CATALOG_OF_LINE_TYPE = {
  [PROPOSAL_ITEM_TYPE.PART]: CATALOG_TYPE.PARTS,
  [PROPOSAL_ITEM_TYPE.LABOR]: CATALOG_TYPE.LABOR,
  [PROPOSAL_ITEM_TYPE.FLAT_RATE]: CATALOG_TYPE.FLAT_RATE,
  [PROPOSAL_ITEM_TYPE.MISC]: CATALOG_TYPE.MISC,
};

/** Labor line without a catalogs item: the labor catalog item shape from the line itself. */
const toManualLaborItem = lineItem => ({
  id: String(lineItem.lineItemId),
  catalogId: null,
  name: lineItem.name || lineItem.description || '',
  category: '',
  description: lineItem.description ?? '',
  price: Number(lineItem.unitPrice) || 0,
  cost: Number(lineItem.cost) || 0,
  hours: null,
  isActive: true,
});

/** Manual (flat rate / misc) line: the parts catalog row shape the cart card reads. */
const toManualItem = lineItem => ({
  description: lineItem.name || lineItem.description,
  net_price: Number(lineItem.unitPrice) || 0,
});

/** Line items API row (GET /Proposal/LineItems, estimate cart) -> cart entry. */
export const toCartEntry = row => {
  const lineItem = toLineItem(row);
  const type = CATALOG_OF_LINE_TYPE[lineItem.type] ?? CATALOG_TYPE.PARTS;
  let item = lineItem.source;
  if (!item) {
    item = type === CATALOG_TYPE.LABOR ? toManualLaborItem(lineItem) : toManualItem(lineItem);
  }
  return {
    key: lineItem.key,
    lineItemId: lineItem.lineItemId,
    proposalId: row.proposal_id ?? null,
    proposalName: row.proposal_name ?? null,
    lineType: lineItem.type,
    catalogId: lineItem.catalogId,
    type,
    item,
    quantity: lineItem.quantity,
  };
};

/**
 * A catalog's hand-back ({ type, items }) -> `items` for POST /Proposal/LineItems
 * on the estimate itself (cart only). A part, flat rate, labor or misc catalog item already
 * in the cart outside any proposal gets its quantity raised instead of a second line.
 */
export const toCartLineItemRequests = ({type, items = []}, cartEntries = []) => {
  const toPickedLineItem = LINE_ITEMS_FROM_CATALOG[type];
  if (!toPickedLineItem) {
    return [];
  }
  const cartOnly = cartEntries.filter(entry => entry.proposalId == null);
  // New lines go after the cart's own lines (toLineItemRequest numbers from index + 1).
  let nextIndex = cartOnly.length;
  return items.map(toPickedLineItem).map(lineItem => {
    const existing =
      lineItem.catalogId != null
        ? cartOnly.find(
            entry => entry.lineType === lineItem.type && entry.catalogId === lineItem.catalogId,
          )
        : undefined;
    if (existing) {
      return {
        line_item_id: existing.lineItemId,
        quantity: existing.quantity + (Number(lineItem.quantity) || 1),
      };
    }
    return toLineItemRequest(lineItem, nextIndex++);
  });
};

// Labor / misc catalog items carry `price`; parts and typed-in lines `net_price`.
export const cartEntryUnitPrice = entry => Number(entry.item?.price ?? entry.item?.net_price) || 0;

export const cartTotal = (entries = []) =>
  entries.reduce((sum, entry) => sum + cartEntryUnitPrice(entry) * entry.quantity, 0);

/** Cart "Categories" view: one group per catalog, in this order. */
export const CART_GROUP_TYPES = [
  CATALOG_TYPE.PARTS,
  CATALOG_TYPE.FLAT_RATE,
  CATALOG_TYPE.LABOR,
  CATALOG_TYPE.MISC,
];

/** Entries split by catalog -> [{ type, entries, subtotal }]; empty groups left out. */
export const groupCartEntries = (entries = []) =>
  CART_GROUP_TYPES.map(type => {
    const groupEntries = entries.filter(entry => entry.type === type);
    return {type, entries: groupEntries, subtotal: cartTotal(groupEntries)};
  }).filter(group => group.entries.length > 0);
