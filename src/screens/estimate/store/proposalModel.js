import Strings from '../../../utils/Strings';
import {useLoginDetailsStore} from '../../../store/globalStore';
import {PROPOSAL_REFERENCE_TYPE} from '../../../services/ProposalService';
import {CATALOG_TYPE} from '../../catalogs/catalogTypes';
import {toLaborCatalogItem} from '../../catalogs/labor/laborCatalogModel';
import {PROPOSAL_ITEM_TYPE, PROPOSAL_ITEM_TYPES} from '../proposals/proposalItemTypes';
import {sectionTotal} from '../proposals/proposalTotals';

// iOS stores downloaded ids as '65.0' while the line items API sends 65: use the number everywhere.
const toServerId = id => (id != null && id !== '' && Number.isFinite(Number(id)) ? Number(id) : id);

export const proposalSectionKey = proposalId => `proposal-${toServerId(proposalId)}`;
export const lineItemKey = lineItemId => `line-${lineItemId}`;

/**
 * Stored proposal row -> Edit Proposals section. Line items come from the
 * line items API (`lineItems`); without them the section in memory
 * (`existing`) keeps its own. The optional / customer-view flags are not on
 * the backend yet, so they are always kept from `existing`.
 */
export const toProposalSection = (row, existing, lineItems) => ({
  key: proposalSectionKey(row.proposal_id),
  proposalId: toServerId(row.proposal_id),
  name: row.name ?? '',
  grossAmount: Number(row.gross_amount) || 0,
  isOptional: existing?.isOptional ?? false,
  ...(existing?.isCustomerVisible === false ? {isCustomerVisible: false} : null),
  lineItems: lineItems ?? existing?.lineItems ?? [],
});

/**
 * Section -> ProposalDataDto for POST /CommonIntegrations/Proposal.
 * proposal_id 0 creates. Charges and tax are worked out server side later;
 * gross_amount carries the app's own total (the line items save resets it to
 * the sum of the saved lines).
 */
export const toProposalRequestData = (section, estimateId) => ({
  proposal_id: section.proposalId ?? 0,
  reference_type: PROPOSAL_REFERENCE_TYPE,
  reference_id: Number(estimateId),
  name: section.name.trim(),
  description: '',
  note: '',
  proposal_type: '',
  status: '',
  active: true,
  technician_code: String(useLoginDetailsStore.getState()?.[Strings.TECH_ID] ?? ''),
  interface_number: '',
  icon_id: 0,
  extra_charge_1: 0,
  extra_charge_2: 0,
  extra_charge_3: 0,
  extra_charge_4: 0,
  extra_charge_5: 0,
  extra_charge_6: 0,
  extra_charge_7: 0,
  extra_charge_8: 0,
  extra_charge_9: 0,
  extra_charge_10: 0,
  tax_amount: 0,
  gross_amount: sectionTotal(section),
});

/** New sections, and saved ones whose name or total changed since `savedSection`. */
export const needsProposalSave = (section, savedSection) =>
  !section.proposalId ||
  !savedSection ||
  section.name.trim() !== savedSection.name.trim() ||
  sectionTotal(section) !== sectionTotal(savedSection);

// Line items
// A proposal's lines are work_order_line rows (reference_type 111, reference_id =
// proposal_id); the API's line_type is the app's PROPOSAL_ITEM_TYPE value.

const KNOWN_ITEM_TYPES = PROPOSAL_ITEM_TYPES.map(itemType => itemType.type);

/** Same key the parts catalog pick gets (part number + warehouse), so picking it again adds to it. */
export const partCatalogId = (partNumber, warehouseCode) => `${partNumber}${warehouseCode ?? ''}`;

/** Service catalog (labor / flat rate / miscellaneous) pick -> proposal line item of `type`. */
const toServiceLineItem = (type, pick) => ({
  type,
  catalogId: pick.catalogId,
  name: pick.name,
  description: pick.description,
  unitPrice: pick.price,
  cost: pick.cost,
  quantity: pick.quantity,
  source: pick,
});

/** Labor catalog pick -> proposal line item. */
export const toLaborLineItem = pick => toServiceLineItem(PROPOSAL_ITEM_TYPE.LABOR, pick);

/** Miscellaneous catalog pick -> proposal line item. */
export const toMiscLineItem = pick => toServiceLineItem(PROPOSAL_ITEM_TYPE.MISC, pick);

/** Flat rate catalog pick -> proposal line item. */
export const toFlatRateLineItem = pick => toServiceLineItem(PROPOSAL_ITEM_TYPE.FLAT_RATE, pick);

/** Line types that can point at a catalogs item (catalog_id). */
const SERVICE_LINE_TYPES = [PROPOSAL_ITEM_TYPE.LABOR, PROPOSAL_ITEM_TYPE.FLAT_RATE, PROPOSAL_ITEM_TYPE.MISC];

/** Parts catalog (PartsScreen in returnTo mode) cart row -> proposal line item. */
export const toPartLineItem = part => ({
  type: PROPOSAL_ITEM_TYPE.PART,
  catalogId: partCatalogId(part.part_number, part.WhsCode),
  name: part.description || part.manufacturer_description || part.part_number,
  partNumber: part.part_number,
  mfrPartNumber: part.manufacturer_code,
  warehouseCode: part.WhsCode,
  unitPrice: Number(part.net_price) || 0,
  quantity: Number(part.line_item_count) || 1,
  source: part,
});

