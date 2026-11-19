
export const DEFAULT_THEME_COLORS = Object.freeze({
  color_primary: '#FFFFFF',
  color_secondary: '#4189CD',
  color_tertiary: '#1A60A3',
});
export const THEME_COLOR_KEYS = Object.keys(DEFAULT_THEME_COLORS);

// Where the division's and sponsor's colours sit on the /auth/login response:
// the division's are the bare color_* fields and the sponsor's are
// sponsor_color_* (both as web reads them).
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
// The user's own colours are not top-level fields: they are the `colors`
// section of the login's user_setting.setting_data (web's
// USER_SETTING_COLOR_FIELDS), saved from web's User Profile / User Setup.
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

/** The user's colours from user_setting.setting_data (an object, or web's [object]). */
export const userColorsFromSettingData = settingData => {
  const data = Array.isArray(settingData) ? settingData[0] : settingData;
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

// The quick picks in the profile colour picker: the application defaults, then
// the preset row of web's picker (react-color SketchPicker's presetColors).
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

// The body-colour wrappers ask these about every style they paint, on every
// render, and an app only ever writes a few dozen distinct colour strings - so
// each answer is kept per string instead of re-running the regexes. Results
// are shared: callers must not mutate them.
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

/**
 * {r, g, b} of any colour string the app writes as ink - #rgb, #rrggbb,
 * #rrggbbaa, rgb()/rgba() and a few names - or null. A fully transparent
 * colour is null too: it draws nothing.
 */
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

// A neutral is black, white or a grey: its channels sit close together. The
// fixed text colours (Colors.black, gray1, gray_7, '#555', ...) all are;
// a status colour, a link blue or a required-field red is not.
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

/**
 * Whether a background is the app's plain white surface - the one web paints
 * with --bodycolor. Pale greys (#F2F2F2, #E0E0E0 chips) and any translucent
 * white (an overlay, a highlight) are not: they keep their own colour.
 */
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

/**
 * The tint for a surface painted `color`: { color, surface } where `color`
 * is the ink that reads on it, or null when the app's default dark ink
 * already reads there (a light surface) - nothing then needs repainting.
 * undefined when `color` paints nothing (transparent, unset): the surface
 * underneath still decides.
 */
// One object per colour, so a context carrying a tint keeps its identity
// across renders and does not re-render every Text underneath.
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

/**
 * Everything a screen paints with, from the three resolved colours. The
 * mobile equivalents of web's --bodycolor / --headercolor / --tertiarycolor
 * CSS variables and their computed *txt pairs.
 */
export const buildThemePalette = colors => {
  const body = validThemeColor(colors?.color_primary) || DEFAULT_THEME_COLORS.color_primary;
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
    tertiary,
    tertiaryText: getContrastTextColor(tertiary),
    tertiary15: withAlpha(tertiary, 0.15),
    tertiary50,
    tertiary50Text: getContrastTextColor(isShadeOfWhite(body) ? '#F0F0F0' : tertiary),
    error: getSafeErrorColor(body),
    placeholder: getPlaceholderColor(body),
  };
};

/**
 * A button's colours, same as web's (.cmnbtn / GlobalComponents/button.js):
 * filled with the header colour and its contrast text, and the tertiary
 * colour while pressed (web's hover/press). `fill` is the background (and
 * border, so a restated grey border never rings it); `text` is the label and
 * icon colour.
 */
export const buttonPaint = (palette, pressed = false) =>
  pressed
    ? {fill: palette.tertiary, text: palette.tertiaryText}
    : {fill: palette.header, text: palette.headerText};

export const DEFAULT_THEME_PALETTE = Object.freeze(
  buildThemePalette(DEFAULT_THEME_COLORS),
);
