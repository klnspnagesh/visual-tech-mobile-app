// Screen preferences: the names, order and visibility of the app's screens and buttons -- the same
// settings the web reads (visual-tech-web src/common/navigation/screen_preferences.js), merged the same
// way from five levels (the most specific that sets a value wins, setting by setting):
//
//   user -> role -> division -> sponsor -> integration (Service Fusion, Vision, GE...)
//
// Each level is a JSON object keyed by a fixed screen/button key:
//   { "parts.searchBy.partNumber": { "label": "Part #" }, "parts.searchBy.mfg": { "visible": false } }
//
// Only KEYS live in code; every name is a setting. A key no level names is not shown.
// This file is pure (no storage, no React) so it can be tested on its own; the session copy lives in
// src/store/screenPreferencesStore.js.

// A level's value as an object: stored as jsonb, but it may arrive as a JSON string; anything else is empty.
export const asObject = (value) => {
  if (!value) return {};
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof value === 'object' && !Array.isArray(value) ? value : {};
};

export const LEVELS = ['integration', 'sponsor', 'division', 'role', 'user'];

// Merges integration -> sponsor -> division -> role -> user, key by key and setting by setting.
export const mergeScreenPreferences = (levels = {}) => {
  const merged = {};
  LEVELS.map((name) => asObject(levels?.[name])).forEach((level) => {
    Object.entries(level).forEach(([key, setting]) => {
      if (!setting || typeof setting !== 'object') return;
      merged[key] = { ...(merged[key] || {}), ...setting };
    });
  });
  return merged;
};

// The name of `key` ('' when no level names it).
export const screenLabel = (key, prefs) => {
  const label = prefs?.[key]?.label;
  return typeof label === 'string' ? label.trim() : '';
};

// Shown only when some level names `key` and none hides it -- no name is written in code.
export const screenVisible = (key, prefs) =>
  prefs?.[key]?.visible !== false && screenLabel(key, prefs) !== '';

// The merged order of `key`, else `fallback` (its place in the caller's own key list).
export const screenOrder = (key, prefs, fallback = 0) => {
  const order = Number(prefs?.[key]?.order);
  return Number.isFinite(order) ? order : fallback;
};
