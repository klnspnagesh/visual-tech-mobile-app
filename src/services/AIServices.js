import axios from 'axios';
import Environment from '../config/Environment';
import { getToken } from '../store/globalStore';
import { upsertBackendAliases } from '../sqlDatabase/LocalDbComponents/DbAiAlias';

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
    const response = await axios.post(
      `${Environment.ninePackUrl}/AI/paraphrase/fields`,
      {fields},
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
      },
    );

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
    const response = await axios.post(
      `${Environment.middleWareUrl}/Equipment/upload/dataplate`,
      {
        image: base64Image
      },
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
      },
    );

    console.log('[AI] uploadDataplate response status=', response?.status, 'body=', JSON.stringify(response?.data));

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
    const response = await axios.post(
      `${Environment.middleWareUrl}/Equipment/upload/dataplate/ocr`,
      { text: ocrText },
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
      },
    );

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
    const response = await axios.get(
      `${Environment.middleWareUrl}/Equipment/dataplate/aliases`,
      { timeout: 8000, headers: { Accept: 'application/json', Authorization: `Bearer ${getToken()}` } },
    );
    const rows = Array.isArray(response?.data) ? response.data : [];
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
    if (entries.length) upsertBackendAliases(entries);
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
    console.log('[Alias] push called with:', JSON.stringify(derivedEntries), '| device:', deviceId);
    if (!Array.isArray(derivedEntries) || derivedEntries.length === 0) { console.log('[Alias] push SKIPPED — no derived entries'); return; }
    const byField = {};
    for (const e of derivedEntries) {
      const backendField = FIELD_MOBILE_TO_BACKEND[e?.fieldKey];
      if (!backendField || !e?.alias) continue;
      (byField[backendField] = byField[backendField] || new Set()).add(e.alias);
    }
    const aliases = Object.keys(byField).map(field => ({ field, synonyms: [...byField[field]] }));
    if (aliases.length === 0) { console.log('[Alias] push SKIPPED — no mappable fields'); return; }
    const env = database || Environment.mode || '';
    console.log('[Alias] POST', `${Environment.middleWareUrl}/Equipment/dataplate/aliases`, JSON.stringify({ device_id: String(deviceId ?? ''), database: env, aliases }));
    const resp = await axios.post(
      `${Environment.middleWareUrl}/Equipment/dataplate/aliases`,
      { device_id: String(deviceId ?? ''), database: env, aliases },
      { timeout: 8000, headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` } },
    );
    console.log('[Alias] POST ok:', resp?.status, JSON.stringify(resp?.data));
  } catch (err) {
    console.error('[Alias] pushDataplateAliases error:', err?.response?.status, err?.message, JSON.stringify(err?.response?.data));
  }
};

export const getEquipmentManuals = async (manufacturer, model) => {
  try {
    const response = await axios.get(
      `${Environment.middleWareUrl}/Manuals/ManualsSearchAI?modelCode=${encodeURIComponent(model)}&manufacturerName=${encodeURIComponent(manufacturer)}`,
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
      },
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
