import {ninePackApi} from './ApiClient';

/**
 * Per-user settings, stored in visual-tech-api's `user_setting` table - the
 * same document the web reads (visual-tech-web services/UserSettingsService.js).
 *
 * The API keeps ONE row per (user_id, sponsor_id), both taken from the JWT, and
 * `setting_data` is a single JSON blob. A save replaces the whole document, so
 * callers must merge into the latest copy before saving (updateUserSettingsSection
 * does that), or they wipe what the web keeps there (table layouts, display
 * scale, docs position).
 *
 *   GET  /technician/user/settings/search       -> { setting_data }
 *   POST /technician/user/settings/add/update   <- { setting_data }
 *
 * `tutorials` is the user's page-tour choices, shared with the web:
 *   { enabled: false }       no tours anywhere (default: on)
 *   { dismissed: [tourId] }  tours they ticked "Don't show this again" on
 */

// The endpoint returns [{}] when the user has no row yet, and the model types
// setting_data as an array, so unwrap defensively rather than assuming.
const normalise = raw => {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || typeof value !== 'object') return {};
  return value;
};

/** The whole settings document, or null if it couldn't be read (offline, error). */
export const fetchUserSettings = async () => {
  try {
    const res = await ninePackApi.get('/technician/user/settings/search');
    if (res?.data?.success === false) return null;
    return normalise(res?.data?.data?.setting_data);
  } catch (error) {
    // "Unknown", not "empty": the caller keeps what it has rather than saving a wipe.
    return null;
  }
};

const saveUserSettings = async settings => {
  try {
    const res = await ninePackApi.post('/technician/user/settings/add/update', {
      setting_data: settings,
    });
    return res?.data?.success !== false;
  } catch (error) {
    return false;
  }
};

/**
 * Merges `values` into one top-level section of the latest document and saves
 * it. Returns false if the document couldn't be read or saved; nothing is
 * written in that case.
 */
export const updateUserSettingsSection = async (section, values) => {
  const current = await fetchUserSettings();
  if (!current) return false;
  return saveUserSettings({
    ...current,
    [section]: {...(current[section] || {}), ...values},
  });
};
