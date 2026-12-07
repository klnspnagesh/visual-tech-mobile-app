import moment from 'moment';
import { MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import { renameText } from '../../../../Hooks/usePageNames';

/**
 * Values the estimate card shows that have no data source yet. Replace each
 * one as its table / API lands (assignments).
 */
export const ESTIMATE_CARD_PLACEHOLDERS = {
  assignmentCount: 0,
};

/**
 * Card values from the estimate cache (data/estimateChildren -
 * fetchEstimateChildren): workflowCount / equipmentCount / mediaCount and tags.
 * Zero / empty until the first read finishes.
 */
export const EMPTY_ESTIMATE_CARD_CHILDREN = {
  tags: [],
  workflowCount: 0,
  equipmentCount: 0,
  mediaCount: 0,
};

const formatAddress = row =>
  [row?.address, row?.city, row?.state, row?.country, row?.zip_code]
    .map(part => (typeof part === 'string' ? part.trim() : part))
    .filter(Boolean)
    .join(', ');

// "11:30 AM" / "12/25/2021", same display as the work order card.
const formatDate = value => {
  const date = value ? moment(value) : null;
  if (!date?.isValid()) {
    return null;
  }
  const local = date.local();
  return {time: local.format('h:mm A').replace(':00', ''), day: local.format('MM/DD/YYYY')};
};

/** estimate table row (+ its child-table values) -> what the card renders. */
export const toEstimateCardModel = (row, children = EMPTY_ESTIMATE_CARD_CHILDREN) => ({
  id: row?.estimate_id,
  // Name and number render as two texts (like WoCardHeader) so a long name
  // ellipsizes while the number stays visible.
  titleName: row?.name || renameText('Estimate'),
  titleNumber: `#${MathTruncStringHandler(row?.interface_number || row?.estimate_id || '')}`,
  title: `${row?.name || renameText('Estimate')} #${MathTruncStringHandler(row?.interface_number || row?.estimate_id || '')}`,
  status: row?.status || '',
  customerName: row?.customer_name || '',
  date: formatDate(row?.estimate_date),
  address: formatAddress(row),
  description: row?.description || '',
  ...EMPTY_ESTIMATE_CARD_CHILDREN,
  ...children,
  ...ESTIMATE_CARD_PLACEHOLDERS,
});
