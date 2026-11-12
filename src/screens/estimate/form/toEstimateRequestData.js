import moment from 'moment';
import {ESTIMATE_CUSTOMER_TYPE} from '../estimateConstants';

const toNumberOrZero = value => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

/**
 * Scheduled date + time as one ISO timestamp. A time with no date is today;
 * a date with no time is midnight; neither falls back to now.
 */
const toScheduledDateTime = ({scheduledDate, scheduledTime}) => {
  if (!scheduledDate && !scheduledTime) {
    return new Date().toISOString();
  }
  const date = scheduledDate || moment().format('YYYY-MM-DD');
  const time = scheduledTime || '00:00';
  return moment(`${date} ${time}`, 'YYYY-MM-DD HH:mm', true).toISOString();
};

const formatAddress = details =>
  [details?.address, details?.city, details?.state, details?.zip_code, details?.country]
    .filter(Boolean)
    .join(', ');

/**
 * Address columns for the request. When the text still matches what the map
 * or customer pick produced, send its parts; if the user typed over it, send
 * what they typed as the address line only.
 */
const toAddressColumns = customerDetails => {
  const details = customerDetails.addressDetails;
  if (details && formatAddress(details) === customerDetails.address) {
    return {
      address: details.address || '',
      city: details.city || '',
      state: details.state || '',
      zip_code: String(details.zip_code ?? ''),
      country: details.country || '',
      latitude: toNumberOrZero(details.latitude),
      longitude: toNumberOrZero(details.longitude),
    };
  }
  return {
    address: customerDetails.address?.trim() || '',
    city: '',
    state: '',
    zip_code: '',
    country: '',
    latitude: 0,
    longitude: 0,
  };
};

/** extra_field_N columns, keyed by each additional field's master_field. */
const toExtraFieldColumns = (additionalFields, additionalValues = {}) =>
  Object.fromEntries(
    additionalFields
      .filter(field => field.masterField)
      .map(field => [field.masterField, String(additionalValues[field.id] ?? '')]),
  );

/**
 * Form state -> EstimateDataDto (POST /CommonIntegrations/Estimate `data`).
 *
 * Only columns the form collects are sent; the rest are nullable on the API.
 * The DTO has a single customer/address block, so it carries the SITE customer.
 * TODO: billing customer has no column in EstimateDataDto yet - not sent.
 * Scheduled date and time are sent combined as estimate_date.
 */
const toEstimateRequestData = ({
  values,
  callType,
  status,
  additionalFields = [],
  estimateId = 0,
  uuid,
  userId,
}) => {
  const site = values[ESTIMATE_CUSTOMER_TYPE.SITE];

  return {
    estimate_id: toNumberOrZero(estimateId),
    uuid_id: uuid,
    user_id: toNumberOrZero(userId),
    customer_id: toNumberOrZero(site.customer?.id),
    // null (not 0): vt_estimate_insert_update then fills in the customer's primary contact
    contact_id: toNumberOrZero(values.contactId) || null,
    name: values.name?.trim() || '',
    status: status?.status?.trim() || '',
    call_type_code: callType?.call_type_code?.trim() || '',
    description: values.description || '',
    estimate_date: toScheduledDateTime(values),
    customer_name: site.customer?.name || '',
    telephone: site.telephone?.trim() || '',
    email_id: site.email?.trim() || '',
    ...toAddressColumns(site),
    ...toExtraFieldColumns(additionalFields, values.additionalFields),
  };
};

export default toEstimateRequestData;
