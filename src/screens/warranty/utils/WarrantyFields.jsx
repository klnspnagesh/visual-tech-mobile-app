import LocationIcon from '../../../assets/Images/location.svg';
import {theme} from '../../../theme';

// Stored/submitted date values stay yyyy-mm-dd (API contract); this only formats for display.
export const formatDateDisplay = value => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || '');
  if (!match) return value || '';
  const [, year, month, day] = match;
  return `${month}/${day}/${year}`;
};

// Stored/submitted time values stay 24h HH:mm (API contract); this only formats for display.
export const formatTimeDisplay = value => {
  const match = /^(\d{2}):(\d{2})/.exec(value || '');
  if (!match) return value || '';
  const [, hourStr, minute] = match;
  const hour24 = parseInt(hourStr, 10);
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 || 12;
  return `${hour12}:${minute} ${period}`;
};

// Names must match the CPS claim-schema `chargeType` enum exactly — the
// backend rejects the claim (ajv validation) if these drift from it.
export const CHARGE_TYPE_OPTIONS = [
  { id: '1', name: 'Labor Only' },
  { id: '2', name: 'Part Only' },
  { id: '3', name: 'Labor & Part' },
];

export const CLAIM_TYPE_OPTIONS = [
  'Campaign/Re-work',
  'Extended Warranty',
  'Field Test',
  'Goodwill',
  'Installation',
  'Other',
  'Preventive Maintenance',
  'Replacement Part',
  'Special Services',
  'Standard Warranty',
  'Start Up',
].map((name, index) => ({ id: String(index + 1), name }));

// Serial check messages name the serial that was checked.
export const getInvalidSerialMessage = serial =>
  `${serial} is not valid for the selected Manufacture Code.`;
export const getCheckingSerialMessage = (serial, warrantyName) => {
  const vendor = String(warrantyName || '').trim();
  return vendor ? `Checking ${serial} on ${vendor}...` : `Checking ${serial}...`;
};
export const getValidSerialMessage = serial => `${serial} is valid.`;

export const YES_NO_OPTIONS = [
  { id: '1', name: 'Yes' },
  { id: '2', name: 'No' },
];

export const CUSTOMER_FIELDS = [
  { key: 'customerName', label: 'Customer Name', required: true, editable: false },
  { key: 'customerPhone', label: 'Customer Phone', required: true, keyboardType: 'phone-pad', editable: false },
  { key: 'customerEmail', label: 'Customer Email', keyboardType: 'email-address', editable: false },
  {
    key: 'address', label: 'Address', required: true, editable: false,
    rightIconRequire: true, LogoComponent: () => <LocationIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />,
  },
];

export const WARRANTY_TYPES = {
  WELBILT: 'welbilt',
  HOSHIZAKI: 'hoshizaki',
  GLOBAL: 'global',
  HATCO: 'hatco',
  RATIONAL: 'rational',
  UNOX: 'unox',
  PANASONIC: 'panasonic',
};

export const isWelbiltWarranty = warrantyName =>
  String(warrantyName || '').trim().toLowerCase().includes(WARRANTY_TYPES.WELBILT);

// Welbilt "Reason for Delay of Service" prompt (see WelbiltDateRules.js).
// NONE / NONE_TEXT go out as reasonForDelay / reasonForDelayOther when the
// service was on time.
export const REASON_FOR_DELAY = {
  TITLE: 'Reason for Delay of Service',
  HINT: 'The service dates show a delay. Welbilt needs a reason for the delay before the claim can be created.',
  LABEL: 'Reason for Delay of Service',
  PLACEHOLDER: 'e.g. Parts on order',
  REQUIRED: 'Please enter a reason for the delay.',
  CONTINUE: 'Continue',
  NONE: 'Other',
  NONE_TEXT: 'No delay',
};

// These vendors don't support claim submission (post claims) in the ERP yet.
export const POST_CLAIMS_UNSUPPORTED_WARRANTY_TYPES = [
  WARRANTY_TYPES.RATIONAL,
  WARRANTY_TYPES.UNOX,
  WARRANTY_TYPES.PANASONIC,
];

