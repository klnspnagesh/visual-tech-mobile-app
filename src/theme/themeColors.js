/**
 * =========================================================
 * TENANT COLORATION - User -> Division -> Sponsor -> default
 * =========================================================
 *
 * The mobile port of the web app's features/theme/theme.js. The login
 * response carries three sets of theme colours; per colour, the first valid
 * one of the user's, then the division's, then the sponsor's wins, and the
 * application default below fills in where none of them has one.
 *
 * Same three roles as web:
 *   color_primary   -> body: screen and card surfaces
 *   color_secondary -> header: the header bar and filled buttons
 *   color_tertiary  -> tertiary: the active nav state (tabs, underlines)
 * The text colour on each is never stored - it is computed for contrast
 * against the colour it sits on, so a dark tenant colour gets white text.
 *
 * Pure functions only. The store that holds the login's colours is
 * src/store/themeColorStore.js; screens read the result via useThemeColors().
 */

// The application's own theme - what a colour falls back to when neither the
// user, the division nor the sponsor has one. Matches web.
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
