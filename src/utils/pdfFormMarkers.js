import { PDFName, StandardFonts } from 'pdf-lib';

// Structures the web Form Builder (VTWeb FormBuilder/utils/pdfExport.js) adds
// to a master form PDF, besides the real "<field>" / "<field>.<StepType>" fields:
//
// - Marker fields: empty, borderless text fields on the same rectangle as the
//   real field, carrying meaning only through their name.
//     "<name>__text"     the real field is text. Not a reliable "lock" signal: the
//                        builder adds it to every imported text/date field,
//                        step-tied Note fields included, so the app ignores it.
//     "<name>__image"    the real field is an image / attachment slot, not text
//     "<name>__barcode"  the real field is a barcode slot, not text
//     "<name>__step_<id>" the real field belongs to workflow_step_id <id>
// - Table fields: "<base>.table" or "<base>.table.<source>" (source is
//   equipment, line_items, activities, attachment or step), an empty text field
//   over the whole table grid that the API fills when it generates the PDF.
//
// None of these hold anything the app should fill or read back, and left in
// the editable copy they sit on top of the real fields and steal their taps.
const MARKER_SUFFIX_REGEX = /__(image|text|barcode|step_\d+)$/i;
const TABLE_FIELD_REGEX = /\.table(\.(equipment|line_items|activities|attachment|step))?$/i;
const STEP_MARKER_REGEX = /^(.+)__step_(\d+)$/i;

export const isFormMarkerField = name => {
  const trimmed = String(name ?? '').trim();
  return MARKER_SUFFIX_REGEX.test(trimmed) || TABLE_FIELD_REGEX.test(trimmed);
};

/**
 * Reads the marker fields of a pdf-lib form. Call before removeFormMarkerFields.
 *
 * @returns {{
 *   stepTieIds: Map<string, number>,  real field name -> workflow_step_id
 *   nonTextFields: Set<string>,       real image/attachment/barcode fields
 * }}
 */
export const readFormMarkers = form => {
  const stepTieIds = new Map();
  const nonTextFields = new Set();
  for (const field of form.getFields()) {
    const name = field.getName()?.trim() ?? '';
    const stepTie = name.match(STEP_MARKER_REGEX);
    if (stepTie) {
      stepTieIds.set(stepTie[1], Number(stepTie[2]));
    } else if (/__image$/i.test(name)) {
      nonTextFields.add(name.slice(0, -'__image'.length));
    } else if (/__barcode$/i.test(name)) {
      nonTextFields.add(name.slice(0, -'__barcode'.length));
    }
  }
  return { stepTieIds, nonTextFields };
};

/**
 * Finds the workflow step a "<base>.<StepType>" field belongs to: the step its
 * "__step_<id>" marker names (keyed by the full field name, or by its base),
 * else the step whose master_form_field equals the base name.
 */
export const findStepForField = (steps, markers, fieldName, base) => {
  const tiedStepId =
    markers?.stepTieIds.get(fieldName.trim()) ?? markers?.stepTieIds.get(base.trim());
  if (tiedStepId != null) {
    const tied = steps?.find(s => Number(s?.workflow_step_id) === tiedStepId);
    if (tied) return tied;
  }
  return steps?.find(
    s => s?.master_form_field?.trim().toLowerCase() === base.trim().toLowerCase(),
  );
};

// Gives every field widget that has no appearance (/AP) one. Forms the server
// generates for AI workflows come without appearances on their text fields
// (markers and answer fields alike), and pdf-lib needs one both to remove a
// field ("Unexpected N type: undefined") and to save the document. Call right
// after getForm(), before filling, removing markers or saving.
export const ensureFieldAppearances = async (pdfDoc, form) => {
  const missing = form
    .getFields()
    .filter(field => field.acroField.getWidgets().some(widget => !widget.dict.get(PDFName.of('AP'))));
  if (missing.length === 0) return;
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  for (const field of missing) {
    try {
      field.defaultUpdateAppearances(font);
    } catch (error) {
      console.error('Failed to add an appearance to form field:', field.getName(), error);
    }
  }
};

// Removes the marker and table fields from a pdf-lib form so they don't cover
// (and steal taps from) the real checkboxes and text fields in the PDF viewer.
export const removeFormMarkerFields = form => {
  for (const field of form.getFields()) {
    if (!isFormMarkerField(field.getName())) continue;
    try {
      form.removeField(field);
    } catch (error) {
      console.error('Failed to remove form marker field:', field.getName(), error);
    }
  }
};
