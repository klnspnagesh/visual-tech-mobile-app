import Environment from '../config/Environment';
import {getToken, useLoginDetailsStore} from '../store/globalStore';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from './LocalStorage';
import {BottomTabValues} from '../utils/constants';
import Strings from '../utils/Strings';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import {upsertDivision} from '../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import {
  processmultiplePdfs,
  upsertMasterForm,
} from '../sqlDatabase/LocalDbComponents/DbMultiplePdfs';
import {
  deleteRecordsByIds,
  pruneWorkOrders,
  clearAllSyncedData,
} from '../sqlDatabase/LocalDbComponents/DbSyncMaintenance';
import { downloadMasterForms } from './LocalDeviceStorage';

/**
 * Pull-based sync.
 *
 * The socket is a doorbell: it says something changed, and carries live rows
 * while the app is open. This module is the correctness path — whatever the
 * socket missed, or could not express, is repaired here on reconnect,
 * foreground and local date rollover.
 */

const LAST_SYNC_TIME = 'sync.last_sync_time';
const LAST_SYNC_DATE = 'sync.last_sync_date';
const LAST_TECHNICIAN = 'sync.last_technician';

/** Server sends 'workflow'; the local table is named work_Flows. */
const TABLE_NAME_MAP = {workflow: 'work_Flows'};

/** Device's IANA zone, or null — the server falls back rather than guessing. */
export const getDeviceTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
};

/** Device's local calendar date, YYYY-MM-DD. Never built from a UTC instant. */
export const getLocalDate = () => {
  const now = new Date();
  try {
    return new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    const p = n => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  }
};

