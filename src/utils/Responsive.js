import { Dimensions, PixelRatio } from 'react-native';

/**
 * =========================================================
 * BASE CONFIG
 * =========================================================
 */

/**
 * Base width from design (iPhone 11 / standard mobile)
 * 👉 Works for all devices (Android, iOS, iPad, Tablets)
 */
const guidelineBaseWidth = 375;

/**
 * Always get latest screen width
 * 👉 Important for rotation & different devices
 */
const getWidth = () => {
  return Dimensions.get('window').width;
};

/**
 * =========================================================
 * SCALING FUNCTIONS
 * =========================================================
 */

/**
 * scale()
 * ---------------------------------------------------------
 * 👉 Main function for responsiveness
 *
 * USE FOR:
 * - margin
 * - padding
 * - height (small components)
 * - width (small components)
 *
 * WHY:
 * Keeps UI proportional across devices
 */
export const scale = (size) => {
  return (getWidth() / guidelineBaseWidth) * size;
};

/**
 * moderateScale()
 * ---------------------------------------------------------
 * 👉 Balanced scaling (prevents over scaling on tablets)
 *
 * USE FOR:
 * - borderRadius
 * - icons
 * - small UI elements
 */
export const moderateScale = (
  size,
  factor = 0.5
) => {
  return size + (scale(size) - size) * factor;
};

/**
 * responsiveFont()
 * ---------------------------------------------------------
 * 👉 Proper font scaling with pixel density
 *
 * USE FOR:
 * - all font sizes
 */
export const responsiveFont = (size) => {
  const newSize = moderateScale(size);
  return Math.round(PixelRatio.roundToNearestPixel(newSize));
};

/**
 * =========================================================
 * DEVICE HELPERS
 * =========================================================
 */

/**
 * isTablet()
 * ---------------------------------------------------------
 * 👉 Detect tablet / iPad devices
 *
 * LOGIC:
 * If smallest side >= 600 → tablet
 *
 * USE FOR:
 * - layout changes (row / column)
 * - larger spacing
 */
export const isTablet = () => {
  const { width, height } = Dimensions.get('window');
  return Math.min(width, height) >= 600;
};