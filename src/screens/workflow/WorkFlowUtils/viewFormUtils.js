import db from "../../../sqlDatabase/SqliteMainDb";
import RNFS from 'react-native-fs';
import {PDFDocument, rgb} from 'pdf-lib';
import { Buffer } from 'buffer';
import { Platform } from "react-native";
import { MathTruncHandler, MathTruncStringHandler } from "../../../components/MathTruncHandler";
import Strings from "../../../utils/Strings";
import ReactNativeBlobUtil from 'react-native-blob-util';
import { SubNavigation } from "../../../navigation/SubNavigation";
import { ACCEPT, APIMETHODS, BEARER_VALUE, CONTENT_TYPE, ContentTypes, notesTagsTypes, PDFCOMVIEW } from "../../../utils/constants";
import { getToken, useLoginDetailsStore } from "../../../store/globalStore";
import { getWoFlowStepAndType } from "../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes";
import useWorkflowDataStore from "../WorkflowStore/stores/WorkflowDataStore";
import { generateUuiduuidv4 } from "../../../services/Uuid";
import { getFileTimestamp, sanitizeDisplayName, uploadMediaToBlob } from "../../../services/AttachmentServices";
import { updateStepComplete } from "../../../sqlDatabase/LocalDbComponents/WorkflowsRepository";
import { downloadFormAttribute, parseList, sameId } from "../../../services/WorkFlowService";
import { toLocalFileName } from "../../../services/LocalDeviceStorage";
import NetInfo from '@react-native-community/netinfo';
import Environment from "../../../config/Environment";
import { ensureFieldAppearances, extractFormFields, findStepForField, readFormMarkers, removeFormMarkerFields } from "../../../utils/pdfFormMarkers";
import { syncFormPdfFromStepAttachment } from "./formAttachmentSync";

const executeSql = (query, params = []) =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        query,
        params,
        (_, res) =>{
           resolve(res)
          },
        (_, err) => reject(err),
      );
    });
  });

export const getOne = async (query, params = []) => {
  const res = await executeSql(query, params);
  return res.rows.length ? res.rows.item(0) : null;
};

export const getAll = async (query, params = []) => {
  const res = await executeSql(query, params);
  return res.rows.raw();
};

const buildWorkflowMaps = workOrderWorkflowStep => {
  const workflowSteps = workOrderWorkflowStep.map(
    i => JSON.parse(i.attribute)[0],
  );

  return {
    workflowSteps,
    workflowStepMap: new Map(
      workflowSteps.map(s => [s.workflow_step_id, s]),
    ),
    woStepMap: new Map(
      workOrderWorkflowStep.map(s => [s.workflow_step_id, s]),
    ),
  };
};

// work_order_workflow_ids recorded on the opened step's attribute-level associated_workflow
const getLinkedWoWorkflowIds = (workOrderWorkflowStep, wostepid) => {
  const row = workOrderWorkflowStep.find(s => sameId(s?.work_order_workflow_step_id, wostepid));
  let associated = [];
  try {
    associated = parseList(JSON.parse(row?.attribute)?.[0]?.associated_workflow);
  } catch {}
  return associated.map(wf => wf?.work_order_workflow_id).filter(Boolean);
};

// work_order_workflow_step rows of the workflows added from the opened step
// (wostepid, one of workOrderWorkflowStep): their steps have their own fields on
// the step's form, filled from and read back into those rows.
export const getLinkedWorkflowSteps = async (workorderId, workOrderWorkflowStep, wostepid) => {
  const linkedWoWorkflowIds = getLinkedWoWorkflowIds(workOrderWorkflowStep, wostepid);
  const linkedSteps = linkedWoWorkflowIds.length
    ? await getAll(
        `SELECT * FROM work_order_workflow_step WHERE work_order_id = ? AND work_order_workflow_id IN (${linkedWoWorkflowIds.map(() => '?').join(',')})`,
        [MathTruncStringHandler(workorderId) || 0, ...linkedWoWorkflowIds.map(id => MathTruncStringHandler(id))],
      )
    : [];
  return { linkedWoWorkflowIds, linkedSteps };
};

// { equipment, manufacturer } per linked workflow, in the given order. A failure here
// only drops the extra slots, so the opened workflow's form still fills as before.
const getLinkedEquipmentSlots = async linkedWoWorkflowIds => {
  if (!linkedWoWorkflowIds.length) return [];
  try {
    const rows = await getAll(
      `SELECT wow.work_order_workflow_id AS linked_wo_workflow_id, e.* FROM work_order_workflow wow
       JOIN equipment e ON wow.equipment_id = e.equipment_id
       WHERE wow.work_order_workflow_id IN (${linkedWoWorkflowIds.map(() => '?').join(',')})`,
      linkedWoWorkflowIds.map(id => MathTruncStringHandler(id)),
    );
    return await Promise.all(
      linkedWoWorkflowIds.map(async id => {
        const row = rows.find(r => sameId(r?.linked_wo_workflow_id, id));
        if (!row) return { equipment: null, manufacturer: null };
        const { linked_wo_workflow_id, ...equipment } = row;
        const manufacturer = equipment.manufacturer_code
          ? await getOne('SELECT * FROM manufacturer WHERE manufacturer_code = ?', [equipment.manufacturer_code])
          : null;
        return { equipment, manufacturer };
      }),
    );
  } catch (error) {
    console.error('Error loading linked workflow equipment:', error);
    return [];
  }
};

// Whether a work order step is answered with a choice (Yes/No, dropdown, ...):
// its choice_attribute lists the options.
const hasStepChoices = woStep => {
  try {
    const parsed = JSON.parse(woStep?.choice_attribute || '[]');
    return Array.isArray(parsed) && parsed.length > 0;
  } catch {
    return false;
  }
};

const buildChoiceMap = (workOrderWorkflowStep, map) => {
  for (const step of workOrderWorkflowStep) {
    if (!step?.choice_attribute) continue;
    let parsed;
    try {
      parsed = JSON.parse(step?.choice_attribute);
    } catch {
      continue;
    }
    if (parsed?.length <= 0) continue;

    for (const choice of parsed) {
      const id = Number(choice?.workflow_step_choice_id);
        map.set(id, choice?.response);
    }
  }
  return map;
};


