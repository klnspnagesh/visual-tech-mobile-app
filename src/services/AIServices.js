import { ninePackApi, middlewareApi } from './ApiClient';
import Environment from '../config/Environment';
import { replaceBackendAliases } from '../sqlDatabase/LocalDbComponents/DbAiAlias';

// Canonical field name used by the backend `alias` table <-> mobile parser key.
const FIELD_BACKEND_TO_MOBILE = {
  'Serial Number': 'serialNumber',
  'Model Number': 'model',
  Manufacturer: 'manufacturerName',
  Volts: 'volts',
  Capacity: 'capacity',
  'Install Date': 'manufactureDate',
};
const FIELD_MOBILE_TO_BACKEND = {
  serialNumber: 'Serial Number',
  model: 'Model Number',
  manufacturerName: 'Manufacturer',
  volts: 'Volts',
  capacity: 'Capacity',
  manufactureDate: 'Install Date',
};

export const paraphraseFields = async fields => {
  try {
    const response = await ninePackApi.post('/AI/paraphrase/fields', { fields });

    if (response?.data?.success) {
      return response.data.data;
    }
    return null;
  } catch (err) {
    console.error('paraphraseFields API error:', err);
    return null;
  }
};


export const uploadDataplate = async (base64Image, additionalFields = []) => {
  try {
    const response = await middlewareApi.post('/Equipment/upload/dataplate', {
      image: base64Image
    });

    if (response?.data?.success) {
      return { success: true, data: response?.data?.data };
    }
    return {
      success: false,
      error: 'Failed to process dataplate image'
    };
  } catch (err) {
    console.error(
      '[AI] uploadDataplate API error: status=', err?.response?.status,
      'body=', JSON.stringify(err?.response?.data),
      'message=', err?.message,
    );
    const errorMessage = err?.response?.data?.message
      || err?.message
      || 'An unexpected error occurred while processing the dataplate';
    return { success: false, error: errorMessage };
  }
};

export const uploadDataplateOcr = async (ocrText) => {
  try {
    const response = await middlewareApi.post('/Equipment/upload/dataplate/ocr', {
      text: ocrText,
    });

    if (response?.data?.success) {
      return { success: true, data: response?.data?.data };
    }
    return { success: false, error: 'Failed to process dataplate OCR text' };
  } catch (err) {
    console.error('uploadDataplateOcr API error:', err);
    const errorMessage = err?.response?.data?.message
      || err?.message
      || 'An unexpected error occurred while processing the dataplate';
    return { success: false, error: errorMessage };
  }
};

// ── Dataplate field-alias sync (global pack_ai."alias" via middleware) ───────

// Pull the global alias dictionary and merge it into the local ai_alias table
// so the on-device parser recognizes label synonyms learned across all devices.
export const syncDataplateAliases = async () => {
  try {
    const response = await middlewareApi.get('/Equipment/dataplate/aliases', { timeout: 8000 });
    if (!Array.isArray(response?.data)) return 0;
    const rows = response.data;
    const entries = [];
    for (const row of rows) {
      const fieldKey = FIELD_BACKEND_TO_MOBILE[row?.alias];
      if (!fieldKey) continue;
      let synonyms = [];
      try {
        synonyms = typeof row.alias_json === 'string' ? JSON.parse(row.alias_json) : (row.alias_json || []);
      } catch {
        synonyms = [];
      }
      for (const s of synonyms) {
        if (s) entries.push({ field_key: fieldKey, alias: s });
      }
    }
    if (rows.length > 0 && entries.length === 0) return 0;
    replaceBackendAliases(entries);
    return entries.length;
  } catch (err) {
    console.error('syncDataplateAliases error:', err);
    return 0;
  }
};

// Push device-derived aliases up to the shared table (created_by = device_id).
// derivedEntries: [{ fieldKey, alias }] from deriveFieldAliases().
export const pushDataplateAliases = async (derivedEntries, deviceId, database) => {
  try {
    if (!Array.isArray(derivedEntries) || derivedEntries.length === 0) return;
    const byField = {};
    for (const e of derivedEntries) {
      const backendField = FIELD_MOBILE_TO_BACKEND[e?.fieldKey];
      if (!backendField || !e?.alias) continue;
      (byField[backendField] = byField[backendField] || new Set()).add(e.alias);
    }
    const aliases = Object.keys(byField).map(field => ({ field, synonyms: [...byField[field]] }));
    if (aliases.length === 0) return;
    const env = database || Environment.mode || '';
    await middlewareApi.post(
      '/Equipment/dataplate/aliases',
      { device_id: String(deviceId ?? ''), database: env, aliases },
      { timeout: 8000 },
    );
  } catch (err) {
    console.error('[Alias] pushDataplateAliases error:', err?.response?.status, err?.message, JSON.stringify(err?.response?.data));
  }
};

