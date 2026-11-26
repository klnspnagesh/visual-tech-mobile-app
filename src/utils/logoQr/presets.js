// The QR code looks a division can pick in Settings > Division (QR Codes). The
// look is stored in division_preferences.qr_logo_mode, as one of QR_LOGO_MODES,
// and the division's own colors and shapes in division_preferences.qr_style.
//
// The two logo looks follow the design agreed for the product:
//  - "center": round dots and ring-and-dot corner eyes in the logo's own color,
//    with the logo on a clear round badge in the middle (no dots under it).
//    Error correction H covers the cleared badge; the badge stays under about
//    a tenth of the code.
//  - "artistic": the logo built from the code's own dots, filling the code,
//    with ring-and-dot corner eyes. It reads well on screens and large prints,
//    but phones read it less often, so the settings screen warns before it is
//    used for labels.
// Both are scan-checked in the browser before they are shown; a code that
// doesn't read falls back to a plain one. A division's own colors and shapes
// (qr_style) replace these defaults.

export const QR_LOGO_MODES = ['off', 'center', 'artistic'];

export const QR_LOGO_PRESETS = {
  center: {
    errorLevel: 'H',
    logoScale: 0.26,
    minVersion: 5,
    qrStyle: {
      logoMode: 'solid',
      logoClear: true,
      logoClearShape: 'circle',
      logoClearPad: 0.8,
      dotScale: 0.88,
      dotShape: 'round',
      eyeShape: 'circle',
      dotColor: 'logo',
      eyeColor: 'logo',
      eyeInnerColor: 'logo',
      background: '#ffffff',
    },
  },
  artistic: {
    errorLevel: 'H',
    qrStyle: {
      logoMode: 'dots',
      dotColor: '#2b2b2b',
      eyeColor: 'logo',
      eyeInnerColor: 'logo',
      dotShape: 'rounded',
      eyeShape: 'circle',
      contrast: 0.7,
      background: '#ffffff',
    },
  },
};

/** Props for <LogoQrCode/> for a stored mode, or null for "off" / unknown. */
export const presetForMode = (mode) => QR_LOGO_PRESETS[mode] || null;

// A division's own colors and shapes (division_preferences.qr_style), all
// optional; a missing key keeps the look's default.
//   dot_color, background, eye_color: '#rrggbb'
//   dot_shape: 'square' | 'rounded' | 'round'
//   eye_shape: 'square' | 'rounded' | 'circle'
export const QR_DOT_SHAPES = ['square', 'rounded', 'round'];
export const QR_EYE_SHAPES = ['square', 'rounded', 'circle'];
const HEX = /^#[0-9a-f]{6}$/i;

/** Keeps only valid qr_style keys, so stored junk never reaches the drawing. */
export const cleanQrStyle = (style) => {
  const out = {};
  if (!style || typeof style !== 'object') return out;
  ['dot_color', 'background', 'eye_color'].forEach((k) => {
    if (typeof style[k] === 'string' && HEX.test(style[k])) out[k] = style[k].toLowerCase();
  });
  if (QR_DOT_SHAPES.includes(style.dot_shape)) out.dot_shape = style.dot_shape;
  if (QR_EYE_SHAPES.includes(style.eye_shape)) out.eye_shape = style.eye_shape;
  return out;
};

/** True when the style changes anything a plain react-qr-code can't draw. */
export const needsStyledPlain = (style) => {
  const s = cleanQrStyle(style);
  return Boolean(s.eye_color || (s.dot_shape && s.dot_shape !== 'square') || (s.eye_shape && s.eye_shape !== 'square'));
};

const PLAIN = {
  errorLevel: 'M',
  logoScale: 0,
  minVersion: 1,
  qrStyle: {
    dotScale: 1,
    dotShape: 'square',
    eyeShape: 'square',
    dotColor: '#000000',
    eyeColor: '#000000',
    eyeInnerColor: '#000000',
    background: '#ffffff',
  },
};

/**
 * <LogoQrCode/> props for a look plus the division's style. "off" gives the
 * plain look (used when the style needs more than react-qr-code can draw).
 */
export const presetForSettings = (mode, style) => {
  const base = QR_LOGO_PRESETS[mode] || PLAIN;
  const s = cleanQrStyle(style);
  const qrStyle = { ...base.qrStyle };
  if (s.dot_color) {
    qrStyle.dotColor = s.dot_color;
    // The corners follow the chosen code color unless they have their own.
    if (!s.eye_color) {
      qrStyle.eyeColor = s.dot_color;
      qrStyle.eyeInnerColor = s.dot_color;
    }
  }
  if (s.eye_color) {
    qrStyle.eyeColor = s.eye_color;
    qrStyle.eyeInnerColor = s.eye_color;
  }
  if (s.background) qrStyle.background = s.background;
  if (s.dot_shape) qrStyle.dotShape = s.dot_shape;
  if (s.eye_shape) qrStyle.eyeShape = s.eye_shape;
  return { ...base, qrStyle };
};

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/**
 * How well the dots stand out from the background, for scanning. Phones need
 * dark dots on a light background; light-on-dark codes fail on many scanners.
 * -> { ratio, inverted, ok }
 */
export const qrContrast = (dotColor = '#000000', background = '#ffffff') => {
  const d = luminance(HEX.test(dotColor) ? dotColor : '#000000');
  const b = luminance(HEX.test(background) ? background : '#ffffff');
  const ratio = (Math.max(d, b) + 0.05) / (Math.min(d, b) + 0.05);
  const inverted = d > b;
  return { ratio: Math.round(ratio * 10) / 10, inverted, ok: ratio >= 4 && !inverted };
};