export const buildFieldMaps = (localFields, calculationFields, remoteFields) => ({
  localMap: new Map(
    (localFields || []).map(f => [f.pdf_field.toLowerCase(), f]),
  ),
  calcMap: new Map(
    (calculationFields || []).map(f => [
      f.pdf_field.toLowerCase(),
      f,
    ]),
  ),
  remoteMap: new Map(
    (remoteFields || []).map(f => [
      f.pdf_field.toLowerCase(),
      f,
    ]),
  ),
});

// Reuse the step's existing PDF name so a regenerated form replaces the old attachment
export const resolvePdfFileName = (selectedstep, signaturePdfFileName) => {
  let newFileName;
  if(signaturePdfFileName){
    newFileName = signaturePdfFileName;
  } else if (selectedstep?.attachment_list?.length > 0) {
    newFileName = selectedstep?.attachment_list?.[0]?.attachment_name || selectedstep?.attachment_list?.[0]?.filename;
  } else {
    const fileBase = sanitizeDisplayName(selectedstep?.name) || String(selectedstep?.workorder_step_id);
    const timestamp = getFileTimestamp();
    const fileName = `${fileBase}_${timestamp}.pdf`;
    newFileName = replaceSpacesWithUnderscore(fileName);
  }
  if (!newFileName?.toLowerCase().endsWith('.pdf')) {
    newFileName = `${newFileName}.pdf`;
  }
  // A reused attachment name can carry a "/" from the form name
  return toLocalFileName(newFileName);
};

export const getPdfFolderPath = () =>
  `${Platform.OS === 'android' ? RNFS.ExternalDirectoryPath : RNFS.DocumentDirectoryPath}/ninepack`;

const preparePdfFile = async (mappings, wostepid, selectedstep, signaturePdfFileName, workorderId) => {
  const baseDir =
    Platform.OS === 'android'
      ? RNFS.ExternalDirectoryPath
      : RNFS.DocumentDirectoryPath;

  const folderPath = `${baseDir}/ninepack`;

  const workflowStepRow = await getOne(
    'SELECT original_path_url FROM work_order_workflow_step WHERE work_order_workflow_step_id = ? AND work_order_id = ?',
    [MathTruncStringHandler(selectedstep?.workorder_step_id) || 0, MathTruncStringHandler(workorderId) || 0],
  );

  const { isConnected }  = await NetInfo.fetch();
  // The sponsor's copy of the form, downloaded with the forms list.
  const masterFormPath = `${folderPath}/${toLocalFileName(mappings?.name)}`;
  let originalPath;
  if (workflowStepRow?.original_path_url) {
    originalPath = workflowStepRow.original_path_url;
  } else if (isConnected) {
    originalPath = await downloadFormAttribute(selectedstep?.workorder_step_id, workorderId).catch(() => null);
    // The server has no per-step file for some steps (an AI-generated form,
    // one not generated yet): the form's own copy is the blank to fill then,
    // when it is on the device.
    if (!originalPath && mappings && (await RNFS.exists(masterFormPath))) {
      originalPath = masterFormPath;
    }
    if (!originalPath) {
      // No PDF for this step's form at all (null form_attribute_url, no copy here)
      return { success: false, data: [], reason: NO_MASTER_FORM_REASON };
    }
  } else {
    if (!mappings) {
      // Master form isn't on the device: same message as a step with no form linked
      return { success: false, data: [], reason: NO_MASTER_FORM_REASON };
    }
    originalPath = masterFormPath;
  }

  const newFileName = resolvePdfFileName(selectedstep, signaturePdfFileName);
  const newFilePath = `${folderPath}/${newFileName}`;
  // The step's form as last saved on any device, when newer than the copy here
  await syncFormPdfFromStepAttachment(selectedstep, newFileName, newFilePath);

  if (!(await RNFS.exists(newFilePath))) {
    if (!originalPath || !(await RNFS.exists(originalPath))) {
      throw new Error(`The form "${mappings?.name || ''}" is not on this device yet.`);
    }
    await RNFS.copyFile(originalPath, newFilePath);
  }

  return { newFileName, newFilePath };
};

// Mapped tables that repeat once per linked workflow: "Serial" / "Serial_1" is the
// opened workflow's equipment, "Serial_2" the first linked workflow's, and so on.
const EQUIPMENT_SLOT_TABLES = new Set(['equipment', 'manufacturer']);

// The equipment-slot mapping for a "<base>_<n>" field, or null when the name has no
// slot suffix, its base isn't an equipment mapping, or its own exact mapping points
// somewhere else (a field that just happens to end in _<n>).
const getEquipmentSlotMapping = (localMap, key) => {
  const [, base, slotNo] = key.match(/^(.+)_([1-9]\d*)$/) ?? [];
  const slotted = base && localMap.get(base);
  if (!slotted || !EQUIPMENT_SLOT_TABLES.has(slotted.table_name)) return null;
  const exact = localMap.get(key);
  if (exact && (exact.table_name !== slotted.table_name || exact.field_name !== slotted.field_name)) {
    return null;
  }
  return { mapping: slotted, slot: Number(slotNo) };
};

