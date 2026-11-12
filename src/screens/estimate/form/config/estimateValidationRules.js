import {ESTIMATE_CUSTOMER_TYPE} from '../../estimateConstants';

/**
 * Which estimate fields must be filled before saving. Flip a flag here and
 * both the required "*" on the label and the save-time check follow.
 * Billing rules only apply while "Use same details for billing" is unticked.
 */
export const ESTIMATE_REQUIRED_FIELDS = {
  [ESTIMATE_CUSTOMER_TYPE.SITE]: {
    customer: true,
    address: true,
    telephone: false,
    email: false,
  },
  [ESTIMATE_CUSTOMER_TYPE.BILLING]: {
    customer: true,
    address: false,
    telephone: false,
    email: false,
  },
  name: true,
  callTypeId: true,
  statusId: true,
  scheduledDate: false,
  scheduledTime: false,
  description: false,
};

/**
 * Names used in the error modal. Must be unique per field: the modal hands
 * the tapped text back and it is mapped to the field to scroll to.
 */
export const ESTIMATE_ERROR_LABELS = {
  [ESTIMATE_CUSTOMER_TYPE.SITE]: {
    customer: 'Site Customer Name',
    address: 'Address',
    telephone: 'Telephone',
    email: 'Email',
  },
  [ESTIMATE_CUSTOMER_TYPE.BILLING]: {
    customer: 'Billing Customer',
    address: 'Billing Address',
    telephone: 'Billing Telephone',
    email: 'Billing Email',
  },
  name: 'Estimate Name',
  callTypeId: 'Call Type',
  statusId: 'Status',
  scheduledDate: 'Scheduled Date',
  scheduledTime: 'Scheduled Time',
  description: 'Description',
};
