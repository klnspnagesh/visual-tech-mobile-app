
export const DEFAULT_THEME_COLORS = Object.freeze({
  color_primary: '#FFFFFF',
  color_secondary: '#4189CD',
  color_tertiary: '#1A60A3',
});
export const THEME_COLOR_KEYS = Object.keys(DEFAULT_THEME_COLORS);


export const LOGIN_COLOR_FIELDS = Object.freeze({
  division: {
    color_primary: 'color_primary',
    color_secondary: 'color_secondary',
    color_tertiary: 'color_tertiary',
  },
  sponsor: {
    color_primary: 'sponsor_color_primary',
    color_secondary: 'sponsor_color_secondary',
    color_tertiary: 'sponsor_color_tertiary',
  },
});

export const USER_SETTING_COLOR_FIELDS = Object.freeze({
  color_primary: 'user_primary_color',
  color_secondary: 'user_secondary_color',
  color_tertiary: 'user_tertiary_color',
});
export const THEME_SOURCE_ORDER = Object.freeze(['user', 'division', 'sponsor']);

const BLACK = '#000000';
const WHITE = '#FFFFFF';
const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** "#RRGGBB" for a valid #rgb/#rrggbb value, otherwise "" (not configured). */
export const validThemeColor = value => {
  if (typeof value !== 'string' || !HEX_COLOR.test(value.trim())) {
    return '';
  }
  const hex = value.trim().toUpperCase();
  // Everything below reads 6-digit hex only.
  return hex.length === 4
    ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
    : hex;
};

export const pickThemeColors = source =>
  Object.fromEntries(
    THEME_COLOR_KEYS.map(key => [key, validThemeColor(source?.[key])]),
  );

export const hasThemeColors = colors =>
  THEME_COLOR_KEYS.some(key => validThemeColor(colors?.[key]));

/** The user's colours from user_setting.setting_data (an object, web's [object], or a JSON string of either). */
export const userColorsFromSettingData = settingData => {
  let data = settingData;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      data = null;
    }
  }
  data = Array.isArray(data) ? data[0] : data;
  return Object.fromEntries(
    THEME_COLOR_KEYS.map(key => [
      key,
      validThemeColor(data?.colors?.[USER_SETTING_COLOR_FIELDS[key]]),
    ]),
  );
};

/** The user's colours as setting_data.colors stores them, "" where unset (web's userColorsToSettingData). */
export const userColorsToSettingData = colors =>
  Object.fromEntries(
    THEME_COLOR_KEYS.map(key => [USER_SETTING_COLOR_FIELDS[key], validThemeColor(colors?.[key])]),
  );


export const THEME_COLOR_PRESETS = Object.freeze([
  '#4189CD',
  '#1A60A3',
  '#D0021B',
  '#F5A623',
  '#F8E71C',
  '#8B572A',
  '#7ED321',
  '#417505',
  '#BD10E0',
  '#9013FE',
  '#4A90E2',
  '#50E3C2',
  '#B8E986',
  '#000000',
  '#4A4A4A',
  '#9B9B9B',
  '#FFFFFF',
]);

/** Whether the login response says anything about the user's colours (web's `"user_setting" in loginData`). */
export const loginHasUserSetting = loginData =>
  !!loginData && typeof loginData === 'object' && 'user_setting' in loginData;

/** { user, division, sponsor }, each { color_primary, ... } ("" = not set). */
export const themeSourcesFromLogin = loginData => ({
  user: userColorsFromSettingData(loginData?.user_setting?.setting_data),
  ...Object.fromEntries(
    Object.keys(LOGIN_COLOR_FIELDS).map(source => [
      source,
      Object.fromEntries(
        THEME_COLOR_KEYS.map(key => [
          key,
          validThemeColor(loginData?.[LOGIN_COLOR_FIELDS[source][key]]),
        ]),
      ),
    ]),
  ),
});

/**
 * Per colour: the first valid one of user, division, sponsor, then
 * DEFAULT_THEME_COLORS. Each colour resolves on its own, so a user with only
 * a header colour still gets the division's tertiary.
 */