// The data a master (dot-less) field fills from, for extractFormFields:
// source is "local" (tableName.fieldName of dataSources), "calculation"
// (caliculation_data[fieldName]), "remote" (masterData[fieldName]) or null.
// equipmentSlot is the per-linked-workflow equipment mapping of a "<base>_<n>"
// field; fillSimpleFields uses it only when linked workflows exist.
export const resolveMasterMapping = ({ localMap, calcMap, remoteMap }, pdfName) => {
  const key = pdfName.toLowerCase();
  const slotted = getEquipmentSlotMapping(localMap, key);
  const equipmentSlot = slotted
    ? { slot: slotted.slot, tableName: slotted.mapping.table_name, fieldName: slotted.mapping.field_name }
    : null;

  if (localMap.has(key)) {
    const f = localMap.get(key);
    return { source: 'local', tableName: f.table_name, fieldName: f.field_name, equipmentSlot };
  }
  if (calcMap.has(key)) {
    return { source: 'calculation', tableName: null, fieldName: calcMap.get(key).field_name, equipmentSlot };
  }
  if (remoteMap.has(key)) {
    return { source: 'remote', tableName: null, fieldName: remoteMap.get(key).pdf_field, equipmentSlot };
  }
  // Not mapped: only an equipment slot (used when linked workflows exist) can fill it
  return equipmentSlot ? { source: null, tableName: null, fieldName: null, equipmentSlot } : null;
};

// A step attribute plus the work order step row it belongs to, the shape
// extractFormFields' findStep returns.
const withStepRow = (attr, row) => ({
  ...attr,
  work_order_workflow_step_id: row?.work_order_workflow_step_id ?? null,
  work_order_workflow_id: row?.work_order_workflow_id ?? null,
});

// Ties a field to a step by master_form_field only, to the exact work order step
// row: the first of `steps` (work_order_workflow_step rows) that names it.
const buildMasterFormFieldFinder = steps => {
  const rows = steps
    .map(row => {
      try {
        return { attr: JSON.parse(row.attribute)?.[0], row };
      } catch {
        return null;
      }
    })
    .filter(entry => entry?.attr);

  return (_pdfName, name) => {
    const key = name.trim().toLowerCase();
    const match = rows.find(
      ({ attr }) =>
        typeof attr.master_form_field === 'string' &&
        attr.master_form_field.trim().toLowerCase() === key,
    );
    return match ? withStepRow(match.attr, match.row) : null;
  };
};

// The findStep for extractFormFields on a form opened from ownSteps' workflow.
// Alone, a field is tied as it always was: its "__step_<id>" marker, then
// master_form_field (findStepForField). Linked workflows' steps can share
// workflow_step_id (and so markers) with the opened workflow's, so with them a
// field is tied by master_form_field only, the opened workflow's rows first.
export const buildStepFinder = (ownSteps, linkedSteps, markers) => {
  if (linkedSteps?.length) return buildMasterFormFieldFinder([...ownSteps, ...linkedSteps]);
  const { workflowSteps, woStepMap } = buildWorkflowMaps(ownSteps);
  return (pdfName, name) => {
    const step = findStepForField(workflowSteps, markers, pdfName, name);
    return step ? withStepRow(step, woStepMap.get(step.workflow_step_id)) : null;
  };
};

// Work order step rows by work_order_workflow_step_id, for a field's workOrderWorkflowStepId.
export const buildStepRowMap = rows =>
  new Map(rows.map(row => [String(row.work_order_workflow_step_id), row]));

// The fields of a form tied to one work order step row, by its master_form_field
// (as signing has always matched them), with or without a choice suffix.
const findStepRowFields = (pdfDoc, form, stepRow) =>
  stepRow
    ? extractFormFields(pdfDoc, form, { findStep: buildMasterFormFieldFinder([stepRow]) }).filter(
        descriptor => descriptor.bindingType === 'step',
      )
    : [];

// Choices a Signature step offers that hold text, not the signature (the API's
// generatePdfByStep skips the same ones when it draws a signature).
const TEXT_CHOICES = new Set(['note', 'inputvalue', 'checkbox']);
// Field types a signature can sit on when the field has no choice suffix
const SIGNATURE_SLOT_TYPES = new Set(['text', 'signature', 'image', 'button']);

// Whether a field tied to a Signature step shows its signature
const isSignatureSlot = descriptor =>
  descriptor.choice == null
    ? SIGNATURE_SLOT_TYPES.has(descriptor.type)
    : !TEXT_CHOICES.has(descriptor.choice.toLowerCase());

// The rectangle of a field's first widget and the page it is on (page 1 when
// unknown, where signatures were always drawn).
const getWidgetPlacement = (pdfDoc, descriptor) => {
  const pages = pdfDoc.getPages();
  const rect = descriptor.field.acroField.getWidgets()[0]?.getRectangle();
  return { rect, page: pages[descriptor.page ?? 0] ?? pages[0] };
};

// { choice_result } of a work order step, stored as JSON text or already parsed.
const parseChoiceResult = woStep => {
  const value = woStep?.choice_result;
  if (value && typeof value === 'object') return value;
  try {
    return JSON.parse(value || '{}') ?? {};
  } catch {
    return {};
  }
};

export const fillSimpleFields = ({
  form,
  fields,
  dataSources,
  masterData,
  caliculation_data,
  markers,
  equipmentSlots = [],
}) => {
  for (const descriptor of fields) {
    // Mapped fields, plus the unbound ones without a choice suffix (locked and
    // left blank, as before); an unbound "<base>.<Choice>" field stays untouched.
    const unbound = descriptor.bindingType === 'none' && descriptor.choice == null;
    if (descriptor.bindingType !== 'master' && !unbound) continue;
    const { pdfName } = descriptor;

    // Unbound checkboxes, radios, etc. from the Form Builder have no dot either;
    // getTextField throws on them, which used to abort every field after it.
    let tf;
    try {
      tf = form.getTextField(pdfName);
    } catch {
      continue;
    }
    if (!tf) continue;

    tf.enableReadOnly();
    // An image/attachment/barcode slot is not a text value.
    if (markers?.nonTextFields.has(pdfName)) continue;
    tf.setFontSize(10);

    // Only when linked workflows exist; otherwise every field fills exactly as before.
    if (equipmentSlots.length > 1 && descriptor.equipmentSlot) {
      const { slot, tableName, fieldName } = descriptor.equipmentSlot;
      tf.setText(
        String(formatIfDate(equipmentSlots[slot - 1]?.[tableName]?.[fieldName] ?? '')),
      );
    } else if (descriptor.source === 'local') {
      tf.setText(
        String(formatIfDate(dataSources[descriptor.tableName]?.[descriptor.fieldName] ?? '')),
      );
    } else if (descriptor.source === 'calculation') {
      tf.setText(
        String(formatIfDate(caliculation_data?.[descriptor.fieldName] ?? '')),
      );
    } else if (descriptor.source === 'remote') {
      tf.setText(
        String(formatIfDate(masterData?.[descriptor.fieldName] ?? '')),
      );
    }
  }
};

