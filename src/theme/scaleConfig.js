/**
 * =========================================================
 * APP-WIDE TEXT / ICON SCALING - TOKENS
 * =========================================================
 *
 * The user can grow or shrink every piece of text and every icon in the app
 * from Settings -> Adjust Icon/Text.
 *
 * A step is expressed as a RATIO rather than a flat "+N to everything" so the
 * visual hierarchy of the existing UI survives: a 10px caption and a 22px
 * heading grow by the same percentage instead of converging on one size.
 *
 *   font:  (FONT_BASE_PX + STEP_PX * step) / FONT_BASE_PX
 *   icon:  (ICON_BASE_PX + STEP_PX * step) / ICON_BASE_PX
 *
 * The constants below are the whole tuning surface: step size, range, and the
 * two reference sizes. Changing them changes the setting everywhere, and
 * nothing else needs to move.
 */
import {Platform} from 'react-native';
import {isTablet} from '../utils/Responsive';

/** Body-text size the font steps are measured against. */
export const FONT_BASE_PX = 16;

/**
 * When an Android user has raised the OS Font size above default, text is
 * trimmed by this factor on top of the in-app step so it does not overflow
 * layouts. Text only - icons keep their size. 1 disables it.
 */
export const ANDROID_TEXT_SCALE = 0.82;

/**
 * Extra text multiplier for the given OS font scale (PixelRatio.getFontScale /
 * window.fontScale). 1 on iOS, and on Android at the default Font size.
 */
export const platformTextScaleFor = osFontScale =>
  Platform.OS === 'android' && osFontScale > 1 ? ANDROID_TEXT_SCALE : 1;

/** Standard icon size the icon steps are measured against. */
export const ICON_BASE_PX = 24;

/**
 * How many pixels one press of Larger / Smaller moves the reference size.
 *
 * Phones step in halves. A phone screen has no spare width, so a full pixel on
 * a 16px base is a 6.25% jump that pushes labels onto a second line; half a
 * pixel lets someone find a size that fits. Tablets have the room, so they
 * step by a whole pixel and reach the same size in half the presses.
 */
export const PHONE_STEP_PX = 0.5;
export const TABLET_STEP_PX = 1;

/**
 * Resolved once, at import. Device class does not change while the app runs -
 * isTablet() measures the SHORTER screen edge, so it does not flip on
 * rotation either. (The exception is a tablet dragged narrow in split-screen
 * or Stage Manager, which keeps the step it started with. Not worth making
 * every stylesheet reactive for.)
 */
export const STEP_PX = isTablet() ? TABLET_STEP_PX : PHONE_STEP_PX;

/** Smallest step the user can go down to. */
export const MIN_STEP = -4;

/** Largest step the user can go up to. */
export const MAX_STEP = 4;

/** React Native's implicit fontSize when a <Text> declares none. */
export const RN_DEFAULT_FONT_SIZE = 14;

/**
 * SVG assets wider than this are treated as artwork (logos, illustrations,
 * empty states) rather than icons, and are left alone so page layouts that
 * size around them do not shift.
 */
export const MAX_SCALED_SVG_PX = 120;

export const clampStep = step => {
  const n = Number(step);
  if (!Number.isFinite(n)) {
    return 0;
  }
  return Math.min(MAX_STEP, Math.max(MIN_STEP, Math.round(n)));
};

/** Multiplier applied to every fontSize in the app. */
export const fontScaleForStep = step =>
  (FONT_BASE_PX + STEP_PX * clampStep(step)) / FONT_BASE_PX;

/** Multiplier applied to every icon glyph, SVG icon and icon box. */
export const iconScaleForStep = step =>
  (ICON_BASE_PX + STEP_PX * clampStep(step)) / ICON_BASE_PX;

/** The reference sizes a step resolves to, for display in the settings UI. */
export const fontPxForStep = step => FONT_BASE_PX + STEP_PX * clampStep(step);
export const iconPxForStep = step => ICON_BASE_PX + STEP_PX * clampStep(step);

/**
 * Icon fonts shipped by react-native-vector-icons (and used under the hood by
 * react-native-paper). An <Icon> renders a <Text> whose fontFamily is one of
 * these and whose fontSize is the icon's `size` prop, which is how the global
 * <Text> wrapper tells an icon apart from a word and scales it on the icon
 * slider instead of the text slider.
 *
 * On iOS the family is the PostScript family name, on Android the font
 * filename without its extension - for every set the app uses, both spellings
 * are the strings below.
 */
const ICON_FONT_FAMILIES = [
  'AntDesign',
  'Entypo',
  'EvilIcons',
  'Feather',
  'FontAwesome',
  'Fontisto',
  'Foundation',
  'Ionicons',
  'MaterialCommunityIcons',
  'MaterialIcons',
  'Octicons',
  'SimpleLineIcons',
  'Zocial',
];

const ICON_FONT_SET = new Set(ICON_FONT_FAMILIES);

/** Matches the versioned/weighted variants, e.g. FontAwesome5_Solid. */
const ICON_FONT_PREFIX = new RegExp(`^(${ICON_FONT_FAMILIES.join('|')})[0-9_-]`);

export const isIconFontFamily = fontFamily => {
  if (typeof fontFamily !== 'string' || fontFamily.length === 0) {
    return false;
  }
  return ICON_FONT_SET.has(fontFamily) || ICON_FONT_PREFIX.test(fontFamily);
};
