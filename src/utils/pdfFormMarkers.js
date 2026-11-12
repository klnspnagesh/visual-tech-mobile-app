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

const FIELD_TYPES = {
  PDFTextField: 'text',
  PDFCheckBox: 'checkbox',
  PDFDropdown: 'dropdown',
  PDFOptionList: 'list',
  PDFRadioGroup: 'radio',
  PDFSignature: 'signature',
  PDFButton: 'button',
};

// Page, rectangle and font size of a field's first widget. A malformed widget
// leaves them null instead of failing the whole form.
const readWidgetLayout = (pdfDoc, pages, field) => {
  const layout = { page: null, x: null, y: null, width: null, height: null, fontSize: null };
  try {
    const widget = field.acroField.getWidgets()[0];
    if (!widget) return layout;
    const pageRef = widget.P();
    let page = pageRef ? pages.find(p => p.ref === pageRef) : undefined;
    if (!page) {
      // Widget without /P: the page whose /Annots lists it
      const widgetRef = pdfDoc.context.getObjectRef(widget.dict);
      page = widgetRef ? pdfDoc.findPageForAnnotationRef(widgetRef) : undefined;
    }
    const rect = widget.getRectangle();
    const da = widget.getDefaultAppearance() ?? field.acroField.getDefaultAppearance() ?? '';
    return {
      page: page ? pages.indexOf(page) : null,
      x: Math.round(rect.x),
      y: Math.round(rect.y),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      fontSize: Number(da.match(/([\d.]+)\s+Tf/)?.[1]) || null,
    };
  } catch {
    return layout;
  }
};

const readFieldLabel = field => {
  try {
    return field.acroField.dict.lookup(PDFName.of('TU'))?.decodeText?.() ?? '';
  } catch {
    return '';
  }
};

/**
 * Lists a pdf-lib form's real fields (markers and table fields left out) as
 * plain objects, one per field. Call after readFormMarkers and before
 * removeFormMarkerFields: image/barcode types come from the marker fields.
 *
 * Every field is bound the same way, with or without a choice suffix (same
 * order as the API's generatePdfByStep): a data mapping, resolveMaster(pdfName),
 * wins (bindingType "master"); otherwise the workflow step findStepForField
 * finds by "__step_<id>" marker or master_form_field (bindingType "step"),
 * linked workflows' steps included when workflowSteps holds them; otherwise
 * "none". findStep(pdfName, name), when given, replaces findStepForField; a
 * step it returns may carry work_order_workflow_step_id / work_order_workflow_id
 * to name the exact work order step row.
 *
 * name is the field name without its "<base>.<Choice>" suffix and choice the
 * suffix ("CheckBox", "Yes", "Note", ...), null when there is none. pdfName is
 * the full field name in the PDF; `field` (not enumerable, so JSON.stringify
 * skips it) is the pdf-lib field itself.
 */
export const extractFormFields = (pdfDoc, form, { markers, workflowSteps, resolveMaster, findStep } = {}) => {
  const pages = pdfDoc.getPages();
  const fields = form.getFields();
  const names = new Set(fields.map(field => field.getName()));
  const result = [];

  const matchStep = (pdfName, name) => {
    try {
      return (findStep ? findStep(pdfName, name) : findStepForField(workflowSteps, markers, pdfName, name)) ?? null;
    } catch (error) {
      console.error('Failed to match form field to a workflow step:', pdfName, error);
      return null;
    }
  };

  for (const field of fields) {
    const pdfName = field.getName();
    if (!pdfName || isFormMarkerField(pdfName)) continue;
    const dot = pdfName.lastIndexOf('.');
    const name = dot === -1 ? pdfName : pdfName.substring(0, dot);
    const choice = dot === -1 ? null : pdfName.substring(dot + 1);
    const { page, x, y, width, height, fontSize } = readWidgetLayout(pdfDoc, pages, field);

    let mapping = null;
    try {
      mapping = resolveMaster?.(pdfName) ?? null;
    } catch (error) {
      console.error('Failed to resolve form field mapping:', pdfName, error);
    }
    const step = mapping ? null : matchStep(pdfName, name);

    const common = {
      id: field.ref.toString(),
      pdfName,
      name,
      type: names.has(`${pdfName}__barcode`) ? 'barcode'
        : names.has(`${pdfName}__image`) ? 'image'
        : FIELD_TYPES[field.constructor.name] ?? 'unknown',
      page,
      x,
      y,
      width,
      height,
      bindingType: mapping ? 'master' : step ? 'step' : 'none',
      fontSize,
      label: readFieldLabel(field),
    };

    const descriptor = step
      ? {
          ...common,
          workflowStepId: step.workflow_step_id ?? null,
          stepName: step.step_name ?? null,
          stepWorkflowId: step.workflow_id ?? null,
          stepType: step.step_type ?? null,
          workOrderWorkflowStepId: step.work_order_workflow_step_id ?? null,
          workOrderWorkflowId: step.work_order_workflow_id ?? null,
          choice,
        }
      : { ...common, ...mapping, choice };
    Object.defineProperty(descriptor, 'field', { value: field, enumerable: false });
    result.push(descriptor);
  }
  return result;
};

// Whether a checkbox shows as checked. The PDF viewer (ComPDFKit) records a tap
// on the checkbox's widget only - its /AS and its own /V - and leaves the field's
// /V as the fill set it, which is all pdf-lib's isChecked() reads. The widget's
// appearance state is what the technician saw, so it wins when there is one.
export const isCheckBoxChecked = checkBox => {
  const states = checkBox.acroField
    .getWidgets()
    .map(widget => widget.getAppearanceState())
    .filter(Boolean);
  if (states.length === 0) return checkBox.isChecked();
  return states.some(state => state !== PDFName.of('Off'));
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
