import { Dimensions, PixelRatio, useWindowDimensions } from 'react-native';

/**
 * =========================================================
 * RESPONSIVE SIZING
 * =========================================================
 *
 * Layout metrics that adapt to the device: margin, padding, height, width,
 * border radius.
 *
 * Text and icon sizes do NOT belong here - those are design tokens scaled by
 * the user's Adjust Icon/Text setting. See src/theme/README.md.
 */

/** Design baseline: the width the app's spacing was drawn against. */
const guidelineBaseWidth = 375;

/**
 * The shorter edge of the viewport.
 *
 * Deliberately not `width`. Using the raw width means the same screen scales
 * differently depending on which way the device is held - a phone held
 * landscape reports an 812pt "width" and would get 2.16x the padding it gets
 * in portrait. The short edge is the same number in both orientations, so a
 * screen keeps its proportions through a rotation.
 *
 * This also makes the value safe to read from a module-level
 * StyleSheet.create, which only runs once: there is no longer a "correct"
 * value that depends on the orientation the app happened to launch in.
 */
const getBaseDimension = () => {
  const { width, height } = Dimensions.get('window');
  return Math.min(width, height);
};

/**
 * scale()
 * ---------------------------------------------------------
 * Full proportional scaling against the design baseline.
 *
 * USE FOR: margin, padding, gaps, and the width/height of small components.
 */
export const scale = size => (getBaseDimension() / guidelineBaseWidth) * size;

/**
 * moderateScale()
 * ---------------------------------------------------------
 * Dampened scaling - grows with the screen, but not linearly, so tablets do
 * not end up with enormous gaps.
 *
 * USE FOR: border radius, component heights, anything that looks wrong when it
 * doubles on a tablet.
 */
export const moderateScale = (size, factor = 0.5) =>
  size + (scale(size) - size) * factor;

/**
 * scaleControl()
 * ---------------------------------------------------------
 * For a fixed-purpose control whose size is about the human finger, not the
 * screen: a camera shutter, a FAB, a toggle knob.
 *
 * scale() is linear in screen width, so on a 810pt iPad it turns a 68pt
 * shutter button into 147pt, and 186pt on an iPad Pro. A thumb is the same
 * size on every device, so these grow a little for comfort and then stop.
 *
 * USE FOR: shutter buttons, floating actions, anything sized to be pressed.
 * NOT FOR: margins, padding or containers - those genuinely should track the
 * screen, so use scale() / moderateScale().
 */
export const scaleControl = (size, maxGrowth = 1.25) =>
  Math.round(size * Math.min(getBaseDimension() / guidelineBaseWidth, maxGrowth));

/**
 * responsiveFont()
 * ---------------------------------------------------------
 * Snaps a size to the device's pixel grid so it renders crisply.
 *
 * NOTE: this is not the user's text-size setting. That is applied globally to
 * every <Text> - see src/theme/README.md - and does not need calling here.
 */
export const responsiveFont = size =>
  Math.round(PixelRatio.roundToNearestPixel(moderateScale(size)));

/**
 * isTablet()
 * ---------------------------------------------------------
 * True when the shortest side is at least 600dp, the usual tablet threshold.
 * Orientation-independent, so it does not flip on rotation.
 *
 * USE FOR: layout decisions - row vs column, one pane vs two.
 */
export const isTablet = () => getBaseDimension() >= 600;

/**
 * useResponsive()
 * ---------------------------------------------------------
 * The hook form, for a component that must re-measure when the device
 * rotates or the window resizes (Android split-screen, iPad Stage Manager).
 *
 * The plain functions above are fine inside a module-level
 * StyleSheet.create - they are orientation-independent. Reach for this hook
 * when a component needs to know the CURRENT orientation or live
 * width/height, because a module-level StyleSheet is evaluated once at import
 * and can never react to a rotation:
 *
 *   const {isLandscape, width} = useResponsive();
 *   <View style={[styles.card, isLandscape && styles.cardLandscape]} />
 */
export const useResponsive = () => {
  const { width, height } = useWindowDimensions();
  const base = Math.min(width, height);

  return {
    width,
    height,
    isLandscape: width > height,
    isPortrait: height >= width,
    isTablet: base >= 600,
    scale: size => (base / guidelineBaseWidth) * size,
    moderateScale: (size, factor = 0.5) =>
      size + ((base / guidelineBaseWidth) * size - size) * factor,
  };
};