const fillStepFields = async ({
  form,
  fields,
  woStepByRowId,
  choiceMap,
  noteSummary,
  markers,
}) => {
  for (const descriptor of fields) {
    if (descriptor.bindingType !== 'step') continue;
    const { field, pdfName: actual, name: base, choice: type, stepType } = descriptor;

    const woStep = woStepByRowId.get(String(descriptor.workOrderWorkflowStepId));
    if (!woStep) continue;

    if (field.constructor.name === 'PDFTextField') {
      const textField = form.getTextField(actual);
      // The Form Builder registers signature and image/attachment/barcode slots
      // as text fields. They take no typed text: the signature is drawn over
      // the field, so lock them rather than fill them with the step's note.
      // Without a choice suffix the step type says so instead.
      const isMediaSlot =
        type === 'Signature' ||
        markers?.nonTextFields.has(actual) ||
        (type == null && (stepType === 'Signature' || stepType === 'Attach Content'));
      if (isMediaSlot) {
        textField.enableReadOnly();
        continue;
      }
      // Without a choice suffix, a text field on a choice step (Yes/No,
      // dropdown) has no text of the step's to show, and saving one back would
      // send an empty choice_result. Locked and left as it is, as before such
      // fields were tied to steps.
      if (type == null && hasStepChoices(woStep)) {
        textField.enableReadOnly();
        textField.setFontSize(10);
        continue;
      }
      await HandleUpdateFields(
        textField,
        woStep,
        type,
        noteSummary,
        woStep.work_order_workflow_step_id,
      );
    }

    if (field.constructor.name === 'PDFCheckBox' && type == null) {
      // No choice suffix, so no option to compare a Yes/No answer with: same rule
      // as the API (generatePdfByStep), checked once a step with no recorded
      // choice (a Check Box step) is complete. Never unchecked, so a box ticked
      // by hand in the viewer stays.
      if (String(woStep.step_complete) === '1' && !parseChoiceResult(woStep)?.choice_result) {
        await HandleUpdateCheckBox(form.getCheckBox(actual), true, base);
      }
      continue;
    }

    if (field.constructor.name === 'PDFCheckBox') {
      let checked = false;

      if (type === 'CheckBox') {
        checked = String(woStep.step_complete) === '1';
      } else {
        const parsed = JSON.parse(woStep.choice_result || '{}');
        checked =
          choiceMap?.get(Number(parsed?.choice_result))?.toLowerCase() ===
          type.toLowerCase();
      }

      await HandleUpdateCheckBox(form.getCheckBox(actual), checked, base);
    }

    if (field.constructor.name === 'PDFDropdown') {
      const dropdown = form.getDropdown(actual);
      if (!dropdown) continue;

      let parsed;
      try {
        parsed = JSON.parse(woStep.choice_result || '{}');
      } catch {
        continue;
      }

      const response = choiceMap?.get(Number(parsed?.choice_result));
      if (response) {
        await Handledropdown(dropdown, response);
      }
    }
  }
};

// getPdfmapping_fields failure reason when the step has no master form linked
export const NO_MASTER_FORM_REASON = 'no_master_form';
export const NO_MASTER_FORM_MESSAGE =
  'No form is linked to this step. Please contact your administrator or check the workflow in Maintenance.';

const replaceSpacesWithUnderscore = (fileName) => {   return fileName.replace(/ /g, '_'); };

