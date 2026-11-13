import { WARRANTY_TYPES, REASON_FOR_DELAY, CUSTOMER_FIELDS, getInfoFields } from './WarrantyFields';
import { isReplacementPartClaim, isWelbiltServiceDelayed } from './WelbiltDateRules';

const buildClaimLines = registryParts => registryParts.map(part => ({
  type: 'part',
  partNumber: part.part_number != null ? String(part.part_number) : '',
  description: part.description || '',
  qty: Number(part.line_item_count ?? 0),
  requestedRate: Number(part.net_price ?? part.unit_price ?? 0),
}));

// POST /warranty/claims?vendor=hoshizaki body (matches VTWeb). Hoshizaki's
// parts are just part number and quantity - no type, description or rate.
const buildHoshizakiClaimPayload = ({ formValues, customerRaw, registryParts }) => ({
  submit: formValues.submitToPortal === 'Yes',
  details: {
    serialMaster: formValues.serialNumber || '',
    modelNumber: formValues.modelNumber || '',
    distributorVendorNumber: formValues.vendor || '',
    failDate: formValues.failureDate || '',
    dateRepaired: formValues.repairCompleted || '',
    customerPhone: customerRaw.phone || formValues.customerPhone || '',
    signatureObtained: formValues.signatureObtained || '',
    customerName: customerRaw.name || formValues.customerName || '',
    address1: customerRaw.address1 || '',
    city: customerRaw.city || '',
    state: customerRaw.state || '',
    zip: customerRaw.zip || '',
    problem: formValues.problem || '',
    remedy: formValues.remedy || '',
  },
  parts: registryParts.map(part => ({
    partNumber: part.part_number != null ? String(part.part_number) : '',
    quantity: Number(part.line_item_count ?? 1),
  })),
});

// Times are stored as 24h "HH:mm"; the Welbilt portal (and VTWeb) use "09:00 AM".
export const toPortalTime = value => {
  const match = /^(\d{2}):(\d{2})/.exec(value || '');
  if (!match) return '';
  const hour24 = parseInt(match[1], 10);
  const hour12 = hour24 % 12 || 12;
  return `${String(hour12).padStart(2, '0')}:${match[2]} ${hour24 < 12 ? 'AM' : 'PM'}`;
};

// Late servicer: the reason the tech gave in the prompt. On time: the
// middleware picks Welbilt's "Other" reason with "No delay" as its text.
const getReasonForDelayFields = formValues => (
  isWelbiltServiceDelayed(formValues)
    ? { reasonForDelay: formValues.reasonForDelay || '' }
    : { reasonForDelay: REASON_FOR_DELAY.NONE, reasonForDelayOther: REASON_FOR_DELAY.NONE_TEXT }
);

// POST /warranty/claims?vendor=welbilt body for a new claim (matches VTWeb).
const buildWelbiltCreatePayload = ({ formValues, customerId }) => ({
  submit: formValues.submitToPortal === 'Yes',
  serialNumber: formValues.serialNumber || '',
  claimType: formValues.claimType || '',
  chargeType: formValues.chargeType || '',
  authorizationNumber: formValues.authorizationNumber || '',
  dispatchNumber: '',
  // A Replacement Part claim's part install date is the form's Install Date.
  replacementPartInstallDate: isReplacementPartClaim(formValues) ? formValues.installDate || '' : '',
  serviceDetails: {
    serviceIncidentSummary: formValues.serviceIncidentSummary || '',
    currency: 'USD',
    failureDate: formValues.failureDate || '',
    // Required by the portal's Service Details step - without them its
    // wizard stops there and never reaches Submitter (Invoice Number).
    phoneCallMadeToServicer: formValues.phoneCallMadeToServicer || '',
    phoneCallReceivedReturned: formValues.phoneCallReceivedReturned || '',
    dateServiceRequested: formValues.dateServiceRequested || '',
    servicerArrivedOnSite: formValues.servicerArrivedOnSite || '',
    repairCompleted: formValues.repairCompleted || '',
    noOfTripsToJobSite: Number(formValues.noOfTripsToJobSite) || 1,
    technicianName: formValues.technicianName || '',
    technicianId: formValues.technicianId || '',
    ...getReasonForDelayFields(formValues),
    endUserAcceptanceName: formValues.customerName || '',
    customerIncidentNumber: customerId ? String(customerId) : '',
    failureCategories: String(formValues.failureCategories || '')
      .split(',')
      .map(c => c.trim())
      .filter(Boolean),
  },
  submitter: {
    invoiceNumber: formValues.invoiceNumber || '',
    invoiceDate: formValues.invoiceDate || '',
    phone: formValues.phoneNumber || '',
    email: formValues.email || '',
    referenceInformation: formValues.referenceInformation || '',
    didYourCompanyComplete: true,
  },
});