export const resolveThemeColors = (sources = {}) =>
  Object.fromEntries(
    THEME_COLOR_KEYS.map(key => [
      key,
      THEME_SOURCE_ORDER.map(source => validThemeColor(sources?.[source]?.[key])).find(
        Boolean,
      ) || DEFAULT_THEME_COLORS[key],
    ]),
  );

const toRgb = hex => {
  const value = validThemeColor(hex);
  if (!value) {
    return null;
  }
  return {
    r: parseInt(value.slice(1, 3), 16),
    g: parseInt(value.slice(3, 5), 16),
    b: parseInt(value.slice(5, 7), 16),
  };
};

const brightness = ({r, g, b}) => (r * 299 + g * 587 + b * 114) / 1000;

/**
 * Black or white text for a background - web's getContrastTextColor. Anything
 * unparseable gets black, since every surface defaults to a light ground.
 */
export const getContrastTextColor = color => {
  const rgb = toRgb(color);
  if (!rgb) {
    return BLACK;
  }
  return brightness(rgb) > 150 ? BLACK : WHITE;
};

/** Red error text, unless the body itself is red-ish - then black (web's getSafeTextColor). */
export const getSafeErrorColor = bodyColor => {
  const rgb = toRgb(bodyColor);
  if (!rgb) {
    return 'red';
  }
  const {r, g, b} = rgb;
  const isRedish = r > 150 && g < 120 && b < 120 && r > g + 30 && r > b + 30;
  return isRedish ? BLACK : 'red';
};

/** Placeholder text that reads on the body colour (web's getPlaceholderColor). */
export const getPlaceholderColor = bodyColor => {
  const rgb = toRgb(bodyColor);
  if (!rgb) {
    return 'gray';
  }
  return brightness(rgb) <= 128 ? '#FFFFFFCC' : '#000000CC';
};