const buildQuery = (params = {}) =>
  Object.entries(params)
    .filter(([, value]) => value !== null && value !== undefined && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value)).replace(/%3A/gi, ':')}`)
    .join('&');

const request = async (path, params) => {
  const query = buildQuery(params);
  const url = `${Environment.ninePackUrl}${path}${query ? `?${query}` : ''}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      accept: 'application/json',
      authorization: `Bearer ${getToken()}`,
    },
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Sync request ${path} failed (${response.status}): ${text?.slice(0, 300)}`);
  }
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`Sync request ${path} returned non-JSON: ${text?.slice(0, 300)}`);
  }
};

// ─── Applying changes ────────────────────────────────────────────────────────

const applyChange = async change => {
  const {tableName, operation, objects} = change ?? {};
  if (!tableName || !Array.isArray(objects) || !objects.length) return;

  if (operation === 'DELETE') {
    const ids = objects.map(o => o?.record_id).filter(Boolean);
    if (ids.length) await deleteRecordsByIds(tableName, ids);
    return;
  }

  // master_form carries a PDF that has to reach disk before the row is
  // usable, so it cannot go through the bulk path.
  if (tableName === 'master_form') {
    for (const obj of objects) {
      const {
        master_form_id: masterFormId,
        name: pdfName,
        workflow_id: wflowId,
        pdf_mapping_fields,
        master_form_url,
        multi_workflow,
        associated_workflow,
      } = obj ?? {};
      if (!masterFormId) continue;
      const pathUrl = await downloadMasterForms(master_form_url, pdfName);
      await upsertMasterForm(
        masterFormId,
        pdfName,
        JSON.stringify(pdf_mapping_fields),
        pathUrl,
        wflowId,
        multi_workflow,
        associated_workflow,
        obj,
      );
    }
    return;
  }

  if (tableName === 'division') {
    const storedDivisionId = Number(
      useLoginDetailsStore.getState()?.[Strings.COMPANYID],
    );
    for (const obj of objects) {
      if (Number(obj?.division_id) === storedDivisionId) {
        await upsertDivision(obj, change.preference_type);
      }
    }
    return;
  }

  await insertOrReplaceBulkObjects([
    {tableName: TABLE_NAME_MAP[tableName] ?? tableName, objects},
  ]);
};

const applyChanges = async (changes = []) => {
  for (const change of changes) {
    try {
      await applyChange(change);
    } catch (err) {
      // Rethrown on purpose: last_sync_time must not advance past changes
      // that failed to apply, or they are never sent again. Re-applying is
      // harmless because every write is an upsert.
      console.error(`Sync: failed applying ${change?.tableName}:`, err?.message);
      throw err;
    }
  }
};

// ─── Orchestration ───────────────────────────────────────────────────────────

let inFlight = null;

/**
 * Single entry point, serialised.
 *
 * A foreground event and a socket reconnect routinely fire together; two
 * concurrent runs would interleave writes and race on last_sync_time.
 */
export const runSync = ({reason = 'manual', force = false} = {}) => {
  if (inFlight) return inFlight;
  inFlight = doSync({reason, force}).finally(() => {
    inFlight = null;
  });
  return inFlight;
};

const doSync = async ({reason, force}) => {
  const deviceId = await getUserFromStorageAsync(BottomTabValues.DeviceId);
  if (!deviceId) return {skipped: 'no-device-id'};

  const timezone = getDeviceTimezone();
  const localDate = getLocalDate();
  const technician = useLoginDetailsStore.getState()?.[Strings.TECH_ID];

  const storedTechnician = await getUserFromStorageAsync(LAST_TECHNICIAN);
  const storedDate = await getUserFromStorageAsync(LAST_SYNC_DATE);
  const since = await getUserFromStorageAsync(LAST_SYNC_TIME);

  // A different technician on this handset must not inherit the previous
  // one's work, and a new date is a new scope. Both mean start clean.
  const technicianChanged = storedTechnician && storedTechnician !== technician;
  const dateChanged = storedDate && storedDate !== localDate;

  if (force || technicianChanged || dateChanged || !since) {
    if (technicianChanged) await clearAllSyncedData();
    return fullSync({deviceId, timezone, localDate, technician, reason});
  }

  const result = await request('/sync/workorders', {
    device_id: deviceId,
    since,
    timezone,
    date: localDate,
  });

  if (result?.sync_expired) {
    return fullSync({
      deviceId,
      timezone,
      localDate,
      technician,
      reason: 'expired',
    });
  }
  if (!result?.success) {
    throw new Error(result?.reason || 'catch-up sync failed');
  }

  await applyChanges(result.changes);
  await reconcile(result);

  // Reference tables move independently of work orders.
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  if (sponsorId) {
    const maintenance = await request('/sync/maintenance', {
      since,
      sponsor_id: sponsorId,
      // Lets the server skip edits this device made itself.
      device_id: deviceId,
    });
    if (maintenance?.success) await applyChanges(maintenance.changes);
  }

  await persist(result, localDate, technician);
  return {...result, reason};
};

const fullSync = async ({deviceId, timezone, localDate, technician, reason}) => {
  const result = await request('/sync/assigned', {
    device_id: deviceId,
    timezone,
    date: localDate,
  });

  if (!result?.success) throw new Error(result?.reason || 'full sync failed');

  await applyChanges(result.changes);
  await reconcile(result);
  await persist(result, localDate, technician);
  return {...result, fullSync: true, reason};
};

/**
 * work_order_ids is the authoritative set for the date. Anything held locally
 * and missing from it was rescheduled away, unassigned or closed — no delete
 * event is ever sent for those, so this is what removes them.
 */
const reconcile = async result => {
  if (!Array.isArray(result?.work_order_ids)) return; // older server response
  await pruneWorkOrders(result.work_order_ids);
};

const persist = async (result, localDate, technician) => {
  // Only reached when every change applied cleanly — see applyChanges.
  if (result?.sync_time) {
    await saveUserInLocalStorageAsync(result.sync_time, LAST_SYNC_TIME);
  }
  // The server's date wins over the device's.
  await saveUserInLocalStorageAsync(result?.date ?? localDate, LAST_SYNC_DATE);
  if (technician) {
    await saveUserInLocalStorageAsync(technician, LAST_TECHNICIAN);
  }

  if (result?.date && result.date !== localDate) {
    console.warn(
      `Sync: device date ${localDate} disagrees with server ${result.date} (${result.time_zone})`,
    );
  }
};