// Body for a claim that already has a Welbilt claim number: the portal
// updates that claim instead of running its create wizard again.
const buildWelbiltUpdatePayload = ({ formValues, customerRaw, registryParts, customerId, existingClaimNumber }) => {
  const {
    dispatchNumber: _createDispatchNumber,
    serviceDetails: createServiceDetails,
    submitter: createSubmitter,
    ...createTopLevel
  } = buildWelbiltCreatePayload({ formValues, customerId });
  const ownerName = customerRaw.name || formValues.customerName || '';
  const [ownerFirstName, ...ownerLastNameParts] = ownerName.trim().split(/\s+/).filter(Boolean);

  return {
    ...createTopLevel,
    installDate: formValues.installDate || '',
    purchaseDate: formValues.purchaseDate || '',
    claimNumber: existingClaimNumber,
    concessionNumber: '',
    authorizedBy: '',
    subAgentInvoiceNumber: '',
    submitterPathStatus: '',
    owner: {
      company: '',
      firstName: ownerFirstName || '',
      lastName: ownerLastNameParts.join(' ') || '',
      ownerEmail: customerRaw.email || formValues.customerEmail || '',
      ownerPhone: customerRaw.phone || formValues.customerPhone || '',
      address1: customerRaw.address1 || '',
      city: customerRaw.city || '',
      state: customerRaw.state || '',
      zip: customerRaw.zip || '',
      equipmentSameAsOwner: true,
    },
    equipmentLocation: {},
    serviceDetails: {
      serviceIncidentSummary: createServiceDetails.serviceIncidentSummary,
      currency: createServiceDetails.currency,
      failureDate: createServiceDetails.failureDate,
      failureTime: toPortalTime(formValues.failureTime),
      repairCompleted: createServiceDetails.repairCompleted,
      repairCompleteTime: toPortalTime(formValues.repairCompleteTime),
      phoneCallMadeToServicer: createServiceDetails.phoneCallMadeToServicer,
      phoneCallMadeToServicerTime: toPortalTime(formValues.phoneCallMadeToServicerTime),
      phoneCallReceivedReturned: createServiceDetails.phoneCallReceivedReturned,
      phoneCallReceivedReturnedTime: toPortalTime(formValues.timeCallReceivedReturned),
      dateServiceRequested: createServiceDetails.dateServiceRequested,
      dateServiceRequestedTime: toPortalTime(formValues.timeServiceRequested),
      servicerArrivedOnSite: createServiceDetails.servicerArrivedOnSite,
      servicerArrivedOnSiteTime: toPortalTime(formValues.servicerArrivedOnSiteTime),
      noOfTripsToJobSite: createServiceDetails.noOfTripsToJobSite,
      reasonForDelay: createServiceDetails.reasonForDelay || '',
      reasonForDelayOther: createServiceDetails.reasonForDelayOther || '',
      serviceRequestedByName: '',
      customerIncidentNumber: createServiceDetails.customerIncidentNumber,
      endUserAcceptanceName: createServiceDetails.endUserAcceptanceName,
      technicianName: createServiceDetails.technicianName,
      technicianId: createServiceDetails.technicianId,
      leftHandCycles: null,
      rightHandCycles: null,
      failedPartInstallDate: '',
      failedPartInvoiceNumber: '',
      failedPartInvoiceDate: '',
      reasonForDelayedSubmission: '',
    },
    submitter: {
      ...createSubmitter,
      servicerAccount: '',
      storeNumber: formValues.storeNumber || '',
      didYourCompanyComplete: formValues.serviceCallCompleted
        ? formValues.serviceCallCompleted === 'Yes'
        : undefined,
    },
    lines: buildClaimLines(registryParts),
  };
};

const buildWelbiltClaimPayload = args => (
  args.existingClaimNumber ? buildWelbiltUpdatePayload(args) : buildWelbiltCreatePayload(args)
);

