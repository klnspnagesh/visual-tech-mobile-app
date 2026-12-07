import { MathTruncStringHandler } from '../../../components/MathTruncHandler';
import { renameText } from '../../../Hooks/usePageNames';

/**
 * Billing contact shown on Estimate Details. The estimate API / table has no
 * billing columns yet, so this is the Figma sample until it does.
 */
export const ESTIMATE_BILLING_PLACEHOLDER = {
  customerName: 'KLM Constructors',
  address: '350 Market Street, 12th Floor, Suite 1205, San Francisco, CA, 94105',
  telephone: '1-800-123-4567',
  email: 'klm@klmconstructors.com',
};

const formatAddress = row =>
  [row?.address, row?.city, row?.state, row?.zip_code, row?.country]
    .map(part => (typeof part === 'string' ? part.trim() : part))
    .filter(Boolean)
    .join(', ');

/** estimate table row -> what Estimate Details renders. */
export const toEstimateDetailsModel = row => ({
  id: row?.estimate_id,
  titleName: row?.name || renameText('Estimate'),
  titleNumber: `#${MathTruncStringHandler(row?.interface_number || row?.estimate_id || '')}`,
  title: `${row?.name || renameText('Estimate')} #${MathTruncStringHandler(row?.interface_number || row?.estimate_id || '')}`,
  status: row?.status || '',
  customerId: row?.customer_id,
  primaryContactId: row?.contact_id,
  name: row?.name || '',
  callType: row?.call_type_code || '',
  description: row?.description || '',
  site: {
    customerName: row?.customer_name || '',
    address: formatAddress(row),
    telephone: row?.telephone || '',
    email: row?.email_id || '',
  },
  billing: ESTIMATE_BILLING_PLACEHOLDER,
  tags: [],
});