export const getEquipmentManuals = async (manufacturer, model) => {
  try {
    const response = await middlewareApi.get(
      `/Manuals/ManualsSearchAI?modelCode=${encodeURIComponent(model)}&manufacturerName=${encodeURIComponent(manufacturer)}`,
    );

    if (response?.data?.success) {
      return response?.data;
    }
    return { success: false, error: response?.data?.message || 'Failed to fetch manuals' };
  } catch (err) {
    console.error('getEquipmentManuals API error:', err);
    return { success: false, error: err?.message || 'Failed to fetch manuals' };
  }
};


// ── AI equipment troubleshooting ─────────────────────────────────────────────
// Runs from a details page, where the work order and the equipment are already
// on screen. The tech types nothing: the problem description and the work-order
// fields that matter for this equipment are read straight off the record and
// sent up, and the AI explains what each of them points at.
//
// Two stages, deliberately separate calls. Stage 1 says what is likely wrong
// and the tech picks one of the answers; stage 2 turns that choice into a
// workflow. Keeping them apart means the tech confirms the diagnosis before any
// steps are attached to the work order, so a bad guess costs one cheap call
// rather than a workflow that has to be deleted again.
//
// Stage 2 returns workflow_step_ids only. The step library lives on the server,
// so the server does the picking - shipping every step this sponsor owns up on
// each request would dwarf the request itself. The ids come back into
// workflow_step rows the device already synced, which is why the steps render
// with the same inputs, checkboxes and dropdowns as any other workflow.

const equipmentContextPayload = equipment => ({
  equipment_id: equipment?.equipment_id ?? null,
  equipment_type: equipment?.equipment_type ?? '',
  name: equipment?.name ?? '',
  manufacturer: equipment?.manufacturer_name ?? equipment?.manufacturerName ?? '',
  model: equipment?.model_number ?? equipment?.model ?? '',
  serial: equipment?.serial_number ?? equipment?.serialNumber ?? '',
  location: equipment?.location ?? '',
  note: equipment?.note ?? '',
});

// Every free-text field on the work order that can carry symptom information.
// Sent whole rather than pre-filtered on the device: which of them is "the
// necessary one" depends on the equipment, and the AI is the thing that knows
// that. Empty fields are dropped so they cannot be mistaken for a real answer.
const workOrderContextPayload = workOrder => {
  const fields = {
    description: workOrder?.description ?? '',
    reason: workOrder?.reason ?? '',
    work_comment: workOrder?.work_comment ?? '',
    bill_comment: workOrder?.bill_comment ?? '',
    call_type_code: workOrder?.call_type_code ?? '',
    work_order_type: workOrder?.work_order_type ?? '',
    status: workOrder?.status ?? '',
  };
  return Object.fromEntries(
    Object.entries(fields).filter(([, value]) => String(value ?? '').trim() !== ''),
  );
};

// Ask the AI what is likely wrong, from the record as it stands.
// `base64Image` is optional - when the tech photographs the fault it goes up
// the same way uploadDataplate sends one.
// Returns { success, data: { summary, field_notes: [{ field, label, value,
// note }], causes: [{ id, title, confidence, rationale, checks }] } }, where
// field_notes is the per-field explanation shown above the causes.
export const diagnoseEquipmentProblem = async ({
  workOrderId,
  workOrder,
  equipment,
  base64Images = [],
  technicianNote,
}) => {
  try {
    const images = (base64Images || []).filter(Boolean);
    const response = await middlewareApi.post(
      '/Equipment/ai/troubleshoot/diagnose',
      {
        work_order_id: workOrderId ?? workOrder?.id ?? null,
        work_order: workOrderContextPayload(workOrder),
        equipment: equipmentContextPayload(equipment),
        // Anything the tech saw that the record does not say. Optional on
        // purpose - the flow has to work with the screen untouched.
        technician_note: technicianNote || '',
        // Omitted rather than sent empty: an absent key is unambiguous on the
        // server, where "" would have to be special-cased as "no image".
        // `images` carries every photo; `image` repeats the first for a server
        // that only reads one.
        ...(images.length ? { images, image: images[0] } : {}),
      },
      // Vision calls are slow; the shared default timeout cuts them off.
      { timeout: 120000 },
    );

    if (response?.data?.success) {
      return { success: true, data: response?.data?.data };
    }
    return {
      success: false,
      error: response?.data?.message || 'Failed to diagnose the equipment problem',
    };
  } catch (err) {
    console.error(
      '[AI] diagnoseEquipmentProblem error: status=', err?.response?.status,
      'body=', JSON.stringify(err?.response?.data),
      'message=', err?.message,
    );
    return {
      success: false,
      error: err?.response?.data?.message
        || err?.message
        || 'An unexpected error occurred while diagnosing the problem',
    };
  }
};

