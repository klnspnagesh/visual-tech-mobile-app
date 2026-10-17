export const CREATE_ESTIMATE_MODE = {
  CREATE: 'create',
  EDIT: 'edit',
};

/** The two customer blocks on the form. Billing can mirror site. */
export const ESTIMATE_CUSTOMER_TYPE = {
  SITE: 'site',
  BILLING: 'billing',
};

/**
 * One key per validatable field. Shared by validation, the red-border state
 * and scroll-to-field from the error modal.
 */
export const estimateFieldKey = {
  customer: (customerType, field) => `${customerType}.${field}`,
  additional: fieldId => `additional.${fieldId}`,
  NAME: 'name',
  CALL_TYPE: 'callTypeId',
  STATUS: 'statusId',
  SCHEDULED_DATE: 'scheduledDate',
  SCHEDULED_TIME: 'scheduledTime',
  DESCRIPTION: 'description',
};

export const EMPTY_ESTIMATE_CUSTOMER = {
  customer: null, // { id, name }
  address: '',
  addressDetails: null, // { address, city, state, zip_code, country, latitude, longitude }
  telephone: '',
  email: '',
};

export const ESTIMATE_NAME_MAX_LENGTH = 100;

export const EMPTY_ESTIMATE = {
  name: '',
  [ESTIMATE_CUSTOMER_TYPE.SITE]: EMPTY_ESTIMATE_CUSTOMER,
  [ESTIMATE_CUSTOMER_TYPE.BILLING]: EMPTY_ESTIMATE_CUSTOMER,
  useSiteForBilling: false,
  callTypeId: null,
  statusId: null,
  scheduledDate: null, // 'YYYY-MM-DD'
  scheduledTime: null, // 'HH:mm'
  description: '',
  additionalFields: {}, // { [fieldId]: value }
  // Primary contact; null lets the server use the customer's primary contact
  contactId: null,
};
