import { ContentTypes } from './constants';

/**
 * Complete Form steps with no master form linked can never open a form on the
 * phone (getPdfmapping_fields and the API's GetMapping both need a
 * master_form_id), so they are kept out of the local database on download.
 *
 * Covers every workflow, including ones built in Workflow Settings:
 *  - step rows (work_order_workflow_step / estimate_workflow_step) carry the
 *    step template in their `attribute` JSON ([{ step_type, master_form, ... }])
 *  - template rows (workflow_step) carry step_type / master_form directly
 */

// Tables whose rows are steps, and the id column that identifies a row
export const STEP_TABLE_KEYS = {
  work_order_workflow_step: 'work_order_workflow_step_id',
  estimate_workflow_step: 'work_order_workflow_step_id',
  workflow_step: 'workflow_step_id',
};

const parseJson = value => {
  if (typeof value !== 'string') {
    return value;
  }
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
};

// The step template: attribute[0] on a work order / estimate step, the row itself on a template
const stepMeta = row => {
  if (row?.step_type !== undefined || row?.attribute === undefined || row?.attribute === null) {
    return row;
  }
  const attribute = parseJson(row.attribute);
  return Array.isArray(attribute) ? attribute[0] : attribute;
};

const hasLinkedMasterForm = masterFormRaw => {
  const masterForm = parseJson(masterFormRaw);
  if (!masterForm) {
    return false;
  }
  const forms = Array.isArray(masterForm) ? masterForm : [masterForm];
  return forms.some(form => form?.master_form_id);
};

/**
 * True only when the row is known to be a Complete Form step and has no master
 * form. Rows without step details (partial socket updates, rows with no
 * attribute) are never treated as unlinked.
 */
export const isUnlinkedCompleteFormStep = row => {
  const meta = stepMeta(row);
  if (!meta || typeof meta !== 'object') {
    return false;
  }
  const stepType = String(meta.step_type ?? meta.type ?? '').trim();
  if (stepType !== ContentTypes.COMPLETEFORM) {
    return false;
  }
  return !hasLinkedMasterForm(meta.master_form);
};

/**
 * Splits step rows into the ones to keep and the unlinked Complete Form steps
 * to leave out, and logs what was dropped.
 * @param {Array} rows
 * @param {string} source where the rows came from, for the log line
 * @returns {{ kept: Array, dropped: Array }}
 */
export const splitUnlinkedCompleteFormSteps = (rows, source) => {
  if (!Array.isArray(rows) || rows.length === 0) {
    return { kept: rows ?? [], dropped: [] };
  }
  const kept = [];
  const dropped = [];
  for (const row of rows) {
    (isUnlinkedCompleteFormStep(row) ? dropped : kept).push(row);
  }
  if (dropped.length > 0) {
    const ids = dropped.map(
      row => row?.work_order_workflow_step_id ?? row?.workflow_step_id,
    );
    console.warn(
      `[${source}] skipped ${dropped.length} Complete Form step(s) with no form linked: ${ids.join(', ')}`,
    );
  }
  return { kept, dropped };
};