const WELBILT_INFO_FIELDS = [
  { key: 'serialNumber', label: 'Serial Number', required: true },
  { key: 'modelNumber', label: 'Model Number', required: true },
  { key: 'claimType', label: 'Claim Type', required: true, type: 'dropdown', data: CLAIM_TYPE_OPTIONS },
  { key: 'chargeType', label: 'Charge Type', required: true, type: 'dropdown', data: CHARGE_TYPE_OPTIONS },
  { key: 'purchaseDate', label: 'Purchase Date', required: true, placeholder: 'Select Date', type: 'date' },
  { key: 'installDate', label: 'Install Date', required: true, placeholder: 'Select Date', type: 'date' },
  { key: 'authorizationNumber', label: 'Authorization Number' },
  { key: 'failureDate', label: 'Failure Date', required: true, placeholder: 'Select Date', type: 'date' },
  { key: 'repairCompleted', label: 'Repair Completed', required: true, placeholder: 'Select Date', type: 'date' },
  { key: 'failureTime', label: 'Failure Time', placeholder: 'Select Time', type: 'time' },
  { key: 'repairCompleteTime', label: 'Repair Complete Time', placeholder: 'Select Time', type: 'time' },
  { key: 'phoneCallMadeToServicer', label: 'Phone Call Made to Servicer', required: true, placeholder: 'Select Date', type: 'date' },
  { key: 'phoneCallMadeToServicerTime', label: 'Phone Call Made to Servicer Time', placeholder: 'Select Time', type: 'time' },
  { key: 'phoneCallReceivedReturned', label: 'Phone Call Received/Returned', required: true, placeholder: 'Select Date', type: 'date' },
  { key: 'timeCallReceivedReturned', label: 'Time Call Received/Returned', placeholder: 'Select Time', type: 'time' },
  { key: 'dateServiceRequested', label: 'Date Service Requested', required: true, placeholder: 'Select Date', type: 'date' },
  { key: 'timeServiceRequested', label: 'Time Service Requested', placeholder: 'Select Time', type: 'time' },
  { key: 'servicerArrivedOnSite', label: 'Servicer Arrived on Site', required: true, placeholder: 'Select Date', type: 'date' },
  { key: 'servicerArrivedOnSiteTime', label: 'Servicer Arrived on Site Time', placeholder: 'Select Time', type: 'time' },
  { key: 'noOfTripsToJobSite', label: 'No. of Trips to Job Site', required: true, keyboardType: 'number-pad' },
  { key: 'technicianName', label: 'Technician Name' },
  { key: 'technicianId', label: 'Technician ID' },
  // Comma-separated; sent to Welbilt as an array.
  { key: 'failureCategories', label: 'Failure Categories', placeholder: 'e.g. Controller, Compressor' },
  { key: 'invoiceDate', label: 'Invoice Date', required: true, placeholder: 'Select Date', type: 'date' },
  { key: 'phoneNumber', label: 'Phone', required: true, keyboardType: 'phone-pad' },
  { key: 'email', label: 'Email', required: true, keyboardType: 'email-address' },
  { key: 'invoiceNumber', label: 'Invoice Number', required: true },
  { key: 'storeNumber', label: 'Store Number', required: true },
  { key: 'serviceCallCompleted', label: 'Did Your company complete the service call?', placeholder: 'Select Yes/No', type: 'dropdown', data: YES_NO_OPTIONS },
  { key: 'serviceIncidentSummary', label: 'Service Incident Summary', required: true },
  { key: 'referenceInformation', label: 'Reference Information', required: true },
  { key: 'submitToPortal', label: 'Submit To Portal', required: true, type: 'dropdown', data: YES_NO_OPTIONS },
];

// Welbilt portal's Service Details step only (see WarrantyPayloads.js).
const WELBILT_ONLY_KEYS = new Set([
  'failureTime',
  'repairCompleteTime',
  'phoneCallMadeToServicer',
  'phoneCallMadeToServicerTime',
  'phoneCallReceivedReturned',
  'timeCallReceivedReturned',
  'dateServiceRequested',
  'timeServiceRequested',
  'servicerArrivedOnSite',
  'servicerArrivedOnSiteTime',
  'noOfTripsToJobSite',
  'technicianName',
  'technicianId',
  'failureCategories',
]);

// Vendors with no field list of their own (A.O. Smith, Rinnai, ...) keep the
// Welbilt-shaped form they had before its Service Details fields were added.
const DEFAULT_INFO_FIELDS = WELBILT_INFO_FIELDS.filter(field => !WELBILT_ONLY_KEYS.has(field.key));