// warranty_details.view_data.form for AddAndUpdateWarranty, in VTWeb's form
// field names and time format so a claim saved here opens in VTWeb's view.
export const buildWarrantyViewForm = formValues => ({
  ...formValues,
  phone: formValues.phoneNumber || '',
  didYourCompanyComplete: formValues.serviceCallCompleted || '',
  failureTime: toPortalTime(formValues.failureTime),
  repairCompleteTime: toPortalTime(formValues.repairCompleteTime),
  phoneCallMadeToServicerTime: toPortalTime(formValues.phoneCallMadeToServicerTime),
  phoneCallReceivedReturnedTime: toPortalTime(formValues.timeCallReceivedReturned),
  dateServiceRequestedTime: toPortalTime(formValues.timeServiceRequested),
  servicerArrivedOnSiteTime: toPortalTime(formValues.servicerArrivedOnSiteTime),
});

// The portal's claim number on a finished job; a draft can finish with none yet.
// Global Warranty returns it on its first entity (header seq no / RA number).
export const getJobClaimNumber = job => {
  const result = job?.result;
  const resultData = result?.data ?? result;
  const gwEntity = resultData?.payLoad?.entities?.[0];
  return String(
    resultData?.claimNumber
      || resultData?.tempClaimNumber
      || gwEntity?.lHeaderSeqNo
      || gwEntity?.ranumber
      || '',
  );
};

// A Records/Fetch row's warranty_details as an object - it can come back as
// an object or as a JSON string (sometimes encoded twice).
export const parseWarrantyDetails = record => {
  let details = record?.warranty_details ?? record?.warrantyDetails ?? null;
  for (let i = 0; i < 2 && typeof details === 'string'; i += 1) {
    try {
      details = JSON.parse(details);
    } catch (_) {
      return null;
    }
  }
  return details && typeof details === 'object' ? details : null;
};

// "09:00 AM" (portal/VTWeb) back to the 24h "HH:mm" the form stores.
const fromPortalTime = value => {
  const text = String(value || '').trim();
  if (/^\d{2}:\d{2}$/.test(text)) return text;
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(text);
  if (!match) return '';
  const hour12 = parseInt(match[1], 10) % 12;
  const hour24 = match[3].toUpperCase() === 'PM' ? hour12 + 12 : hour12;
  return `${String(hour24).padStart(2, '0')}:${match[2]}`;
};

