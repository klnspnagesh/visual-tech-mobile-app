import {ESTIMATE_CUSTOMER_TYPE} from '../../estimateConstants';

/**
 * Labels / placeholders for the site and billing customer blocks. Both blocks
 * render through the same EstimateFormCustomerFields component; only this copy
 * differs.
 *
 * boldLabels follows the Figma "Estimate / Create" frame: the site address,
 * telephone and email labels are bold; the customer and billing labels are not.
 */
export const ESTIMATE_CUSTOMER_LABELS = {
  [ESTIMATE_CUSTOMER_TYPE.SITE]: {
    customerLabel: 'Site Customer Name',
    addressLabel: 'Address',
    telephoneLabel: 'Telephone',
    emailLabel: 'Email',
    boldLabels: {customer: false, address: true, telephone: true, email: true},
  },
  [ESTIMATE_CUSTOMER_TYPE.BILLING]: {
    customerLabel: 'Billing Customer',
    addressLabel: 'Billing Address',
    telephoneLabel: 'Telephone',
    emailLabel: 'Email',
    boldLabels: {customer: false, address: false, telephone: false, email: false},
  },
};

export const ESTIMATE_CUSTOMER_PLACEHOLDERS = {
  customer: 'Select customer',
  address: 'Add address',
  telephone: 'Add telephone',
  email: 'Add email address',
};
