import { useLoginDetailsStore } from '../store/globalStore';
import { QR_LOGO_MODES, cleanQrStyle } from '../utils/logoQr/presets';

// Division QR code design, set on the web in Settings > Division > Division
// Setup > QR Codes. It is stored in the division's division_preferences JSON:
//   qr_logo_mode  "off" | "center" | "artistic" (missing = "off")
//   qr_style      { dot_color, background, eye_color, dot_shape, eye_shape }
// Login returns division_preferences, so the app keeps the design from the
// login response (applyLoginResponse -> login store, key DIVISION_QR_KEY) and
// makes no request of its own. Offline relaunches use the stored copy; no
// login data means the plain code.

export const DIVISION_QR_KEY = 'division_qr';
export const DEFAULT_QR_DESIGN = Object.freeze({ mode: 'off', style: Object.freeze({}) });

/** division_preferences arrives as an object, a JSON string or null. */
export const parseDivisionPreferences = (raw) => {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
  if (typeof raw !== 'string' || !raw.trim()) return {};
  try {
    const value = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
};

export const qrModeOf = (prefs) =>
  QR_LOGO_MODES.includes(prefs?.qr_logo_mode) ? prefs.qr_logo_mode : 'off';

/** { mode, style } from a division_preferences value; junk is dropped. */
export const qrDesignFromPreferences = (raw) => {
  const prefs = parseDivisionPreferences(raw);
  return { mode: qrModeOf(prefs), style: cleanQrStyle(prefs.qr_style) };
};

/** The design carried by a login response (responseData.division_preferences). */
export const qrDesignFromLogin = (loginData) =>
  qrDesignFromPreferences(loginData?.division_preferences);

/** Re-checks a stored design, so an old or hand-edited store can't break drawing. */
export const normalizeQrDesign = (design) => ({
  mode: QR_LOGO_MODES.includes(design?.mode) ? design.mode : 'off',
  style: cleanQrStyle(design?.style),
});

/** The signed-in division's design, from the login store. */
export const getDivisionQrDesign = () =>
  normalizeQrDesign(useLoginDetailsStore.getState()?.[DIVISION_QR_KEY]);
