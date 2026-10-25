import { WARRANTY_TYPES } from './WarrantyFields';

const buildClaimLines = registryParts => registryParts.map(part => ({
  type: 'part',
  partNumber: part.part_number != null ? String(part.part_number) : '',
  description: part.description || '',
  qty: Number(part.line_item_count ?? 0),
  requestedRate: Number(part.net_price ?? part.unit_price ?? 0),
}));

const buildHoshizakiClaimPayload = ({ formValues, customerRaw, registryParts }) => ({
  submit: formValues.submitToPortal === 'Yes',
  details: {
    serialMaster: formValues.serialNumber || '',
    modelNumber: formValues.modelNumber || '',
    distributorVendorNumber: formValues['Distributor/Vendor'] || '',
    failDate: formValues.failureDate || '',
    dateRepaired: formValues.RequiredDate || '',
    customerPhone: customerRaw.phone || formValues.customerPhone || '',
    signatureObtained: formValues.SignatureObtained || '',
    customerName: customerRaw.name || formValues.customerName || '',
    address1: customerRaw.address1 || '',
    city: customerRaw.city || '',
    state: customerRaw.state || '',
    zip: customerRaw.zip || '',
    problem: formValues.Problem || '',
    remedy: formValues.Remedy || '',
  },
  parts: buildClaimLines(registryParts),
});

const buildWelbiltClaimPayload = ({ formValues, customerRaw, registryParts }) => {
  const ownerName = customerRaw.name || formValues.customerName || '';
  const [ownerFirstName, ...ownerLastNameParts] = ownerName.trim().split(/\s+/).filter(Boolean);

  return {
    submit: formValues.submitToPortal === 'Yes',
    serialNumber: formValues.serialNumber || '',
    claimType: formValues.claimType || '',
    chargeType: formValues.chargeType || '',
    installDate: formValues.installDate || '',
    purchaseDate: formValues.purchaseDate || '',
    authorizationNumber: formValues.authorizationNumber || '',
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
      serviceIncidentSummary: formValues.serviceIncidentSummary || '',
      currency: 'USD',
      failureDate: formValues.failureDate || '',
      repairCompleted: formValues.repairCompleted || '',
    },
    submitter: {
      invoiceNumber: formValues.invoiceNumber || '',
      invoiceDate: formValues.invoiceDate || '',
      phone: formValues.phoneNumber || '',
      storeNumber: formValues.storeNumber || '',
      email: formValues.email || '',
      referenceInformation: formValues.referenceInformation || '',
      didYourCompanyComplete: formValues.serviceCallCompleted !== 'No',
    },
    lines: buildClaimLines(registryParts),
  };
};

const buildHatcoClaimPayload = ({ formValues, customerRaw, registryParts }) => ({
  submit: formValues.submitToPortal === 'Yes',
  details: {
    serialNumber: formValues.serialNumber || '',
    modelNumber: formValues.modelNumber || '',
    serviceInvoiceNumber: formValues.serviceInvoice || '',
    purchaseDate: formValues.purchaseDate || '',
    serviceDate: formValues.serviceDate || '',
  },
  owner: {
    company: customerRaw.name || formValues.customerName || '',
    ownerEmail: customerRaw.email || formValues.customerEmail || '',
    ownerPhone: customerRaw.phone || formValues.customerPhone || '',
    address1: customerRaw.address1 || '',
    city: customerRaw.city || '',
    state: customerRaw.state || '',
    zip: customerRaw.zip || '',
    equipmentSameAsOwner: true,
  },
  lines: buildClaimLines(registryParts),
});

// GW's portal stores PartsOnly/LaborOnly as the strings "Yes"/"No" in some
// responses and real booleans in others — normalize either shape to a bool.
const toGwBool = value => value === true || value === 'Yes' || value === 'true';

const buildGlobalWarrantyClaimPayload = ({
  formValues,
  registryParts,
  laborLines,
  interfacenumber,
  sono,
  selectedWarrantyType,
}) => {
  const wty = selectedWarrantyType
    ? encodeURIComponent(
        JSON.stringify({
          WarrantyCode: selectedWarrantyType.WarrantyCode,
          WarrantyDesc: selectedWarrantyType.WarrantyDesc,
          WarrantyCodeDesc: selectedWarrantyType.WarrantyCodeDesc,
          PartsOnly: toGwBool(selectedWarrantyType.PartsOnly),
          LaborOnly: toGwBool(selectedWarrantyType.LaborOnly),
          ManufacturerCode: selectedWarrantyType.ManufacturerCode || formValues.manufactureCode || '',
        }),
      )
    : undefined;

  return {
    mfg: formValues.manufactureCode || '',
    serial: formValues.serialNumber || '',
    acct: formValues.AccountNumber || '',
    wty,
    wo:"",
    // wo: interfacenumber || (sono ? String(sono) : ''),
    complaint: "",
    // labor:[],
    // parts:[],
    labor: laborLines.map(line => {
      const hours = Number(line?.work_hours ?? 0);
      const amount = Number(line?.charge_amount ?? 0);
      return {
        TechnicianName: line?.technician_name || line?.interface_number || '',
        Hours: hours,
        ChargeRate: line?.charge_rate ?? (hours > 0 ? amount / hours : amount),
      };
    }),
    parts: registryParts.map(part => ({
      ItemNumber: part?.part_number || '',
      ItemDescription: part?.description || '',
      Quantity: Number(part?.line_item_count ?? 1),
      UnitPrice: Number(part?.net_price ?? part?.unit_price ?? part?.price ?? 0),
    })),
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
}) => {
  const normalized = String(warrantyName || '').trim().toLowerCase();
  const args = { formValues, customerRaw, registryParts, laborLines, primaryContact, interfacenumber, sono };
  if (normalized.includes(WARRANTY_TYPES.HOSHIZAKI)) return buildHoshizakiClaimPayload(args);
  if (normalized.includes(WARRANTY_TYPES.GLOBAL)) return buildGlobalWarrantyClaimPayload({ ...args, selectedWarrantyType });
  if (normalized.includes(WARRANTY_TYPES.HATCO)) return buildHatcoClaimPayload(args);
  return buildWelbiltClaimPayload(args);
};