// Same keys and labels as VTWeb's hoshizakiInfoFields, so a claim saved here
// opens filled in VTWeb's view (view_data.form) and the other way round.
const HOSHIZAKI_INFO_FIELDS = [
  { key: 'serialNumber', label: 'Serial Number', required: true },
  { key: 'modelNumber', label: 'Model Number', required: true },
  { key: 'vendor', label: 'Distributor / Vendor', required: true },
  { key: 'failureDate', label: 'Fail Date', required: true, placeholder: 'Select Date', type: 'date' },
  { key: 'repairCompleted', label: 'Date Repaired', required: true, placeholder: 'Select Date', type: 'date' },
  { key: 'signatureObtained', label: 'Signature Obtained', required: true, placeholder: 'Select Yes/No', type: 'dropdown', data: YES_NO_OPTIONS },
  { key: 'remedy', label: 'Remedy', required: true },
  { key: 'problem', label: 'Problem', required: true },
  { key: 'submitToPortal', label: 'Submit To Portal', required: true, type: 'dropdown', data: YES_NO_OPTIONS },
];

// TODO: fill in Global Warranty-specific fields
const GLOBAL_INFO_FIELDS = [
  { key: 'manufactureCode', label: 'Manufacture Code', required: true, type: 'dropdown' },
  // dependsOn: input stays locked until that field has a value.
  // validateWithVendor: checked against the vendor's serial/validate API as it's typed.
  { key: 'serialNumber', label: 'Serial Number', required: true, dependsOn: 'manufactureCode', validateWithVendor: true },
  { key: 'modelNumber', label: 'Model Number', required: true },
  { key: 'LaborRateCode', label: 'Labor Rate Code', required: true },

  { key: 'ServiceAgentName', label: 'Service Agent Name', required: true },
  { key: 'AccountNumber', label: 'Account Number', required: true, type: 'dropdown' },
  { key: 'InvoiceNumber', label: 'Invoice Number', required: true },
  { key: 'RequestedBy', label: 'Requested By', required: true },
  { key: 'Complaint', label: 'Complaint', required: true },
  { key: 'Correction', label: 'Correction', required: true },
  { key: 'warrantyType', label: 'Warranty Type', required: true, type: 'dropdown' },
  { key: 'submitToPortal', label: 'Submit To Portal', required: true, type: 'dropdown', data: YES_NO_OPTIONS },
];

// VTWeb's hatcoInfoFields: only Serial is required there.
const HATCO_INFO_FIELDS = [
  { key: 'serialNumber', label: 'Serial', required: true },
  { key: 'modelNumber', label: 'Model' },
  { key: 'serviceInvoice', label: 'Service Invoice' },
  { key: 'purchaseDate', label: 'Purchase Date', placeholder: 'Select Date', type: 'date' },
  { key: 'serviceDate', label: 'Service Date', placeholder: 'Select Date', type: 'date' },
  // VTWeb hides "Submit to portal?" for Hatco, so its claim always goes out with submit: false.
  // { key: 'submitToPortal', label: 'Submit To Portal', required: true, type: 'dropdown', data: YES_NO_OPTIONS },
];

export const getInfoFields = warrantyName => {
  const normalized = String(warrantyName || '').trim().toLowerCase();
  if (normalized.includes(WARRANTY_TYPES.HOSHIZAKI)) {
    return HOSHIZAKI_INFO_FIELDS;
  }
  if (normalized.includes(WARRANTY_TYPES.GLOBAL)) {
    return GLOBAL_INFO_FIELDS;
  }
  if (normalized.includes(WARRANTY_TYPES.HATCO)) {
    return HATCO_INFO_FIELDS;
  }
  if (normalized.includes(WARRANTY_TYPES.WELBILT)) {
    return WELBILT_INFO_FIELDS;
  }
  return DEFAULT_INFO_FIELDS;
};

export const CONTACT_FIELDS = [
  { key: 'contactName', label: 'Contact Name', editable: false },
  { key: 'contactPhone', label: 'Contact Phone', keyboardType: 'phone-pad', editable: false },
  { key: 'contactEmail', label: 'Contact Email', keyboardType: 'email-address', editable: false },
];
