import {PROPOSAL_ITEM_TYPES} from './proposalItemTypes';
import {renameText} from '../../../Hooks/usePageNames';

/**
 * Proposal totals the app can work out on its own. Tax and discounts are
 * server-side (see the proposal API plan) and are not calculated here.
 */
export const lineItemTotal = lineItem =>
  (Number(lineItem?.unitPrice) || 0) * (Number(lineItem?.quantity) || 0);

export const sumLineItems = lineItems =>
  (lineItems ?? []).reduce((sum, lineItem) => sum + lineItemTotal(lineItem), 0);

// A section whose lines are not loaded yet (or failed to load) shows the
// total the server has for it (proposal.gross_amount = sum of its saved lines).
export const sectionTotal = section =>
  section?.lineItems?.length ? sumLineItems(section.lineItems) : Number(section?.grossAmount) || 0;

/** [{ type, groupLabel, Icon, lineItems, subtotal }] - only types that have lines. */
export const groupLineItemsByType = lineItems =>
  PROPOSAL_ITEM_TYPES.map(itemType => {
    const ofType = (lineItems ?? []).filter(lineItem => lineItem.type === itemType.type);
    return {...itemType, lineItems: ofType, subtotal: sumLineItems(ofType)};
  }).filter(group => group.lineItems.length > 0);

/** Estimate total = every section (sections are alternatives the customer picks from). */
export const estimateTotal = sections =>
  (sections ?? []).reduce((sum, section) => sum + sectionTotal(section), 0);

/** Totals Breakdown sheet: per type, subtotal and per section. */
export const totalsBreakdown = sections => {
  const allLineItems = (sections ?? []).flatMap(section => section.lineItems ?? []);
  const byType = PROPOSAL_ITEM_TYPES.map(itemType => ({
    type: itemType.type,
    label: renameText(itemType.totalsLabel),
    total: sumLineItems(allLineItems.filter(lineItem => lineItem.type === itemType.type)),
  }));
  const subtotal = sumLineItems(allLineItems);
  return {
    byType,
    subtotal,
    total: subtotal,
    perSection: (sections ?? []).map(section => ({
      key: section.key,
      name: section.name,
      total: sectionTotal(section),
    })),
  };
};

/**
 * 1685.75 -> "1,685.75", for designs that draw the "$" separately
 * (hand-rolled: Intl options are not reliable on every Hermes build).
 */
export const formatAmount = amount => {
  const [whole, cents] = (Number(amount) || 0).toFixed(2).split('.');
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${cents}`;
};

/** 1550 -> "$1,550.00" */
export const formatMoney = amount => `$${formatAmount(amount)}`;