export const getPdfmapping_fields = async (
  workorderId,
  step,
  workorder_workflow_id,
  workflow_id,
  wostepid,
  selectedstep,
  caliculation_data,
  localFields,
  calculationFields,
  remoteFields,
  navigation,
  assignmentId,
  signaturePdfFileName = null
) => {
  try {
    const [sponsor_id, techCode, division_id] = await Promise.all([
      useLoginDetailsStore.getState()?.[Strings.SPONSOR],
      useLoginDetailsStore.getState()?.[Strings.TECH_ID],
      useLoginDetailsStore.getState()?.[Strings.COMPANYID],
    ]);

    const [
      workOrder,
      workOrderWorkflowStep,
      workflowStepDetails,
      assignmentData,
      sponsorData,
    ] = await Promise.all([
      getOne('SELECT * FROM work_order WHERE work_order_id = ?', [
        MathTruncStringHandler(workorderId),
      ]),
      getAll(
        'SELECT * FROM work_order_workflow_step WHERE work_order_id = ? AND work_order_workflow_id = ?',
        [MathTruncStringHandler(workorderId) ? MathTruncStringHandler(workorderId) : 0, MathTruncStringHandler(workorder_workflow_id) ? MathTruncStringHandler(workorder_workflow_id) : 0],
      ),
      getOne('SELECT * FROM workflow_step WHERE workflow_step_id = ?', [
        step ? step : 0,
      ]),
      getOne('SELECT * FROM assignment WHERE technician_code = ?', [
        techCode ? techCode : 0,
      ]),
      getOne('SELECT * FROM sponsor WHERE sponsor_id = ?', [sponsor_id ? sponsor_id : 0]),
    ]);
    // Steps of the workflows added from this step (associated_workflow entries with a
    // work_order_workflow_id) fill their own fields on the form too.
    const { linkedWoWorkflowIds, linkedSteps } = await getLinkedWorkflowSteps(
      workorderId,
      workOrderWorkflowStep,
      wostepid,
    );
    const formSteps = [...linkedSteps, ...workOrderWorkflowStep];

    const woStepByRowId = buildStepRowMap(formSteps);
    // The opened step's master_form is looked up in its own workflow only
    const { workflowStepMap } = buildWorkflowMaps(workOrderWorkflowStep);
    const map = new Map();
    const choiceMap = buildChoiceMap(formSteps, map);
    const { localMap, calcMap, remoteMap } = buildFieldMaps(
      localFields,
      calculationFields,
      remoteFields,
    );

    const [
      customerData,
      contactData,
      equipmentData,
      technicianData,
      divisionRaw,
      noteSummary,
    ] = await Promise.all([
      getOne('SELECT * FROM customer WHERE customer_id = ?', [
        workOrder.customer_id ? workOrder.customer_id : 0,
      ]),
      getOne('SELECT * FROM contact WHERE contact_id = ?', [
        workOrder.contact_id ? workOrder.contact_id : 0,
      ]),
      getOne(
        `SELECT e.* FROM work_order_workflow wow
         JOIN equipment e ON wow.equipment_id = e.equipment_id
         WHERE wow.work_order_workflow_id = ? LIMIT 1`,
        [MathTruncStringHandler(workorder_workflow_id) ? MathTruncStringHandler(workorder_workflow_id) : 0],
      ),
      getOne('SELECT * FROM technician WHERE technician_code = ?', [
        techCode,
      ]),
      getOne('SELECT * FROM division WHERE division_id = ?', [
        division_id,
      ]),
      getAll('SELECT * FROM note WHERE work_order_id = ?', [MathTruncStringHandler(workorderId) ? MathTruncStringHandler(workorderId) : 0]),
    ]);

    const manufacturerData = equipmentData
      ? await getOne(
          'SELECT * FROM manufacturer WHERE manufacturer_code = ?',
          [equipmentData.manufacturer_code],
        )
      : null;

    const divisionData = divisionRaw
      ? { ...divisionRaw, name: divisionRaw.division_name }
      : null;

    // Slot 1 is the opened workflow's equipment; slots 2.. follow the linked workflows
    // in associated_workflow order (blank when one has no equipment yet).
    const equipmentSlots = [
      { equipment: equipmentData, manufacturer: manufacturerData },
      ...(await getLinkedEquipmentSlots(linkedWoWorkflowIds)),
    ];

    const dataSources = {
      customer: customerData,
      work_order: workOrder,
      contact: contactData,
      assignment: assignmentData,
      sponsor: sponsorData,
      equipment: equipmentData,
      technician: technicianData,
      division: divisionData,
      manufacturer: manufacturerData,
    };

    const masterData = JSON.parse(workOrder?.master_data || '{}');
    const stepp = workflowStepMap.get(step);
    let masterformArr = stepp?.master_form || [];
    if(typeof masterformArr === 'string'){
      masterformArr = JSON.parse(masterformArr);
    }
    if (!Array.isArray(masterformArr) || masterformArr.length === 0) {
      // No form linked to this step: report it instead of returning an empty success
      console.warn(
        `Complete Form step has no master form linked (work order ${workorderId}, workflow step ${step})`,
      );
      return { success: false, data: [], reason: NO_MASTER_FORM_REASON };
    }
    let result;

    for (const mf of masterformArr) {
      const mappings = await getOne(
        'SELECT pdf_mapping_fields, name FROM master_form WHERE master_form_id = ?',
        [mf.master_form_id],
      );
      const preparedFile = await preparePdfFile(
        mappings,
        wostepid,
        selectedstep,
        signaturePdfFileName,
        workorderId
      );
      if (preparedFile?.reason === NO_MASTER_FORM_REASON) {
        return preparedFile;
      }
      const { newFileName, newFilePath } = preparedFile;

      const pdfDoc = await PDFDocument.load(
        await RNFS.readFile(newFilePath, 'base64'),
      );

      const form = pdfDoc.getForm();
      // AI-generated forms arrive without field appearances; nothing below
      // (filling, marker removal, saving) works on a field without one.
      await ensureFieldAppearances(pdfDoc, form);
      const markers = readFormMarkers(form);
      // Every real field with its layout and binding: step fields carry their
      // workflow step, master fields their data mapping.
      const fields = extractFormFields(pdfDoc, form, {
        resolveMaster: pdfName => resolveMasterMapping({ localMap, calcMap, remoteMap }, pdfName),
        findStep: buildStepFinder(workOrderWorkflowStep, linkedSteps, markers),
      });

      try {
        fillSimpleFields({
          form,
          fields,
          dataSources,
          masterData,
          caliculation_data,
          markers,
          equipmentSlots,
        });
      } catch (err) {
      }
      try{
      await fillStepFields({
        form,
        fields,
        woStepByRowId,
        choiceMap,
        noteSummary,
        markers,
      });
      } catch (err) {
      }

      removeFormMarkerFields(form);

      const bytes = await pdfDoc.save({
        useObjectStreams: false,
        defaultUpdateAppearances: true,
      });

      const pdfBase64 = Buffer.from(bytes).toString('base64');
      await ReactNativeBlobUtil.fs.writeFile(newFilePath, pdfBase64, 'base64');

      SubNavigation({
        to: PDFCOMVIEW,
        navigation,
        params: {
          fileName: newFileName,
          filePath: newFilePath,
          workorder: workorderId,
          workflow_step_id: step,
          workorder_workflow: workorder_workflow_id,
          workflow_id,
          item: selectedstep,
          assignmentId,
          action: 'edit'
        },
      });

      result = {
        name: newFileName,
        path: newFilePath,
        pdf: pdfBase64,
        workflows: workflowStepDetails,
      };
    }

    return { success: true, data: [result] };
  } catch (error) {
    return { success: false, data: {}, reason: error.message };
  }
};



