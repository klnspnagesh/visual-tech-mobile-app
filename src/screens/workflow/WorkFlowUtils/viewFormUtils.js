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
import { downloadFormAttribute } from "../../../services/WorkFlowService";
import { toLocalFileName } from "../../../services/LocalDeviceStorage";
import NetInfo from '@react-native-community/netinfo';
import Environment from "../../../config/Environment";
import { ensureFieldAppearances, findStepForField, isFormMarkerField, readFormMarkers, removeFormMarkerFields } from "../../../utils/pdfFormMarkers";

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


const buildFieldMaps = (localFields, calculationFields, remoteFields) => ({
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

  if (!(await RNFS.exists(newFilePath))) {
    if (!originalPath || !(await RNFS.exists(originalPath))) {
      throw new Error(`The form "${mappings?.name || ''}" is not on this device yet.`);
    }
    await RNFS.copyFile(originalPath, newFilePath);
  }

  return { newFileName, newFilePath };
};

const fillSimpleFields = ({
  form,
  localMap,
  calcMap,
  remoteMap,
  dataSources,
  masterData,
  caliculation_data,
  markers,
}) => {
  for (const field of form.getFields()) {
    const name = field.getName();
    if (!name || name.includes('.') || isFormMarkerField(name)) continue;

    // Unbound checkboxes, radios, etc. from the Form Builder have no dot either;
    // getTextField throws on them, which used to abort every field after it.
    let tf;
    try {
      tf = form.getTextField(name);
    } catch {
      continue;
    }
    if (!tf) continue;

    tf.enableReadOnly();
    // An image/attachment/barcode slot is not a text value.
    if (markers?.nonTextFields.has(name)) continue;
    tf.setFontSize(10);
    const key = name.toLowerCase();

    if (localMap.has(key)) {
      const f = localMap.get(key);
      tf.setText(
        String(formatIfDate(dataSources[f.table_name]?.[f.field_name] ?? '')),
      );
    } else if (calcMap.has(key)) {
      tf.setText(
        String(
          formatIfDate(
            caliculation_data?.[calcMap.get(key).field_name] ?? '',
          ),
        ),
      );
    } else if (remoteMap.has(key)) {
      tf.setText(
        String(
          formatIfDate(
            masterData?.[remoteMap.get(key).pdf_field] ?? '',
          ),
        ),
      );
    }
  }
};

const fillStepFields = async ({
  form,
  workflowSteps,
  woStepMap,
  choiceMap,
  noteSummary,
  markers,
}) => {
  for (const field of form.getFields()) {
    const actual = field.getName();
    if (!actual || !actual.includes('.') || isFormMarkerField(actual)) continue;
    const dot = actual.lastIndexOf('.');
    const base = actual.substring(0, dot);
    const type = actual.substring(dot + 1);

    const matchedStep = findStepForField(workflowSteps, markers, actual, base);
    if (!matchedStep) continue;

    const woStep = woStepMap.get(matchedStep.workflow_step_id);
    if (!woStep) continue;

    if (field.constructor.name === 'PDFTextField') {
      const textField = form.getTextField(actual);
      // The Form Builder registers signature and image/attachment/barcode slots
      // as text fields. They take no typed text: the signature is drawn over
      // the field, so lock them rather than fill them with the step's note.
      if (type === 'Signature' || markers?.nonTextFields.has(actual)) {
        textField.enableReadOnly();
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
    const {
      workflowSteps,
      workflowStepMap,
      woStepMap,
    } = buildWorkflowMaps(workOrderWorkflowStep);
    const map = new Map();
    const choiceMap = buildChoiceMap(workOrderWorkflowStep, map);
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

      try {
        fillSimpleFields({
          form,
          localMap,
          calcMap,
          remoteMap,
          dataSources,
          masterData,
          caliculation_data,
          markers,
        });
      } catch (err) {
      }
      try{
      await fillStepFields({
        form,
        workflowSteps,
        woStepMap,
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

  const folderName = 'ninepack';

  const externalDir = Platform.OS === 'android' ? RNFS.ExternalDirectoryPath : RNFS.DocumentDirectoryPath;

  const folderPath = `${externalDir}/${folderName}`;

  const workflowStepRow = await getOne(
    'SELECT original_path_url FROM work_order_workflow_step WHERE work_order_workflow_step_id = ? AND work_order_id = ?',
    [MathTruncStringHandler(viewFormStep?.workorder_step_id) || 0, MathTruncStringHandler(sono) || 0],
  );
  const { isConnected }  = await NetInfo.fetch();
  let originalFilePath;
  // if(workflowStepRow.original_path_url){
  //   originalFilePath = workflowStepRow.original_path_url
  // } else if (!workflowStepRow.original_path_url && isConnected) {
  //   originalFilePath = await downloadFormAttribute(viewFormStep?.workorder_step_id, sono)
  // } else {
    originalFilePath = `${folderPath}/original_${mappings?.name}`;
  // }

  // const originalFileName = `original_${viewFormStep?.workorder_step_id}_` + mappings?.name;

  // originalFilePath = `${folderPath}/${originalFileName}`;

  let newFileName;
  if(viewFormStep?.attachment_list?.length > 0){
    newFileName = viewFormStep?.attachment_list?.[0]?.attachment_name || viewFormStep?.attachment_list?.[0]?.filename;
  }else{
    const fileBase = sanitizeDisplayName(viewFormStep?.name) || String(viewFormStep?.workorder_step_id);
    const timestamp = getFileTimestamp();
    const fileName = `${fileBase}_${timestamp}.pdf`;
    newFileName = replaceSpacesWithUnderscore(fileName);
  }
  if (!newFileName?.toLowerCase().endsWith('.pdf')) {
    newFileName = `${newFileName}.pdf`;
  }
  newFileName = toLocalFileName(newFileName);
  const newFilePath = `${folderPath}/${newFileName}`;

  // const originalExists = await RNFS.exists(originalFilePath);

  // if (!originalExists) {
  //   return;
  // }
  const newFileExists = await RNFS.exists(newFilePath);

  if (!newFileExists) {
    const originalBase64 = await RNFS.readFile(
      originalFilePath,
      'base64',
    );
    await RNFS.writeFile(newFilePath, originalBase64, 'base64');
  }

  const existingPdfDoc = await PDFDocument.load(
    await RNFS.readFile(newFilePath, 'base64'),
  );
  const form = existingPdfDoc.getForm();
  form
    .getFields()
    .filter(field => field.getName()?.includes('.') && !isFormMarkerField(field.getName()))
    .forEach(async field => {

      let fieldName = field.getName();
      let field_stepType;

      if (fieldName?.includes('.')) {
        const lastDotIndex = fieldName.lastIndexOf('.');
        const fieldBase = fieldName.substring(0, lastDotIndex);
        const fieldStepType = fieldName.substring(lastDotIndex + 1);

        fieldName = fieldBase;
        field_stepType = fieldStepType;
      } else {
        fieldName = fieldName;
      }
      // compare fieldname with master form field of the desired signature step
      const fieldNameMatched = signatureStep?.choice_attribute.master_form_field?.trim().toLowerCase() ===
        fieldName?.trim().toLowerCase();
      const matchedStep = fieldNameMatched ? signatureStep : null;
      if (!matchedStep) {
        return; // skip to next field
      }
      if (matchedStep.choice_attribute.step_type === 'Signature') {
        const stepId = matchedStep ? matchedStep?.choice_attribute.workflow_step_id : null;
        const woStep = workOrderWorkflowStep.find(
          step => step?.workflow_step_id === stepId,
        );

        if (!woStep) {
          return;
        }

        // Get signature coordinates from pdf_mappings and add signature to PDF
        try {
          let rect = null;
          // Fallback to extracting coordinates from PDF field
          const acro = typeof field.getAcroField === 'function' ? field.getAcroField() : field.acroField;
          if (acro && typeof acro.getWidgets === 'function') {
            const widgets = acro.getWidgets();
            if (widgets && widgets.length > 0) {
              rect = widgets[0].getRectangle && widgets[0].getRectangle();

            }
          }

          if (rect) {

            // Use signature base64 directly if provided, otherwise look for attachment
            let signatureData = null;
            let signatureImageBuffer = null;

            if (signatureBase64) {
              // Use the signature base64 directly
              signatureData = signatureBase64;
            } else {
              // Fallback to looking for signature attachment
              const signatureAttachment = currentAttachments?.find(
                attachment =>
                  attachment?.reference_id === woStep?.work_order_workflow_step_id &&
                  attachment?.reference_type === notesTagsTypes.work_order_step &&
                  (attachment?.filename?.toLowerCase().includes('signature') ||
                    attachment?.attachment_name?.toLowerCase().includes('signature'))
              );

              if (signatureAttachment) {
                // Read the signature image from attachment
                const signatureImagePath = signatureAttachment.file_path || signatureAttachment.original_file_path;
                if (signatureImagePath && await RNFS.exists(signatureImagePath)) {
                  const signatureImageBytes = await RNFS.readFile(signatureImagePath, 'base64');
                  signatureData = signatureImageBytes;
                }
              }
            }

            if (signatureData) {
              try {
                // Validate that we have valid image data
                if (!signatureData || signatureData.length === 0) {
                  return;
                }

                // Convert base64 to buffer
                const signatureImageBuffer = Buffer.from(signatureBase64, 'base64');

                // Validate buffer size
                if (signatureImageBuffer.length === 0) {
                  return;
                }

                // Embed the signature image in the PDF
                const pngImage = await existingPdfDoc.embedPng(signatureImageBuffer);

                // Get the first page (assuming single page form)
                const pages = existingPdfDoc.getPages();
                if (pages) {
                  const pageIndex = Number(field.pageNumber) - 1;

                  const page = pages[0];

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
              } catch (signatureError) {}
            }
          }
        } catch (coordErr) {}

      }
    });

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

  const fileExists = await RNFS.exists(newFilePath);

  if (!fileExists) return;

  const existingPdfDoc = await PDFDocument.load(
    await RNFS.readFile(newFilePath, 'base64'),
  );
  const form = existingPdfDoc.getForm();
  
  form
    .getFields()
    .filter(field => field.getName()?.includes('.') && !isFormMarkerField(field.getName()))
    .forEach(async field => {

      let fieldName = field.getName();
      let field_stepType;

      if (fieldName?.includes('.')) {
        const lastDotIndex = fieldName.lastIndexOf('.');
        const fieldBase = fieldName.substring(0, lastDotIndex);
        const fieldStepType = fieldName.substring(lastDotIndex + 1);

        fieldName = fieldBase;
        field_stepType = fieldStepType;
      } else {
        fieldName = fieldName;
      }

      if (field_stepType === 'Signature' && fieldName === stepAttribute?.[0]?.master_form_field) {
        try {
          const acro = typeof field.getAcroField === 'function' ? field.getAcroField() : field.acroField;

          if (acro && typeof acro.getWidgets === 'function') {
            const widgets = acro.getWidgets();

            if (widgets && widgets.length > 0) {
              const rect = widgets[0].getRectangle && widgets[0].getRectangle();

              if (rect) {
                const pages = existingPdfDoc.getPages();
                const page = pages[0];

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
              }
            }
          }
        } catch (err) {
          console.error('Error removing signature:', err);
        }
      }

    })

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
