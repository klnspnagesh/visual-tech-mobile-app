import {Platform} from 'react-native';

/**
 * =========================================================
 * TYPOGRAPHY TOKENS
 * =========================================================
 *
 * The single source of truth for type in the app. src/utils/Values.js derives
 * its legacy FontsValues names from these, so a number only ever exists here.
 *
 * These are unscaled design values. The user's Adjust Icon/Text setting is
 * applied globally at render time by the <Text> wrapper, so nothing here -
 * and nothing at a call site - has to multiply anything.
 *
 * `base` (16) is the reference the font steps are measured against; see
 * src/theme/scaleConfig.js.
 *
 * The named steps (xxs..display) are the design scale - reach for those.
 * The `pxNN` entries are sizes the app already uses that sit between steps.
 * They are here so every size has one home and the migration off the old
 * FontsValues map changed nothing visually; snap them to the nearest named
 * step when the screen using them is next revisited.
 */
export const fontSize = {
  px9: 9,
  /** 10 - dense table cells, badge counts. */
  xxs: 10,
  px11: 11,
  /** 12 - captions, timestamps, helper text. */
  xs: 12,
  px13: 13,
  /** 14 - secondary body, list subtitles. */
  sm: 14,
  /** 15 - the app's most common body size. */
  md: 15,
  /** 16 - body / the reference size the +/- steps move by STEP_PX. */
  base: 16,
  px17: 17,
  /** 18 - section headings, modal titles. */
  lg: 18,
  px19: 19,
  /** 20 - screen titles. */
  xl: 20,
  px22: 22,
  /** 24 - prominent headings. */
  xxl: 24,
  px25: 25,
  px26: 26,
  /** 30 - empty-state and splash numerals. */
  display: 30,
  px35: 35,
};

/**
 * Multipliers, not pixel values, so a line height follows its font size
 * through the user's scaling setting automatically.
 */
export const lineHeight = {
  /** Headings, where tight leading reads better. */
  tight: 1.2,
  /** Default for body copy. */
  normal: 1.4,
  /** Long-form notes and descriptions. */
  relaxed: 1.6,
};

export const fontWeight = {
  light: '300',
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  heavy: '800',
};

export const fontStyle = {
  normal: 'normal',
  italic: 'italic',
};

export const letterSpacing = {
  tight: 0.2,
  normal: 0.3,
  wide: 0.5,
  wider: 0.6,
  widest: 0.8,
  loose: 1.5,
};

/**
 * The family names as registered with each platform. Android resolves a font
 * by its filename, iOS by its PostScript name, which is why these two lists
 * differ.
 *
 * The SOFIAPRO* keys are historical: the files under src/assets/fonts include
 * SofiaPro, but every mapping below points at Roboto and has for some time.
 */
export const fontFamily = Platform.select({
  ios: {
    regular: 'Roboto-Regular',
    medium: 'Roboto-Medium',
    bold: 'Roboto-Bold',
    black: 'Roboto-Black',
    base: 'Roboto',
  },
  android: {
    regular: 'Roboto',
    medium: 'RobotoMedium',
    bold: 'RobotoBold',
    black: 'RobotoBlack',
    base: 'Roboto',
  },
});