export const getSignFormMappings = async (
  currentAttachments,
  signatureBase64,
  sono,
  sinatureStep,
  viewFormStep,
) => {
   const {
      workflow_id: workFlowId,
      work_order_workflow_id,
      workorder_step_id,
    } = sinatureStep;

    const workOrderWorkflowStep = await getAll(
      'SELECT * FROM work_order_workflow_step WHERE work_order_id = ? AND work_order_workflow_id = ?',
      [
        MathTruncStringHandler(sono) || 0,
        MathTruncStringHandler(work_order_workflow_id) || 0,
      ],
    );

    if (!workOrderWorkflowStep?.length) return;

    const workflowSteps = workOrderWorkflowStep?.map(item => {

    try {
      return {
        choice_attribute: JSON.parse(item?.attribute)[0],
        woStepId: item?.work_order_workflow_step_id,
      };
    } catch {
      return null;
    }
  }).filter(Boolean);

    const matchedViewFormStep = workflowSteps.find(
      s =>
        String(s.woStepId) ===
        String(viewFormStep?.workorder_step_id),
    );

  let master_form = matchedViewFormStep?.choice_attribute['master_form']

  if (typeof master_form === 'string') {
    master_form = JSON.parse(master_form)
  }
    // if (!matchedViewFormStep?.master_form?.length) return;

    const mappings = await getOne(
      'SELECT * FROM master_form WHERE master_form_id = ?',
      [master_form[0]?.master_form_id],
    );

    if (!mappings && viewFormStep?.attachment_list?.length <= 0) return;

    const signatureStep = workflowSteps.find(
      s => String(s.woStepId) === String(workorder_step_id),
    );

  // The step's form PDF, the same file View Form fills and opens.
  let newFileName = resolvePdfFileName(viewFormStep);
  let newFilePath = `${getPdfFolderPath()}/${newFileName}`;
  await syncFormPdfFromStepAttachment(viewFormStep, newFileName, newFilePath);

  if (!(await RNFS.exists(newFilePath))) {
    // No form PDF for the step yet (its first signature): start from the same
    // blank View Form does - the step's own form file, else the form's copy.
    // This used to read `original_${mappings.name}`, but master_form.name
    // already carries the "original_" prefix, so the first signature was
    // never drawn.
    const prepared = await preparePdfFile(mappings, null, viewFormStep, newFileName, sono);
    if (prepared?.reason === NO_MASTER_FORM_REASON) return;
    ({ newFileName, newFilePath } = prepared);
  }

  const existingPdfDoc = await PDFDocument.load(
    await RNFS.readFile(newFilePath, 'base64'),
  );
  const form = existingPdfDoc.getForm();

  // The fields tied to the signature step (by its master_form_field) that show
  // a signature; only a Signature step draws one.
  const signatureStepRow = workOrderWorkflowStep.find(
    step => String(step?.work_order_workflow_step_id) === String(workorder_step_id),
  );
  const signatureFields =
    signatureStep?.choice_attribute?.step_type === 'Signature'
      ? findStepRowFields(existingPdfDoc, form, signatureStepRow).filter(isSignatureSlot)
      : [];
  const woStep = workOrderWorkflowStep.find(
    step => step?.workflow_step_id === signatureStep?.choice_attribute?.workflow_step_id,
  );

  if (signatureFields.length > 0 && woStep) {
    try {
      // Use signature base64 directly if provided, otherwise look for attachment
      let signatureData = signatureBase64;
      if (!signatureData) {
        const signatureAttachment = currentAttachments?.find(
          attachment =>
            attachment?.reference_id === woStep?.work_order_workflow_step_id &&
            attachment?.reference_type === notesTagsTypes.work_order_step &&
            (attachment?.filename?.toLowerCase().includes('signature') ||
              attachment?.attachment_name?.toLowerCase().includes('signature'))
        );
        const signatureImagePath = signatureAttachment?.file_path || signatureAttachment?.original_file_path;
        if (signatureImagePath && await RNFS.exists(signatureImagePath)) {
          signatureData = await RNFS.readFile(signatureImagePath, 'base64');
        }
      }

      const signatureImageBuffer = signatureData ? Buffer.from(signatureData, 'base64') : null;
      if (signatureImageBuffer?.length > 0) {
        const pngImage = await existingPdfDoc.embedPng(signatureImageBuffer);

        for (const descriptor of signatureFields) {
          const { rect, page } = getWidgetPlacement(existingPdfDoc, descriptor);
          if (!rect || !page) continue;

          // Fit signature within the PDF field while preserving aspect ratio
          const imgW = pngImage.width;
          const imgH = pngImage.height;
          const scale = Math.min(rect.width / imgW, rect.height / imgH);
          const drawWidth = imgW * scale;
          const drawHeight = imgH * scale;

          // Center within the field
          const xOffset = (rect.width - drawWidth) / 2;
          const yOffset = (rect.height - drawHeight) / 2;

          if (drawWidth > 0 && drawHeight > 0 && rect.x >= 0 && rect.y >= 0) {
            // White background to clear the "SIGN HERE" label
            page.drawRectangle({
              x: rect.x,
              y: rect.y,
              width: rect.width,
              height: rect.height,
              color: rgb(1, 1, 1),
            });
            page.drawImage(pngImage, {
              x: rect.x + xOffset,
              y: rect.y + yOffset,
              width: drawWidth,
              height: drawHeight,
            });
          }
        }
      }
    } catch (signatureError) {
      console.error('Error drawing signature on form:', signatureError);
    }
  }

  // Save the PDF with embedded signatures
  try {
    const pdfBytes = await existingPdfDoc.save();
    const updatedPdfBase64 = Buffer.from(pdfBytes).toString('base64');

    // Write the updated PDF back to the file
    const finalPath = `${newFilePath}`;
    await RNFS.writeFile(finalPath, updatedPdfBase64, 'base64');

    // Return the updated PDF information for API upload
    return {
      success: true,
      filePath: finalPath,
      fileName: `${newFileName}`,
      base64Data: updatedPdfBase64,
    };

  } catch (saveError) {
    console.error('Error saving PDF with signatures:', saveError);
    return {
      success: false,
      error: saveError.message
    };
  }
}