// Turn the cause the tech picked into an ordered list of existing steps.
// Returns { success, data: { workflow_label, workflow_id, steps:
// [{ workflow_step_id, line_number, reason }] } }. The caller resolves those
// ids against the local workflow_step table before showing anything - see
// getStepsByIds - because the server can name a step this device has not
// synced.
export const composeTroubleshootingWorkflow = async ({
  workOrderId,
  workOrder,
  equipment,
  cause,
  troubleshootSessionId,
}) => {
  try {
    const response = await middlewareApi.post(
      '/Equipment/ai/troubleshoot/workflow',
      {
        work_order_id: workOrderId ?? workOrder?.id ?? null,
        work_order: workOrderContextPayload(workOrder),
        equipment: equipmentContextPayload(equipment),
        cause_id: cause?.id ?? null,
        cause_title: cause?.title || '',
        // Ties this workflow back to the diagnosis it came from, so the
        // resolution answer can be scored against the suggestion.
        troubleshoot_session_id: troubleshootSessionId ?? null,
      },
      { timeout: 120000 },
    );

    if (response?.data?.success) {
      return { success: true, data: response?.data?.data };
    }
    return {
      success: false,
      error: response?.data?.message || 'Failed to build a workflow for this problem',
    };
  } catch (err) {
    console.error(
      '[AI] composeTroubleshootingWorkflow error: status=', err?.response?.status,
      'body=', JSON.stringify(err?.response?.data),
      'message=', err?.message,
    );
    return {
      success: false,
      error: err?.response?.data?.message
        || err?.message
        || 'An unexpected error occurred while building the workflow',
    };
  }
};

// Commit the proposed workflow, after the tech has reviewed it and possibly
// dropped or reordered steps - `stepIds` is what they approved, not what the
// AI first suggested.
//
// The server creates the work order workflow and attaches the steps, then
// returns them in the same `workflowData` shape the normal add-workflow call
// returns, so the caller persists the result with the existing
// insertWorkflowData rather than a second, parallel write path.
export const createTroubleshootingWorkflow = async ({
  workOrderId,
  equipment,
  cause,
  workflowLabel,
  stepIds,
  stepReasons = [],
  troubleshootSessionId,
}) => {
  try {
    const response = await middlewareApi.post(
      '/Equipment/ai/troubleshoot/workflow/create',
      {
        work_order_id: workOrderId ?? null,
        equipment_id: equipment?.equipment_id ?? null,
        cause_id: cause?.id ?? null,
        cause_title: cause?.title || '',
        label: workflowLabel || '',
        troubleshoot_session_id: troubleshootSessionId ?? null,
        // Order matters - these are diagnostic steps, and the tech approved
        // this sequence.
        ...(() => {
          // Filter ids and reasons as pairs: dropping an id alone would shift
          // every later reason onto the wrong step.
          const pairs = (stepIds || [])
            .map((id, i) => [Number(id), stepReasons[i] || null])
            .filter(([id]) => Number.isFinite(id));
          return {
            workflow_step_ids: pairs.map(([id]) => id),
            // The AI's reason per step, parallel to workflow_step_ids. Stored
            // with the reusable workflow in pack_ai so a later tech sees why.
            step_reasons: pairs.map(([, reason]) => reason),
          };
        })(),
      },
    );

    if (response?.data?.success) {
      return { success: true, data: response?.data?.data };
    }
    return {
      success: false,
      error: response?.data?.message || 'Failed to add the workflow to this work order',
    };
  } catch (err) {
    console.error(
      '[AI] createTroubleshootingWorkflow error: status=', err?.response?.status,
      'body=', JSON.stringify(err?.response?.data),
      'message=', err?.message,
    );
    return {
      success: false,
      error: err?.response?.data?.message
        || err?.message
        || 'An unexpected error occurred while adding the workflow',
    };
  }
};

// Save an approved checklist as a reusable workflow, so it becomes a choice in
// the workflow picker rather than being generated again for the same fault.
//
// The server always creates it inactive: a workflow that appears in every
// technician's list the moment an AI writes it is not something anyone asked
// for, so somebody enables it first.
export const saveTroubleshootingWorkflowTemplate = async ({
  name,
  note,
  stepIds,
  workflowFolderId,
  troubleshootSessionId,
}) => {
  try {
    const response = await middlewareApi.post('/Equipment/ai/workflow/template', {
      name: name || '',
      note: note || '',
      // Order is the checklist the technician approved, not what the AI first
      // proposed.
      workflow_step_ids: (stepIds || []).map(Number).filter(Number.isFinite),
      workflow_folder_id: workflowFolderId ?? null,
      troubleshoot_session_id: troubleshootSessionId ?? null,
    });

    if (response?.data?.success) {
      return { success: true, data: response?.data?.data };
    }
    return {
      success: false,
      error: response?.data?.message || 'Failed to save this as a workflow',
    };
  } catch (err) {
    console.error(
      '[AI] saveTroubleshootingWorkflowTemplate error: status=', err?.response?.status,
      'body=', JSON.stringify(err?.response?.data),
      'message=', err?.message,
    );
    return {
      success: false,
      error: err?.response?.data?.message
        || err?.message
        || 'An unexpected error occurred while saving the workflow',
    };
  }
};