/** rgba() of a hex colour at the given opacity. */
export const withAlpha = (color, opacity) => {
  const rgb = toRgb(color);
  if (!rgb) {
    return color;
  }
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${opacity})`;
};

// WCAG relative luminance / contrast ratio of two hex colours.
const channelLuminance = n => {
  const c = n / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const relativeLuminance = ({r, g, b}) =>
  0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
const contrastRatio = (a, b) => {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
// 3:1 is WCAG's floor for underlined link text against its surroundings; the
// default secondary (#4189CD) on white is 3.7:1, so it keeps its colour.
const LINK_MIN_CONTRAST = 3;
// WCAG AA for normal-size text: the active top tab label.
const TAB_MIN_CONTRAST = 4.5;

// Mixing step when pulling a secondary colour toward black/white for links.
const LINK_MIX_STEP = 0.05;

/**
 * Link text on the body: the secondary (header) colour, as on web. When it
 * would not read on the body (e.g. a dark header on a dark body) it is mixed
 * toward the body's own text colour (white on a dark body, black on a light
 * one), a step at a time, until it reaches 3:1 - so it stays the tenant's hue
 * instead of turning plain white/black. The default theme already passes, so
 * it keeps #4189CD.
 * OLD: below 3:1 it returned getContrastTextColor(bodyColor) outright.
 */
// minContrast: 3 (links) by default; text that must read at a glance (the
// active top tab) asks for 4.5.
export const getLinkColor = (headerColor, bodyColor, minContrast = LINK_MIN_CONTRAST) => {
  const header = toRgb(headerColor);
  const body = toRgb(bodyColor);
  if (!header || !body) {
    return getContrastTextColor(bodyColor);
  }
  if (contrastRatio(header, body) >= minContrast) {
    return headerColor;
  }
  const target = toRgb(getContrastTextColor(bodyColor));
  for (let t = LINK_MIX_STEP; t < 1; t += LINK_MIX_STEP) {
    const mixed = {
      r: Math.round(header.r + (target.r - header.r) * t),
      g: Math.round(header.g + (target.g - header.g) * t),
      b: Math.round(header.b + (target.b - header.b) * t),
    };
    if (contrastRatio(mixed, body) >= minContrast) {
      return toHex(mixed);
    }
  }
  return getContrastTextColor(bodyColor);
};

const isShadeOfWhite = (color, threshold = 240) => {
  const rgb = toRgb(color);
  return !!rgb && rgb.r >= threshold && rgb.g >= threshold && rgb.b >= threshold;
};

// Named colours the app writes as text/icon ink. Anything else unparseable is
// treated as "not ink" and left alone.
const NAMED_INK = Object.freeze({
  black: '#000000',
  dimgray: '#696969',
  dimgrey: '#696969',
  gray: '#808080',
  grey: '#808080',
  darkgray: '#A9A9A9',
  darkgrey: '#A9A9A9',
  darkslategray: '#2F4F4F',
  darkslategrey: '#2F4F4F',
  white: '#FFFFFF',
});
const RGB_FUNCTION = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i;
const HEX_ANY = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;


const COLOUR_CACHE_MAX = 512;
const cachedPerString = fn => {
  const cache = new Map();
  return value => {
    if (typeof value !== 'string') {
      return fn(value);
    }
    if (cache.has(value)) {
      return cache.get(value);
    }
    if (cache.size >= COLOUR_CACHE_MAX) {
      cache.clear();
    }
    const result = fn(value);
    cache.set(value, result);
    return result;
  };
};


export const parseInk = cachedPerString(value => {
  if (typeof value !== 'string') {
    return null;
  }
  const v = value.trim().toLowerCase();
  if (NAMED_INK[v]) {
    return toRgb(NAMED_INK[v]);
  }
  if (HEX_ANY.test(v)) {
    if (v.length === 9 && v.slice(7) === '00') {
      return null;
    }
    return toRgb(v.length === 9 ? v.slice(0, 7) : v);
  }
  const m = v.match(RGB_FUNCTION);
  if (m) {
    if (m[4] !== undefined && Number(m[4]) === 0) {
      return null;
    }
    return {r: Number(m[1]), g: Number(m[2]), b: Number(m[3])};
  }
  return null;
});


const NEUTRAL_SPREAD = 40;
const DARK_INK_BRIGHTNESS = 160;

/**
 * 'dark' (black / mid grey), 'light' (white / pale grey) or null when the
 * colour is not a neutral (or not parseable) and must keep its own meaning.
 */
export const neutralInkTone = cachedPerString(value => {
  const rgb = parseInk(value);
  if (!rgb) {
    return null;
  }
  const {r, g, b} = rgb;
  if (Math.max(r, g, b) - Math.min(r, g, b) > NEUTRAL_SPREAD) {
    return null;
  }
  return brightness(rgb) < DARK_INK_BRIGHTNESS ? 'dark' : 'light';
});


export const isOpaqueWhite = cachedPerString(value => {
  if (typeof value !== 'string') {
    return false;
  }
  const v = value.trim().toLowerCase();
  if (v === 'white') {
    return true;
  }
  const alpha = v.match(/^rgba\(.*,\s*([\d.]+)\s*\)$/);
  if (alpha && Number(alpha[1]) < 1) {
    return false;
  }
  if (/^#[0-9a-f]{8}$/.test(v) && v.slice(7) !== 'ff') {
    return false;
  }
  const rgb = parseInk(v);
  return !!rgb && rgb.r >= 250 && rgb.g >= 250 && rgb.b >= 250;
});

const toHex = ({r, g, b}) =>
  `#${[r, g, b]
    .map(n => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0'))
    .join('')}`.toUpperCase();


const surfaceTintCache = new Map();
const SURFACE_TINT_CACHE_MAX = 256;

export const surfaceTintFor = color => {
  if (surfaceTintCache.has(color)) {
    return surfaceTintCache.get(color);
  }
  const rgb = parseInk(color);
  let tint;
  if (rgb) {
    const surface = toHex(rgb);
    tint = getContrastTextColor(surface) === BLACK ? null : {color: WHITE, surface};
  }
  if (surfaceTintCache.size >= SURFACE_TINT_CACHE_MAX) {
    surfaceTintCache.clear();
  }
  surfaceTintCache.set(color, tint);
  return tint;
};


// "Soft primary" (Profile -> Colors switch): the body keeps the primary's
// hue but is held in a calm band, the way YouTube Music tones down album-art
// colours - deep and muted when it is dark, near-white and pale when it is
// light. A colour already inside its band is unchanged, so white stays white.
const SOFT_BODY_LIGHT = Object.freeze({minL: 0.93, maxL: 1, maxS: 0.3});
const SOFT_BODY_DARK = Object.freeze({minL: 0.08, maxL: 0.2, maxS: 0.4});

const rgbToHsl = ({r, g, b}) => {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255];
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) {
    return {h: 0, s: 0, l};
  }
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === rn) {
    h = (gn - bn) / d + (gn < bn ? 6 : 0);
  } else if (max === gn) {
    h = (bn - rn) / d + 2;
  } else {
    h = (rn - gn) / d + 4;
  }
  return {h: h / 6, s, l};
};

const hslToRgb = ({h, s, l}) => {
  if (s === 0) {
    const v = Math.round(l * 255);
    return {r: v, g: v, b: v};
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = t => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return {
    r: Math.round(channel(h + 1 / 3) * 255),
    g: Math.round(channel(h) * 255),
    b: Math.round(channel(h - 1 / 3) * 255),
  };
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * The primary colour softened for the body: same hue, lightness and
 * saturation held in the light or dark band (by which text colour it takes).
 * Unparseable input is returned as it came.
 */
export const softenBodyColor = color => {
  const rgb = toRgb(color);
  if (!rgb) {
    return color;
  }
  const band = getContrastTextColor(color) === BLACK ? SOFT_BODY_LIGHT : SOFT_BODY_DARK;
  const {h, s, l} = rgbToHsl(rgb);
  const softened = {h, s: Math.min(s, band.maxS), l: clamp(l, band.minL, band.maxL)};
  return toHex(hslToRgb(softened));
};

/**
 * options.softBody: draw the body with softenBodyColor (Soft primary).
 * options.softLayers: the YouTube-style layers app-wide (Soft layers). They
 * only apply on top of Soft primary.
 * Both off (the default): the primary is used exactly as picked.
 */
export const buildThemePalette = (colors, {softBody = false, softLayers: layersOn = false} = {}) => {
  const picked = validThemeColor(colors?.color_primary) || DEFAULT_THEME_COLORS.color_primary;
  const body = softBody ? softenBodyColor(picked) : picked;
  const header = validThemeColor(colors?.color_secondary) || DEFAULT_THEME_COLORS.color_secondary;
  const tertiary = validThemeColor(colors?.color_tertiary) || DEFAULT_THEME_COLORS.color_tertiary;
  // On a white body a half-strength tertiary washes out, so web swaps in a
  // light grey there.
  const tertiary50 = isShadeOfWhite(body) ? '#F0F0F0' : withAlpha(tertiary, 0.5);

  return {
    body,
    bodyText: getContrastTextColor(body),
    header,
    headerText: getContrastTextColor(header),
    // Hyperlink text on the body (secondary colour, kept readable).
    link: getLinkColor(header, body),
    tertiary,
    tertiaryText: getContrastTextColor(tertiary),
    // Tertiary drawn ON the body (active tab label / icon / underline, an
    // active filter icon, spinners, accent lines): tinted like link until it
    // reads at 3:1. As a fill, keep tertiary + tertiaryText.
    tertiaryInk: getLinkColor(tertiary, body),
    // The active top tab (label, icon, underline): like tertiaryInk but at
    // 4.5:1, so a dark tertiary on a mid-tone body (navy on blue) doesn't
    // pass at 3:1 and still look unreadable.
    tertiaryTabInk: getLinkColor(tertiary, body, TAB_MIN_CONTRAST),
    tertiary15: withAlpha(tertiary, 0.15),
    tertiary50,
    tertiary50Text: getContrastTextColor(isShadeOfWhite(body) ? '#F0F0F0' : tertiary),
    error: getSafeErrorColor(body),
    placeholder: getPlaceholderColor(body),
    // Soft primary + Soft layers on: the YouTube-style layers (see
    // softLayers). Otherwise null, and every screen keeps its own colours.
    soft: softBody && layersOn,
    ...withGradientImage(softLayers(body, softBody && layersOn)),
  };
};

/** a mixed toward b by t (0..1), as #RRGGBB. Unparseable a is returned as is. */
export const mixColors = (a, b, t) => {
  const from = toRgb(a);
  const to = toRgb(b);
  if (!from || !to) {
    return a;
  }
  return toHex({
    r: Math.round(from.r + (to.r - from.r) * t),
    g: Math.round(from.g + (to.g - from.g) * t),
    b: Math.round(from.b + (to.b - from.b) * t),
  });
};

/**
 * With Soft primary on, everything on the body is built from the body and
 * its text colour - no other greys - the way YouTube Music lays white at 10 /
 * 20 / 30 % over its background and dims its text by opacity. Solid colours,
 * not alpha, so a surface's own text colour can be worked out from it.
 * - surface1 / surface2: cards; chips and nested cards.
 * - outline: the few lines that stay (card and group edges).
 * - track: progress tracks.
 * - textSecondary / textMuted: secondary lines; dates and meta.
 * - gradient: [top, bottom] for the screen background - lighter at the top on
 *   a dark body, a touch darker at the bottom on a light one.
 */
const SOFT_LAYERS_OFF = Object.freeze({
  surface1: null,
  surface2: null,
  outline: null,
  track: null,
  textSecondary: null,
  textMuted: null,
  gradient: null,
  gradientImage: null,
});
const softLayers = (body, on) => {
  if (!on) {
    return SOFT_LAYERS_OFF;
  }
  const ink = getContrastTextColor(body);
  const dark = ink === WHITE;
  return {
    surface1: mixColors(body, ink, dark ? 0.07 : 0.035),
    surface2: mixColors(body, ink, dark ? 0.12 : 0.07),
    outline: mixColors(body, ink, dark ? 0.16 : 0.12),
    track: mixColors(body, ink, dark ? 0.22 : 0.16),
    textSecondary: mixColors(ink, body, 0.15),
    textMuted: mixColors(ink, body, 0.35),
    gradient: dark
      ? [mixColors(body, ink, 0.1), body]
      : [body, mixColors(body, ink, 0.04)],
  };
};

const withGradientImage = layers =>
  layers.gradient
    ? {...layers, gradientImage: `linear-gradient(180deg, ${layers.gradient[0]}, ${layers.gradient[1]})`}
    : layers;

// Mid-grey ink (a date, a hint): dark neutral but not near-black.
const MID_GREY_MIN_BRIGHTNESS = 80;
export const isMidGreyInk = color => {
  if (neutralInkTone(color) !== 'dark') {
    return false;
  }
  const rgb = parseInk(color);
  return !!rgb && brightness(rgb) >= MID_GREY_MIN_BRIGHTNESS;
};

export const buttonPaint = (palette, pressed = false) =>
  pressed
    ? {fill: palette.tertiary, text: palette.tertiaryText}
    : {fill: palette.header, text: palette.headerText};

/**
 * Props for a react-native <Switch>: on, the tenant's tertiary (active-state)
 * colour on the thumb over a faded track; off, undefined keeps the platform grey.
 * Usage: <Switch value={v} {...switchPaint(themeColors, v)} />
 */
export const switchPaint = (palette, on) => ({
  thumbColor: on ? palette.tertiary : undefined,
  trackColor: {false: undefined, true: withAlpha(palette.tertiary, 0.5)},
});

export const DEFAULT_THEME_PALETTE = Object.freeze(
  buildThemePalette(DEFAULT_THEME_COLORS),
);