export const formatIfDate = (value) => {
  if (!value) return value;

  if (value instanceof Date && !isNaN(value.getTime())) {
    return formatToMMDDYY(value);
  }

  if (typeof value === "string") {
    value = value.trim();

    // Only treat as ISO if it matches YYYY-MM-DDT... pattern
    if (/^\d{1,4}-\d{1,4}-\d{1,4}T/.test(value)) {
      value = value.split('T')[0]; // take date part only
      value = value.replace(/-/g, "/");
    }

    // YYYY-MM-DD
    const isoDashMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
    if (isoDashMatch) return parseManualDate(isoDashMatch[2], isoDashMatch[3], isoDashMatch[1]);

    // MM-DD-YY or DD-MM-YY / DD-MM-YYYY
    const dashMatch = /^(\d{1,2})-(\d{1,2})-(\d{2}|\d{4})$/.exec(value);
    if (dashMatch) return parseManualDate(dashMatch[1], dashMatch[2], dashMatch[3]);

    // MM/DD/YY or DD/MM/YY
    const slashMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(value);
    if (slashMatch) return parseManualDate(slashMatch[1], slashMatch[2], slashMatch[3]);

    // YYYY/MM/DD or YY/MM/DD
    const ymdMatch = /^(\d{2}|\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(value);
    if (ymdMatch) return parseManualDate(ymdMatch[2], ymdMatch[3], ymdMatch[1]);
  }

  return value;
};

// Parse manually and build Date safely
const parseManualDate = (p1, p2, yearStr) => {
  const n1 = parseInt(p1, 10);
  const n2 = parseInt(p2, 10);
  const year = parseInt(yearStr.length === 2 ? (parseInt(yearStr) < 50 ? '20'+yearStr : '19'+yearStr) : yearStr, 10);

  // Heuristic: if part >12 → it must be day
  let month, day;
  if (n1 > 12 && n2 <= 12) { day = n1; month = n2; }
  else if (n2 > 12 && n1 <= 12) { month = n1; day = n2; }
  else { month = n1; day = n2; } // ambiguous → assume MM-DD

  const date = new Date(year, month - 1, day);
  if (!isNaN(date.getTime())) return formatToMMDDYY(date);

  return `${pad2(month)}/${pad2(day)}/${String(year).slice(-2)}`;
};

// Format Date to MM-DD-YY
const formatToMMDDYY = (date) => {
  const month = String(date.getMonth()+1).padStart(2,'0');
  const day = String(date.getDate()).padStart(2,'0');
  const year = String(date.getFullYear());
  return `${month}/${day}/${year}`;
};

const pad2 = (n) => String(n).padStart(2,'0');

const HandleUpdateFields = async (
    textObj,
    woStep,
    field_stepType,
    noteSummary,
    wowfstepId,
) => {
    const constructorName = textObj?.constructor?.name;

    const isValidField =
        constructorName === 'PDFTextField' || constructorName === 't';

    if (!isValidField) {
        console.warn('Invalid field type. Skipping update.');
        return;
    }
    // 👇 Use woStep.content_note or fallback to empty string
    const updatedText = woStep?.content_note ?? '';
    textObj.setFontSize(10);
    if (field_stepType !== 'Note') {
        textObj.setText(updatedText);
    } else {
        const notes_item = noteSummary?.find(
            it => it?.reference_id == wowfstepId,
        );
        if (notes_item) {
            textObj.setText(notes_item?.note);
        } else {
            textObj.setText('');
        }
    }

    // textObj.enableEditing();
};

const HandleUpdateCheckBox = (checkBoxObj, value, fieldName) => {
    if (!checkBoxObj) return;

    const isValidCheckBox =
        checkBoxObj.constructor?.name === 'PDFCheckBox' ||
        checkBoxObj.constructor?.name === 't';

    if (!isValidCheckBox) return;

    if (value === true) {
        checkBoxObj.check(); // Check the checkbox
    } else {
        checkBoxObj.uncheck(); // Uncheck if not checked
    }

    // Ensure the checkbox remains editable
    // checkBoxObj.enableEditing();
};

const Handledropdown = (dropdown, value) => {
    if (!dropdown) return;

    const isValiddropdown =
        dropdown.constructor?.name === 'PDFDropdown' ||
        dropdown.constructor?.name === 't';

    if (!isValiddropdown) return;

    // const matchedItem = field_values?.find(
    //   item => item?.uuid === checkBoxName,
    // );

    dropdown.select(value);
};

export const collectCompleteFormSteps = (steps = []) => {
  let result = [];

  steps.forEach(step => {
    if (step?.step_type === ContentTypes.COMPLETEFORM) {
      result.push(step);
    }

    if (step?.children?.length > 0) {
      result = result.concat(collectCompleteFormSteps(step.children));
    }
  });

  return result;
};

export const handlePdfAttachmentUpload = async ({ matchedWorkflowStep, fileName, filedPath, formSteps, sono, setWorkorderAttachments, completeStepLevel }) => {
  try {
    // Delete existing PDF for this step before uploading new one to prevent DB duplication
    const existingPdfAtt = matchedWorkflowStep?.attachment_list?.find(a => a?.file_type?.includes('application/pdf'));
    const pdf_exists = !!existingPdfAtt;
    const existingPdfId = existingPdfAtt?.attachment_id ?? existingPdfAtt?.id;
    const serverPdfId = /^\d+(\.0+)?$/.test(String(existingPdfId ?? '')) ? String(MathTruncStringHandler(existingPdfId)) : null;
    const uuid = await generateUuiduuidv4();
    const meta = {
      work_order_id: sono,
      reference_id: MathTruncStringHandler(matchedWorkflowStep?.workorder_step_id),
      reference_type: notesTagsTypes.work_order_step,
      uuid_uuid: uuid,
      file_name: fileName,
      pdf_exists: pdf_exists,
      ...(serverPdfId ? { attachment_id: serverPdfId, existing_attachment_id: serverPdfId } : {}),
    };

    const result = await uploadMediaToBlob(`file://${filedPath}`, meta, null);

    if (!result) return;

    const { attachmentRecord, sasUrl } = result;
    const mergedAttachment = Object.assign({}, attachmentRecord, {
      id: attachmentRecord?.attachment_id,
      file_path: `file://${filedPath}`,
      original_file_path: sasUrl,
      thumbnail: sasUrl || `file://${filedPath}`,
      'thumbnail-name': fileName,
      filename: fileName,
      file_type: 'application/pdf',
    });
    setWorkorderAttachments(prev => {
      const index = prev?.findIndex(
        attachment =>
          (attachment?.filename || attachment?.attachment_name) === mergedAttachment.filename
      );
      if (index !== -1) {
        const updated = [...prev];
        updated[index] = mergedAttachment;
        return updated;
      } else {
        return [...prev, mergedAttachment];
      }
    });
    const mergedBase = (mergedAttachment.filename || '').replace(/\.pdf$/i, '');
    const withoutOldPdf = list =>
      (list || []).filter(a => (a?.filename || a?.attachment_name || '').replace(/\.pdf$/i, '') !== mergedBase);

    if (formSteps?.length > 0) {
      // for (const woItem of formSteps) {
      const woItem = formSteps[0];
      if (woItem.step_complete === 0) {
        await updateStepComplete(woItem?.workorder_step_id, false);
        await completeStepLevel({ ...woItem, step_complete: 1, attachment_list: [...withoutOldPdf(woItem.attachment_list), mergedAttachment] });
      }
      // }
    } else {
      if (matchedWorkflowStep.step_complete === 0) {
        await updateStepComplete(matchedWorkflowStep?.workorder_step_id, false);
        await completeStepLevel({ ...matchedWorkflowStep, step_complete: 1, attachment_list: [...withoutOldPdf(matchedWorkflowStep.attachment_list), mergedAttachment] });
      }
    }
  } catch (err) {
    console.error('Error uploading PDF attachment:', err);
  }
};

export const removeSignatureFromThegeneratedPdf = async (
  sono,
  sinatureStep,
  completeStepLevel,
  setWorkorderAttachments
) => {
  const {
    work_order_workflow_id,
    workorder_step_id,
  } = sinatureStep;
  const workOrderWorkflowStep = await getAll(
    'SELECT * FROM work_order_workflow_step WHERE work_order_id = ? AND work_order_workflow_id = ? AND work_order_workflow_step_id = ?',
    [
      MathTruncStringHandler(sono) || 0,
      MathTruncStringHandler(work_order_workflow_id) || 0,
      MathTruncStringHandler(workorder_step_id) || 0,
    ],
  );
  if (!workOrderWorkflowStep?.length) return;
  const stepAttribute = JSON.parse(workOrderWorkflowStep[0]?.attribute)
  const WFStepData = await getWoFlowStepAndType(sono, work_order_workflow_id);
  const formSteps = collectCompleteFormSteps(WFStepData);
  const matchedWorkflowSteps = formSteps.map((item) => {
    return useWorkflowDataStore.getState().stepsById[item?.workorder_step_id || item?.work_order_workflow_step_id];
  })

 if(matchedWorkflowSteps?.length <= 0 || matchedWorkflowSteps[0]?.attachment_list?.length <= 0) return;

  let newFileName;
  const viewFormStep = matchedWorkflowSteps[0]
  const generatedAttachment = viewFormStep?.attachment_list?.[0];

  newFileName = generatedAttachment?.attachment_name || generatedAttachment?.filename;

  const folderName = 'ninepack';

  const externalDir = Platform.OS === 'android' ? RNFS.ExternalDirectoryPath : RNFS.DocumentDirectoryPath;

  const folderPath = `${externalDir}/${folderName}`;

  if (!newFileName?.toLowerCase().endsWith('.pdf')) {
    newFileName = `${newFileName}.pdf`;
  }
  newFileName = toLocalFileName(newFileName);
  const newFilePath = `${folderPath}/${newFileName}`;
  await syncFormPdfFromStepAttachment(viewFormStep, newFileName, newFilePath);

  const fileExists = await RNFS.exists(newFilePath);

  if (!fileExists) return;

  const existingPdfDoc = await PDFDocument.load(
    await RNFS.readFile(newFilePath, 'base64'),
  );
  const form = existingPdfDoc.getForm();

  // Every field getSignFormMappings draws this step's signature on, plus any
  // ".Signature" field tied to it whatever the step type.
  const isSignatureStep = stepAttribute?.[0]?.step_type === 'Signature';
  const signatureFields = findStepRowFields(existingPdfDoc, form, workOrderWorkflowStep[0]).filter(
    descriptor => descriptor.choice === 'Signature' || (isSignatureStep && isSignatureSlot(descriptor)),
  );

  for (const descriptor of signatureFields) {
    try {
      const { rect, page } = getWidgetPlacement(existingPdfDoc, descriptor);
      if (!rect || !page) continue;

      // Draw white rectangle to clear the signature
      page.drawRectangle({
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        color: rgb(1, 1, 1),
      });

      // Draw "SIGN HERE" label back
      // page.drawText('SIGN HERE', {
      //   x: rect.x + rect.width / 2 - 25,
      //   y: rect.y + rect.height / 2 - 5,
      //   size: 8,
      //   color: rgb(0.6, 0.6, 0.6),
      // });
    } catch (err) {
      console.error('Error removing signature:', err);
    }
  }

    const pdfBytes = await existingPdfDoc.save();
    const updatedPdfBase64 = Buffer.from(pdfBytes).toString('base64');

 // Write the updated PDF back to the file
    const finalPath = `${newFilePath}`; 
    await RNFS.writeFile(finalPath, updatedPdfBase64, 'base64');
    await handlePdfAttachmentUpload({
      matchedWorkflowStep: viewFormStep,
      fileName: newFileName,
      filedPath: newFilePath,
      formSteps: [],
      sono,
      setWorkorderAttachments,
      completeStepLevel
    });
}



export const getPdfMappingByMasterForm = async (sono, woWorkflowId, stepId) => {
  try {
    const response = await ReactNativeBlobUtil.fetch(
      APIMETHODS.GET,
      Environment.ninePackUrl + `/pdf/GetMapping/${sono}/${woWorkflowId}/${stepId}`,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${getToken()}`,
      },
    );
    return await response.json();
  } catch (error) {
    return null;
  }
};
