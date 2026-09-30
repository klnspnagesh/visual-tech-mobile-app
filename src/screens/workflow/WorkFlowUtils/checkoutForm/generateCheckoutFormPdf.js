import RNFS from 'react-native-fs';
import { generatePDF } from 'react-native-html-to-pdf';
import { getPdfFolderPath, getPdfMappingByMasterForm, resolvePdfFileName } from '../viewFormUtils';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { PDFCOMVIEW } from '../../../../utils/constants';
import { buildCheckoutFormHtml } from './checkoutFormHtml';
import { buildStepFormHtml } from './stepFormHtml';
import { loadMappedFormData, MAPPING_LEVEL } from './checkoutFormData';

// Letter in points — matches the 8.5in × 11in sheets in mappedFormShared.js
const PDF_WIDTH_PT = 612;
const PDF_HEIGHT_PT = 792;

/**
 * Builds the mapped form PDF (ismapping 1/2/3) from local data and writes it to
 * the same ninepack folder / file name the template flow uses, so PdfComView and
 * handlePdfAttachmentUpload treat it exactly like a filled template.
 *
 * @returns {Promise<{ success: boolean, data?: { name: string, path: string }, reason?: string }>}
 */
export const generateCheckoutFormPdf = async ({ sono, step, level, formName, signaturePdfFileName = null }) => {
  try {
    const data = await loadMappedFormData({ sono, step, level, formName });
    const html = level === MAPPING_LEVEL.WORKFLOW_STEP_FORM ? buildStepFormHtml(data) : buildCheckoutFormHtml(data);

    const fileName = resolvePdfFileName(step, signaturePdfFileName);
    const result = await generatePDF({
      html,
      fileName: `${fileName.replace(/\.pdf$/i, '')}_${Date.now()}`,
      width: PDF_WIDTH_PT,
      height: PDF_HEIGHT_PT,
      padding: 0,
      bgColor: '#FFFFFF',
      shouldPrintBackgrounds: true,
    });

    // The library can only write to its cache / Documents — move it into place
    const folderPath = getPdfFolderPath();
    const filePath = `${folderPath}/${fileName}`;
    if (!(await RNFS.exists(folderPath))) await RNFS.mkdir(folderPath);
    if (await RNFS.exists(filePath)) await RNFS.unlink(filePath);
    await RNFS.moveFile(result.filePath.replace('file://', ''), filePath);

    return { success: true, data: { name: fileName, path: filePath } };
  } catch (error) {
    console.error('Error generating mapped form PDF:', error);
    return { success: false, reason: error?.message };
  }
};

/**
 * Shared entry point for every "view form" path (ViewFormButtonComponent,
 * ViewFormModal). Asks GetMapping whether this step uses a mapped form and, if
 * so, builds it and opens PdfComView.
 *
 * Only an explicit, successful '1' | '2' | '3' counts — null, '', 'null', '0',
 * any other value, a success:false response ("Master Form ID not found") or a
 * failed call all return null so the caller falls back to the master-form template.
 *
 * @param {object} args
 * @param {object} args.mappingStep  step the user acted on (Complete Form step, or
 *                                   the Signature step after signing) — used for GetMapping
 * @param {object} args.formStep     the Complete Form step — used for the PDF itself
 * @returns {Promise<null | { success: boolean, data?: Array<{ name: string, path: string }>, reason?: string }>}
 *          null → no mapped form; otherwise the same shape as getPdfmapping_fields
 */
export const tryOpenMappedFormPdf = async ({
  sono,
  mappingStep,
  formStep,
  navigation,
  assignmentId,
  signaturePdfFileName = null,
}) => {
  const mappingResponse = await getPdfMappingByMasterForm(
    sono,
    mappingStep?.work_order_workflow_id ?? formStep?.work_order_workflow_id,
    mappingStep?.workorder_step_id ?? formStep?.workorder_step_id,
  );
  const mappingLevel = String(mappingResponse?.data?.data?.ismapping ?? '').trim();
  const hasMapping =
    mappingResponse?.success === true &&
    mappingResponse?.data?.success === true &&
    Object.values(MAPPING_LEVEL).includes(mappingLevel);
  if (!hasMapping) return null;

  const result = await generateCheckoutFormPdf({
    sono,
    step: formStep,
    level: mappingLevel,
    formName: mappingResponse?.data?.data?.name,
    signaturePdfFileName,
  });
  if (!result?.success) return result;

  SubNavigation({
    to: PDFCOMVIEW,
    navigation,
    params: {
      fileName: result.data.name,
      filePath: result.data.path,
      workorder: sono,
      workflow_step_id: formStep?.workflow_step_id,
      workorder_workflow: formStep?.work_order_workflow_id,
      workflow_id: formStep?.workflow_id,
      item: formStep,
      assignmentId,
      // Read-only: the mapped PDF is generated HTML with no form fields, and the
      // attachment upload + step/workflow completion already ran when it was
      // built (handlePdfAttachmentUpload in the caller). 'view' locks the reader
      // and swaps Save for Share, so PdfComView never runs its field extraction.
      action: 'view',
    },
  });
  return { success: true, data: [result.data] };
};
