// Loads everything the mapped form PDFs need from local SQLite + the workflow
// store, shaped for the HTML builders.
//
// GetMapping `ismapping` picks the layout:
//   '1' → Work Order form          (checkoutFormHtml) — no steps, all WO equipment,
//                                    work order attachments (ref 100)
//   '2' → Work Order Workflow Step form (stepFormHtml) — checklist of the current
//                                    workflow, attachments grouped per step (ref 102)
//   '3' → Work Order Workflow form (checkoutFormHtml) — adds the workflow's steps,
//                                    step (102) + work order (100) attachments
// Footer signature on every level: latest work_order_pre_signature (ref 104).

import RNFS from 'react-native-fs';
import { sniffImageMime } from '../../../../utils/MediaUri';
import { ContentTypes, notesTagsTypes } from '../../../../utils/constants';
import Strings from '../../../../utils/Strings';
import { MathTruncHandler, MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import { useLoginDetailsStore } from '../../../../store/globalStore';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import {
  getAttachmentsByReferenceIdAndType,
  getWorkOrderAttachments,
} from '../../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { getAll, getOne, formatIfDate } from '../viewFormUtils';
import { EQUIP_ORDER } from './checkoutFormHtml';
import { getCompanyLogoPath } from '../../../../services/LocalDeviceStorage';
import { getRegistryDataAync } from '../../../../services/PartsService';
import moment from 'moment';
import { getWorkOrderTimeSheetAsync } from '../../../../services/StatusChangeService';

export const MAPPING_LEVEL = {
  WORK_ORDER_FORM: '1',
  WORKFLOW_STEP_FORM: '2',
  WORKFLOW_FORM: '3',
};

const safeParse = (value, fallback) => {
  try {
    return typeof value === 'string' ? JSON.parse(value) : value ?? fallback;
  } catch {
    return fallback;
  }
};

// The division table's schema comes from the server, so match its address
// columns by name pattern instead of hard-coding one spelling.
const pickField = (row, patterns) => {
  if (!row) return undefined;
  const keys = Object.keys(row);
  for (const re of patterns) {
    const key = keys.find(k => re.test(k) && row[k] != null && String(row[k]).trim() !== '');
    if (key) return row[key];
  }
  return undefined;
};

const today = () => {
  const d = new Date();
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`;
};

// ── Attachment → data URL ────────────────────────────────────────────────────

const IMAGE_EXT = /\.(png|jpe?g|gif|bmp|webp|heic)$/i;

const attachmentName = a => a?.attachment_name || a?.file_name || a?.filename || '';

const isSignatureAttachment = a => (a?.file_type || a?.filetype || '').toLowerCase() === 'signature';

const isPdfAttachment = a => (a?.file_type || '').toLowerCase().includes('pdf') || /\.pdf$/i.test(attachmentName(a));

const isImageAttachment = a =>
  isSignatureAttachment(a) ||
  (a?.file_type || '').toLowerCase().startsWith('image/') ||
  IMAGE_EXT.test(attachmentName(a));

const mimeFor = path => {
  const ext = (path.split('?')[0].split('.').pop() || '').toLowerCase();
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'gif' || ext === 'webp' || ext === 'bmp') return `image/${ext}`;
  return 'image/png';
};

const readLocal = async rawPath => {
  try {
    const cleanPath = rawPath.split('?')[0].replace('file://', '');
    if (!(await RNFS.exists(cleanPath))) return null;
    const base64 = await RNFS.readFile(cleanPath, 'base64');
    return `data:${sniffImageMime(base64) ?? mimeFor(cleanPath)};base64,${base64}`;
  } catch {
    return null;
  }
};

const fetchRemote = async url => {
  try {
    const blob = await (await fetch(url.replace(/ /g, '%20'))).blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

/**
 * Every image goes into the HTML as base64. Signatures need the original
 * (the thumbnail is a crop); grid photos prefer the thumbnail to keep the
 * HTML — and memory — small.
 */
const resolveAttachmentDataUrl = async (attachment, { preferThumbnail = false } = {}) => {
  if (!attachment) return null;
  if (attachment.thumbnail?.startsWith('data:image')) return attachment.thumbnail;

  const originals = [
    attachment.original_file_path,
    attachment.original_path_url,
    attachment.local_file_path,
    attachment.file_path,
    attachment.path_url,
  ];
  const candidates = (preferThumbnail ? [attachment.thumbnail_url, ...originals] : [...originals, attachment.thumbnail_url])
    .filter(c => typeof c === 'string' && c.length > 0);

  for (const candidate of candidates) {
    const result = /^https?:\/\//.test(candidate) ? await fetchRemote(candidate) : await readLocal(candidate);
    if (result) return result;
  }
  return null;
};

const toGridItem = async a => ({
  dataUrl: isImageAttachment(a) ? await resolveAttachmentDataUrl(a) : null,
  label: (attachmentName(a).split('.').pop() || 'FILE').toUpperCase(),
});

const getAttachmentsSafe = async (referenceId, referenceType) => {
  try {
    return (await getAttachmentsByReferenceIdAndType(referenceId, referenceType)) || [];
  } catch {
    return [];
  }
};

// ── Steps ────────────────────────────────────────────────────────────────────

// Depth-first, numbered like the web form: 1, 2, 2.1, 2.2, 3 …
const flattenTree = (nodes, stepsById, depth = 0, prefix = '', out = []) => {
  let seq = 0;
  (nodes || []).forEach(node => {
    const step = stepsById[node?.id] ?? stepsById[MathTruncHandler(node?.id)];
    let num = prefix;
    if (step) {
      seq++;
      num = prefix ? `${prefix}.${seq}` : String(seq);
      out.push({ step, depth, num });
    }
    flattenTree(node?.children, stepsById, depth + 1, num, out);
  });
  return out;
};

const workflowTree = wfId => {
  const { stepsByWorkflowId } = useWorkflowDataStore.getState();
  return stepsByWorkflowId?.[MathTruncHandler(wfId)] ?? stepsByWorkflowId?.[wfId] ?? [];
};

const collectWorkflowSteps = step =>
  flattenTree(workflowTree(step?.work_order_workflow_id), useWorkflowDataStore.getState().stepsById);

/** Level 3: every workflow on the work order, each numbered from 1 under its
 *  own name, in creation order (work_order_workflow_id ascending) like the web. */
const collectAllWorkflowStepGroups = () => {
  const { workflows, stepsById } = useWorkflowDataStore.getState();
  return [...(workflows || [])]
    .sort((a, b) => Number(a?.work_order_workflow_id) - Number(b?.work_order_workflow_id))
    .map(wf => ({
      name: wf?.workflow_name || '',
      steps: flattenTree(workflowTree(wf?.work_order_workflow_id), stepsById),
    }))
    .filter(g => g.steps.length > 0);
};

/** Grid attachments of each step (ref 102) — signatures render inline, and the
 *  form step's own generated PDF is left out. */
const loadStepAttachmentGroups = (steps, formStep) =>
  Promise.all(
    steps.map(async ({ step }) => {
      const isFormStep = String(step?.workorder_step_id) === String(formStep?.workorder_step_id);
      const raw = (await getAttachmentsSafe(step?.workorder_step_id, notesTagsTypes.work_order_step)).filter(
        a => !isSignatureAttachment(a) && !(isFormStep && isPdfAttachment(a)),
      );
      return { name: step?.name ?? '', items: await Promise.all(raw.map(toGridItem)) };
    }),
  );

const loadAllWorkOrderAttachments = async sono => {
  try {
    const list = (await getWorkOrderAttachments(MathTruncStringHandler(sono))) || [];
    return Promise.all(list.map(toGridItem));
  } catch {
    return [];
  }
};

const loadStepSignatures = async steps =>
  Object.fromEntries(
    (
      await Promise.all(
        steps
          .filter(({ step }) => step?.type === ContentTypes.SIGNATURE)
          .map(async ({ step }) => [
            step.workorder_step_id,
            await resolveAttachmentDataUrl(
              (step.attachment_list || []).find(isSignatureAttachment) ??
                (step.attachment_list || []).find(a => isImageAttachment(a) && !isPdfAttachment(a)),
            ),
          ]),
      )
    ).filter(([, url]) => url),
  );

const loadPreWorkSignature = async sono => {
  const list = await getAttachmentsSafe(MathTruncStringHandler(sono), notesTagsTypes.work_order_pre_signature);
  const latest = [...list].sort((a, b) => new Date(b.created_date) - new Date(a.created_date))[0];
  return resolveAttachmentDataUrl(latest);
};

// ── Equipment ────────────────────────────────────────────────────────────────

const loadEquipment = async (level, sono, woWorkflowId) => {
  const rows =
    level !== MAPPING_LEVEL.WORKFLOW_STEP_FORM
      ? await getAll(
          `SELECT e.* FROM work_order_equipment woe
           JOIN equipment e ON woe.equipment_id = e.equipment_id
           WHERE woe.work_order_id = ?`,
          [MathTruncHandler(sono) || 0],
        )
      : await getAll(
          `SELECT e.* FROM work_order_workflow wow
           JOIN equipment e ON wow.equipment_id = e.equipment_id
           WHERE wow.work_order_workflow_id = ?`,
          [MathTruncStringHandler(woWorkflowId) || 0],
        );

  // Web columns → local equipment fields. On the web Description1/2 carry the
  // serial and equipment type, so fall back to those when the row has none.
  const equipment = (rows || []).map(row => ({
    model: row?.model_number ?? '',
    serial: row?.serial_number ?? '',
    equipmenttype: row?.equipment_type ?? '',
    description1: row?.description1 ?? row?.serial_number ?? '',
    description2: row?.description2 ?? row?.equipment_type ?? '',
  }));
  return { equipment, equipmentColumns: EQUIP_ORDER, primaryEquipment: rows?.[0] ?? null };
};

// ── Line items & labor ───────────────────────────────────────────────────────

// Parts on the work order — same source as the Registry tab (online only).
const loadLineItems = async interfaceNumber => {
  if (!interfaceNumber) return [];
  try {
    const res = await getRegistryDataAync(interfaceNumber);
    return (Array.isArray(res) ? res : [])
      .map(item => ({ ...item, quantity: item?.quantity ?? item?.line_item_count }))
      .filter(item => Number(item.quantity) > 0);
  } catch {
    return [];
  }
};

// Labor rows from /Maintenance/TimeSheet (online only). The API returns only
// technician_code, so names come from the local technician table.
const loadLaborActivities = async sono => {
  let res;
  try {
    res = await getWorkOrderTimeSheetAsync(MathTruncStringHandler(sono));
  } catch {
    return [];
  }
  const rows = Array.isArray(res) ? res : res?.data ?? [];

  const codes = [...new Set(rows.map(r => r?.technician_code).filter(Boolean).map(String))];
  const techRows = codes.length
    ? await getAll(
        `SELECT technician_code, name FROM technician WHERE technician_code IN (${codes.map(() => '?').join(',')})`,
        codes,
      )
    : [];
  const nameByCode = new Map((techRows || []).map(t => [String(t.technician_code), t.name]));

  return rows
    .map(r => {
      const start = moment(r?.date ?? r?.start_time);
      let hours = r?.hours ?? r?.total_hours;
      if (hours == null && r?.start_time && r?.end_time) {
        let seconds = moment(r.end_time).diff(moment(r.start_time), 'seconds');
        if (seconds < 0) seconds += 24 * 60 * 60;
        hours = seconds / 3600;
      }
      const n = parseFloat(hours);
      return {
        technician_code: r?.technician_code ?? r?.tech_code ?? '',
        technician_name: r?.technician_name ?? nameByCode.get(String(r?.technician_code)) ?? '',
        date: start.isValid() ? start.format('MM/DD/YYYY') : r?.date ?? '',
        hours: isNaN(n) ? hours ?? '' : n.toFixed(2),
      };
    });
};

// ── Main loader ──────────────────────────────────────────────────────────────

/**
 * @param {object} args
 * @param {string} args.sono      work order id
 * @param {object} args.step      the Complete Form step (store object)
 * @param {string} args.level     GetMapping `ismapping` ('1' | '2' | '3')
 * @param {string} [args.formName] GetMapping master form name (level 2 subtitle)
 */
export const loadMappedFormData = async ({ sono, step, level, formName }) => {
  const { [Strings.COMPANYID]: divisionId, [Strings.TECH_ID]: techCode } = useLoginDetailsStore.getState() || {};

  const workOrder = await getOne('SELECT * FROM work_order WHERE work_order_id = ?', [
    MathTruncStringHandler(sono) || 0,
  ]);
  const [customer, division, technician, workflowRow, equipmentData, preWorkSignature] = await Promise.all([
    getOne('SELECT * FROM customer WHERE customer_id = ?', [workOrder?.customer_id || 0]),
    getOne('SELECT * FROM division WHERE division_id = ?', [divisionId || 0]),
    getOne('SELECT * FROM technician WHERE technician_code = ?', [techCode || 0]),
    getOne('SELECT * FROM work_order_workflow WHERE work_order_workflow_id = ?', [
      MathTruncStringHandler(step?.work_order_workflow_id) || 0,
    ]),
    loadEquipment(level, sono, step?.work_order_workflow_id),
    loadPreWorkSignature(sono),
  ]);
  const masterData = safeParse(workOrder?.master_data, {}) || {};

  const eq = equipmentData.primaryEquipment;

  const isStepForm = level === MAPPING_LEVEL.WORKFLOW_STEP_FORM;
  const isWorkflowForm = level === MAPPING_LEVEL.WORKFLOW_FORM;
  // Level 2: the current workflow; level 3: every workflow, grouped; level 1: none
  const stepGroups = isWorkflowForm ? collectAllWorkflowStepGroups() : [];
  const steps = isStepForm ? collectWorkflowSteps(step) : stepGroups.flatMap(g => g.steps);

  const [attachmentGroups, woAttachments, stepSignatures, lineItems, activities] = await Promise.all([
    isStepForm ? loadStepAttachmentGroups(steps, step) : [],
    // Level 3: every attachment on the work order (same list as the Media tab)
    isWorkflowForm ? loadAllWorkOrderAttachments(sono) : [],
    loadStepSignatures(steps),
    // Levels 1 and 3 carry the work order's parts and labor
    isStepForm ? [] : loadLineItems(workOrder?.interface_number),
    isStepForm ? [] : loadLaborActivities(sono),
  ]);
  const materialTotal = lineItems.reduce((sum, li) => sum + (parseFloat(li?.extended_price) || 0), 0);
  // Stored as a local file path (…/files/ninepack/CompanyLogo.jpg). The PDF's
  // WebView can't load app files by path, so embed it as a data URL.
  const logoPath = await getCompanyLogoPath();
  const logo = typeof logoPath === 'string' && logoPath.length > 0 ? await readLocal(logoPath) : null;

  const fields = {
    Date: today(),
    Wono: workOrder?.interface_number ?? workOrder?.interfacenumber ?? sono,
    equip_interface_number: eq?.interface_number,
    division_name: division?.division_name ?? division?.name,
    // The local division row (from /Maintenance/GetDivisionPreferences) carries
    // no address today — these stay blank until an address source is added.
    division_address: pickField(division, [/^(division_)?address$/i]),
    division_city: pickField(division, [/^(division_)?city$/i]),
    division_state: pickField(division, [/^(division_)?state$/i]),
    division_zip_code: pickField(division, [/^(division_)?zip_code$/i]),
    Name: customer?.name ?? workOrder?.customer_name,
    cust_Address: customer?.address,
    cust_city: customer?.city,
    cust_state: customer?.state,
    cust_zip_code: customer?.zip_code,
    charge_customer: workOrder?.charge_customer ?? masterData?.charge_customer,
    Terms: workOrder?.terms ?? masterData?.Terms ?? masterData?.terms,
    bill_comment: workOrder?.bill_comment ?? masterData?.bill_comment,
    description: workOrder?.description ?? masterData?.description,
    technician_name: technician?.name ?? technician?.technician_name,
    equip_serial: eq?.serial_number,
    equip_model: eq?.model_number,
    equip_manufacturer: eq?.manufacturer_code,
    equip_install_date: formatIfDate(eq?.install_date),
    equip_warranty_date: formatIfDate(eq?.warranty_date),
    customer_signature_url: preWorkSignature,
    stepSignatures,
    logo,
    Materialtotal: lineItems.length > 0 ? materialTotal.toFixed(2) : '',
  };

  return {
    level,
    fields,
    equipment: equipmentData.equipment,
    equipmentColumns: equipmentData.equipmentColumns,
    steps,
    stepGroups,
    lineItems,
    activities,
    // Level 2 groups attachments per step; level 3 shows one flat numbered grid
    attachmentGroups,
    attachments: woAttachments,
    workflowName: workflowRow?.name ?? workflowRow?.workflow_name,
    formName,
  };
};