// yyyy-mm-dd, also from VTWeb's saved Date values (ISO timestamps), read as
// the local day they were picked on.
const toStoredDate = value => {
  const text = String(value || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const d = new Date(text);
  if (!text || Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// view_data.form (saved here or by VTWeb) back into this screen's customer
// and info values. VTWeb names some fields differently; the mobile name wins
// when both are there.
export const viewFormToValues = (form, infoFields) => {
  const merged = {
    ...form,
    phoneNumber: form?.phoneNumber ?? form?.phone,
    serviceCallCompleted: form?.serviceCallCompleted ?? form?.didYourCompanyComplete,
    timeCallReceivedReturned: form?.timeCallReceivedReturned ?? form?.phoneCallReceivedReturnedTime,
    timeServiceRequested: form?.timeServiceRequested ?? form?.dateServiceRequestedTime,
  };
  const customerValues = Object.fromEntries(
    CUSTOMER_FIELDS.map(field => [field.key, merged[field.key] || '']),
  );
  const infoValues = Object.fromEntries(
    infoFields.map(field => {
      const value = merged[field.key];
      if (field.type === 'date') return [field.key, toStoredDate(value)];
      if (field.type === 'time') return [field.key, fromPortalTime(value)];
      return [field.key, value == null ? '' : String(value)];
    }),
  );
  if (merged.reasonForDelay) infoValues.reasonForDelay = String(merged.reasonForDelay);
  // VTWeb keeps Submit To Portal outside its form (not in view_data) and
  // starts it at "No" - same here, so an edit isn't stopped as a missing field.
  if ('submitToPortal' in infoValues && !infoValues.submitToPortal) infoValues.submitToPortal = 'No';
  return { customerValues, infoValues };
};

// WarrantyInfo's params for a saved claim (warranties row) opened from its
// card, filled from warranty_details.view_data. viewWarranty is the row, which
// WarrantyInfo's Edit hands to CreateWarrantyScreen to edit.
export const buildSavedClaimInfoParams = (claim, warrantyName) => {
  const viewData = parseWarrantyDetails(claim)?.view_data ?? null;
  const { customerValues = {}, infoValues = {} } = viewData?.form
    ? viewFormToValues(viewData.form, getInfoFields(warrantyName))
    : {};
  return {
    warrantyName,
    formValues: { ...customerValues, ...infoValues },
    selectedEquipment: viewData?.selectedEquipment || {},
    registryParts: Array.isArray(viewData?.parts) ? viewData.parts : [],
    laborLines: Array.isArray(viewData?.labor) ? viewData.labor : [],
    custNo: viewData?.selectedCustomerId ?? null,
    customerName: customerValues.customerName,
    warrantyId: Number(claim?.warranty_id) || null,
    viewWarranty: claim,
  };
};

// POST /warranty/claims?vendor=Hatco body (matches VTWeb's Hatco "Create New
// Claim"). Blank values are left out (undefined), as VTWeb sends them.
const buildHatcoClaimPayload = ({ formValues, customerRaw, registryParts, primaryContact }) => {
  const contactName = primaryContact?.name
    || `${primaryContact?.first_name ?? ''} ${primaryContact?.last_name ?? ''}`.trim();
  const [firstName, ...lastNameParts] = contactName.split(/\s+/).filter(Boolean);

  return {
    // OLD: submit: formValues.submitToPortal === 'Yes',
    // Hatco has no Submit To Portal field (VTWeb hides it), so never submitted.
    submit: false,
    details: {
      serialNumber: formValues.serialNumber || undefined,
      modelNumber: formValues.modelNumber || undefined,
      serviceInvoiceNumber: formValues.serviceInvoice || undefined,
      purchaseDate: toStoredDate(formValues.purchaseDate) || undefined,
      serviceDate: toStoredDate(formValues.serviceDate) || undefined,
    },
    owner: {
      company: customerRaw.name || formValues.customerName || undefined,
      firstName: firstName || undefined,
      lastName: lastNameParts.join(' ') || undefined,
      ownerEmail: primaryContact?.email || customerRaw.email || formValues.customerEmail || undefined,
      ownerPhone: customerRaw.phone || formValues.customerPhone || undefined,
      address1: customerRaw.address1 || '',
      city: customerRaw.city || '',
      state: customerRaw.state || '',
      zip: customerRaw.zip || '',
      equipmentSameAsOwner: true,
    },
    // VTWeb's claim lines: every part is causal, with the same fixed
    // complaint / failure mode / corrective action.
    lines: registryParts.map(part => ({
      type: 'part',
      partNumber: part.part_number ? String(part.part_number) : undefined,
      causalPart: true,
      complaint: 'No heat',
      failureMode: 'SEIZED',
      correctiveAction: 'REPLACED',
      qty: Number(part.line_item_count ?? 1),
      requestedRate: Number(part.net_price ?? part.unit_price ?? 0),
    })),
  };
};

const round2 = n => Math.round(n * 100) / 100;

const buildGlobalWarrantyClaimPayload = ({
  formValues,
  customerRaw,
  registryParts,
  laborLines,
  primaryContact,
  interfacenumber,
  sono,
  selectedWarrantyType,
  customerId,
}) => {
  const accountNumber = formValues.AccountNumber || '';
  const mfgCode = formValues.manufactureCode || '';
  const modelNumber = formValues.modelNumber || '';
  const customerName = customerRaw.name || formValues.customerName || '';
  const contactName = primaryContact?.name
    || `${primaryContact?.first_name ?? ''} ${primaryContact?.last_name ?? ''}`.trim();

  const lstClaimLines = registryParts.map((part, i) => {
    const quantity = Number(part?.line_item_count ?? 1);
    const unitPrice = Number(part?.net_price ?? part?.unit_price ?? part?.price ?? 0);
    const extendedPrice = round2(quantity * unitPrice);
    const itemNumber = part?.part_number != null ? String(part.part_number) : '';
    return {
      LineNumber: i + 1,
      ItemNumber: itemNumber,
      PartNumber: itemNumber,
      ItemDescription: part?.description || '',
      Quantity: quantity,
      UnitPrice: unitPrice,
      ExtendedPrice: extendedPrice,
      AppQuantity: quantity,
      AppPrice: unitPrice,
      AppExtendedPrice: extendedPrice,
      AccountNumber: accountNumber,
      MfgCode: mfgCode,
      PriceRateId: 0,
      ListPrice: Number(part?.list_price ?? unitPrice),
      IsNewPart: true,
      IsQuickAdd: true,
      ReturnParts: false,
    };
  });

  const lstClaimLabor = laborLines.map((line, i) => {
    const hours = Number(line?.work_hours ?? 0);
    const amount = Number(line?.charge_amount ?? 0);
    // GW wants a rate; the timesheet stores a line total.
    const chargeRate = Number(line?.charge_rate ?? (hours > 0 ? amount / hours : amount));
    const chargeAmount = round2(line?.charge_amount != null ? amount : hours * chargeRate);
    return {
      LineNumber: i + 1,
      TechnicianName: line?.technician_name || line?.interface_number || '',
      Hours: hours,
      AppHours: hours,
      ChargeRate: chargeRate,
      AppChargeRate: chargeRate,
      ChargeAmount: chargeAmount,
      AppChargeAmount: chargeAmount,
    };
  });

  const partsTotal = round2(lstClaimLines.reduce((sum, l) => sum + l.ExtendedPrice, 0));
  const laborTotal = round2(lstClaimLabor.reduce((sum, l) => sum + l.ChargeAmount, 0));
  const grandTotal = round2(partsTotal + laborTotal);

  return {
    ManufacturerCode: mfgCode,
    MfgCode1: mfgCode,
    ReferenceNumber: '',
    RANumber: '',
    SerialNumber: formValues.serialNumber || '',
    ModelNo: modelNumber,
    ModelNumber: modelNumber,
    WarrantyCode: selectedWarrantyType?.WarrantyCode || '',
    WarrantyType: selectedWarrantyType?.WarrantyDesc || '',
    DatePurchased: toStoredDate(formValues.purchaseDate),
    InstalledDate: toStoredDate(formValues.installDate),
    DateFailed: toStoredDate(formValues.failureDate),
    DateRepaired: toStoredDate(formValues.repairCompleted),
    DateClaimReported: toStoredDate(new Date().toISOString()),

    AccountNumber: accountNumber,
    ServiceAgentID: accountNumber,
    AgentNumber: accountNumber,
    ServiceAgentName: formValues.ServiceAgentName || '',
    LaborRateCode: formValues.LaborRateCode || '',

    NoCustomer: !customerName,
    CustomerNumber: customerId != null ? String(customerId) : '',
    CustomerName: customerName,
    ContactName: contactName,
    Address1: customerRaw.address1 || '',
    Address2: '',
    City: customerRaw.city || '',
    State: customerRaw.state || '',
    Zip: customerRaw.zip || '',
    Country: 'USA',
    PhoneNo: customerRaw.phone || formValues.customerPhone || '',
    CustomerEmail: customerRaw.email || formValues.customerEmail || '',

    ServiceWorkOrderNumber: interfacenumber || (sono ? String(sono) : ''),
    InvoiceNumber: formValues.InvoiceNumber || '',
    PONumber: '',
    AuthorizationNumber: formValues.authorizationNumber || '',

    ReportedComplaint: formValues.Complaint || '',
    ProbableCause: '',
    ActionTaken: formValues.Correction || '',
    Complaint: '',
    Component: '',
    Cause: '',
    Action: '',
    FaultCode: '',

    PartsCount: lstClaimLines.length,
    LaborCount: lstClaimLabor.length,
    PartsTotal: partsTotal,
    LaborTotal: laborTotal,
    TaxTotal: 0,
    TripsTotal: 0,
    GrandTotal: grandTotal,
    AppPartsTotal: partsTotal,
    AppLaborTotal: laborTotal,
    AppGrandTotal: grandTotal,

    lstClaimLines,
    lstClaimLabor,
    submit: formValues.submitToPortal === 'Yes',
  };
};

export const buildWarrantyClaimPayload = ({
  warrantyName,
  formValues,
  customerRaw,
  registryParts,
  laborLines,
  primaryContact,
  interfacenumber,
  sono,
  selectedWarrantyType,
  customerId,
  existingClaimNumber,
}) => {
  const normalized = String(warrantyName || '').trim().toLowerCase();
  const args = {
    formValues, customerRaw, registryParts, laborLines, primaryContact, interfacenumber, sono,
    customerId, existingClaimNumber,
  };
  if (normalized.includes(WARRANTY_TYPES.HOSHIZAKI)) return buildHoshizakiClaimPayload(args);
  if (normalized.includes(WARRANTY_TYPES.GLOBAL)) return buildGlobalWarrantyClaimPayload({ ...args, selectedWarrantyType });
  if (normalized.includes(WARRANTY_TYPES.HATCO)) return buildHatcoClaimPayload(args);
  return buildWelbiltClaimPayload(args);
};
