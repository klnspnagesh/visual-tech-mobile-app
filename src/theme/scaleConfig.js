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
import {isTablet} from '../utils/Responsive';

/** Body-text size the font steps are measured against. */
export const FONT_BASE_PX = 16;

/**
 * Text follows the device's own font size (iOS Text Size / Dynamic Type,
 * Android Font size) on top of the in-app step. It is applied here, in JS,
 * rather than through React Native's allowFontScaling, so it can be bounded:
 *
 *  - never below 1, so a device set smaller than default does not shrink the
 *    app - the device setting only ever makes text bigger;
 *  - never above MAX_OS_FONT_SCALE. Android tops out at 2x; iOS's Larger
 *    Accessibility Sizes reach 3.6x, past which no screen in the app can hold
 *    a line of text.
 *
 * Icons do not follow it: they have their own in-app setting, and growing a
 * glyph inside a fixed-size icon box clips it.
 */
export const MAX_OS_FONT_SCALE = 2;

/** Text multiplier for the device font scale (PixelRatio.getFontScale()). */
export const osTextScaleFor = osFontScale => {
  const n = Number(osFontScale);
  if (!Number.isFinite(n)) {
    return 1;
  }
  return Math.min(MAX_OS_FONT_SCALE, Math.max(1, n));
};

/**
 * Icons follow the device font size too, so they keep their proportion to the
 * text beside them - but only up to MAX_OS_ICON_SCALE. Text may reach 2x; a
 * row of icons at 2x no longer fits a phone (a card header carries three or
 * four), so icons stop at 1.5x. Never below 1, like text.
 */
export const MAX_OS_ICON_SCALE = 1.5;

/** Icon multiplier for the device font scale (PixelRatio.getFontScale()). */
export const osIconScaleFor = osFontScale =>
  Math.min(MAX_OS_ICON_SCALE, osTextScaleFor(osFontScale));

/** The text multiplier drawn: in-app step x device factor, capped. */
export const combinedTextScale = (stepScale, osScale) =>
  Math.min(MAX_TEXT_SCALE, stepScale * osScale);

/** The icon multiplier drawn: in-app step x device factor, capped. */
export const combinedIconScale = (stepScale, osScale) =>
  Math.min(MAX_ICON_SCALE, stepScale * osScale);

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

/**
 * How far Adjust Icon/Text reaches either way, in pixels on the reference
 * size: 4px on the 16px text base is +/-25%. The same on every device - a phone
 * gets there in more, finer presses (8 of 0.5px) than a tablet (4 of 1px), so
 * a step a user already saved keeps its exact size.
 */
export const STEP_RANGE_PX = 4;

/** Smallest step the user can go down to. */
export const MIN_STEP = -STEP_RANGE_PX / STEP_PX;

/** Largest step the user can go up to. */
export const MAX_STEP = STEP_RANGE_PX / STEP_PX;

/**
 * Ceilings for the size actually drawn - the in-app step (Adjust Icon/Text)
 * times the device font size.
 *
 * The device size is the starting point and the in-app step moves from it, in
 * both directions, whatever the device is set to: step 0 always draws exactly
 * the device size. So the ceiling sits a little above the device ceiling
 * (MAX_OS_FONT_SCALE / MAX_OS_ICON_SCALE) - capping at the device ceiling
 * itself left "Larger" with nothing to do on a device already at its largest
 * size. Past this, the settings modal disables "Larger" rather than let a
 * press silently do nothing.
 */
export const APP_HEADROOM = 1.125;
export const MAX_TEXT_SCALE = MAX_OS_FONT_SCALE * APP_HEADROOM;
export const MAX_ICON_SCALE = MAX_OS_ICON_SCALE * APP_HEADROOM;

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