/** Catalog hand-back type -> line item builder. */
export const LINE_ITEMS_FROM_CATALOG = {
  [CATALOG_TYPE.LABOR]: toLaborLineItem,
  [CATALOG_TYPE.PARTS]: toPartLineItem,
  [CATALOG_TYPE.MISC]: toMiscLineItem,
  [CATALOG_TYPE.FLAT_RATE]: toFlatRateLineItem,
};

/** The parts catalog row shape (PartsDetails / cart cards) for a stored part line. */
export const toPartCatalogItem = row => ({
  part_number: row.part_number,
  description: row.name || row.description,
  manufacturer_code: row.manufacturer_part_number,
  WhsCode: row.warehouse_code,
  net_price: Number(row.net_price) || 0,
  quantity_on_hand: Number(row.warehouse_available_quantity) || 0,
});

/**
 * The service catalog item (toLaborCatalogItem shape - Labor / Miscellaneous
 * details page, cart card) for a stored labor, flat rate or misc line picked from a
 * catalog: the catalogs row's own values where the line has them, else the line's.
 */
export const toServiceCatalogItemFromLine = row =>
  toLaborCatalogItem({
    catalog_id: row.catalog_id,
    interface_number: row.catalog_interface_number,
    service_name: row.catalog_service_name || row.name,
    service_category: row.catalog_service_category,
    description: row.description,
    regular_rate: row.net_price,
    cost: row.cost,
    hours: row.catalog_hours,
    status: row.catalog_status,
  });

/** Line items API row -> proposal line item (useProposalDraft shape). */
export const toLineItem = row => {
  const type = KNOWN_ITEM_TYPES.includes(row.line_type) ? row.line_type : PROPOSAL_ITEM_TYPE.PART;
  const isPart = type === PROPOSAL_ITEM_TYPE.PART && Boolean(row.part_number);
  // Labor / flat rate / misc picked from a catalog (a typed-in flat rate or misc line has no catalog_id).
  const isCatalogService = SERVICE_LINE_TYPES.includes(type) && row.catalog_id != null;
  let catalogId = null;
  if (isPart) {
    catalogId = partCatalogId(row.part_number, row.warehouse_code);
  } else if (isCatalogService) {
    catalogId = row.catalog_id;
  }
  let source;
  if (isPart) {
    source = toPartCatalogItem(row);
  } else if (isCatalogService) {
    source = toServiceCatalogItemFromLine(row);
  }
  return {
    key: lineItemKey(row.line_item_id),
    lineItemId: row.line_item_id,
    type,
    // Same id a catalog pick gets, so picking the item again adds to this line.
    catalogId,
    name: row.name ?? row.description ?? row.part_number ?? '',
    description: row.description ?? undefined,
    partNumber: row.part_number ?? undefined,
    mfrPartNumber: row.manufacturer_part_number ?? undefined,
    warehouseCode: row.warehouse_code ?? undefined,
    unitPrice: Number(row.net_price) || 0,
    cost: row.cost == null ? undefined : Number(row.cost),
    quantity: Number(row.quantity) || 1,
    ...(source ? {source} : null),
  };
};

/**
 * Proposal line item -> one `items` entry of POST /Proposal/LineItems.
 * line_item_id 0 adds; line_number keeps the order shown in the section.
 * Undefined fields are left out, so an update does not clear them.
 */
export const toLineItemRequest = (lineItem, index) => ({
  line_item_id: lineItem.lineItemId ?? 0,
  line_type: lineItem.type,
  line_number: index + 1,
  part_number: lineItem.partNumber,
  // Labor / flat rate / misc: the catalogs item it was picked from (required for labor; none on a typed-in line).
  catalog_id: SERVICE_LINE_TYPES.includes(lineItem.type) ? lineItem.catalogId ?? undefined : undefined,
  warehouse_code: lineItem.warehouseCode,
  name: lineItem.name ?? '',
  description: lineItem.description,
  quantity: Math.max(Number(lineItem.quantity) || 1, 1),
  net_price: Number(lineItem.unitPrice) || 0,
  cost: lineItem.cost,
});

/** The fields a save sends, to tell whether a section's lines changed. */
const lineItemSignature = lineItem => [
  lineItem.key,
  lineItem.type,
  lineItem.name ?? '',
  lineItem.description ?? '',
  lineItem.partNumber ?? '',
  lineItem.warehouseCode ?? '',
  Number(lineItem.unitPrice) || 0,
  Number(lineItem.quantity) || 0,
];

/** True when the section's lines differ from `savedSection`'s (added, removed, edited or reordered). */
export const lineItemsChanged = (section, savedSection) => {
  const current = section.lineItems ?? [];
  const saved = savedSection?.lineItems ?? [];
  return JSON.stringify(current.map(lineItemSignature)) !== JSON.stringify(saved.map(lineItemSignature));
};

/** Server ids of `savedSection`'s lines that are no longer in `section`. */
export const removedLineItemIds = (section, savedSection) => {
  const kept = new Set((section.lineItems ?? []).map(lineItem => lineItem.lineItemId).filter(Boolean));
  return (savedSection?.lineItems ?? [])
    .map(lineItem => lineItem.lineItemId)
    .filter(lineItemId => lineItemId && !kept.has(lineItemId));
};
