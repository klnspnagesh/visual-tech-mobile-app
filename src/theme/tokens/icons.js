/**
 * =========================================================
 * ICON SIZE TOKENS
 * =========================================================
 *
 * Unscaled design values, like the typography tokens. The user's icon setting
 * is applied globally - glyph icons by the <Text> wrapper, .svg icons by the
 * <Svg> wrapper - so these are written plainly at call sites.
 *
 * The exception is a View or Image that *wraps* an icon and has a fixed
 * width/height of its own: nothing scales those, so pass them through
 * scaleIconBox() from src/utils/Values.js or they will clip the icon inside.
 *
 * `base` (24) is the reference the icon steps are measured against; see
 * src/theme/scaleConfig.js.
 *
 * As with fontSize, the `pxNN` entries are off-scale sizes already in use,
 * kept so the migration off the old IconSizes map was pixel-for-pixel.
 */
export const iconSize = {
  px7: 7,
  px10: 10,
  px12: 12,
  /** 13 - inline affordances inside dense rows. */
  xxs: 13,
  px14: 14,
  px15: 15,
  /** 16 - adornments inside inputs and chips. */
  xs: 16,
  px18: 18,
  /** 20 - list row icons. */
  sm: 20,
  px22: 22,
  px23: 23,
  /** 24 - the default. The reference the +/- steps move by STEP_PX. */
  base: 24,
  px25: 25,
  px26: 26,
  px27: 27,
  /** 28 - primary actions, toolbar buttons. */
  lg: 28,
  px29: 29,
  /** 30 - tab bar. */
  xl: 30,
  px32: 32,
  /** 40 - avatars, thumbnails. */
  xxl: 40,
  px44: 44,
  px45: 45,
  /** 48 - empty-state and header art. */
  huge: 48,
  px50: 50,
  px55: 55,
  /** 60 - the largest icon the app draws. */
  giant: 60,
};
