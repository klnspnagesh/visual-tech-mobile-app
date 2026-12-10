/**
 * The app's styling entry point.
 *
 *   import {theme} from '../theme';
 *   fontSize: theme.fontSize.base,
 *   fontFamily: theme.fontFamily.medium,
 *
 * Reach for the `theme` namespace rather than the individual named exports.
 * Most style factories in this codebase take a `fontSize` / `iconSize`
 * parameter, which would shadow a bare `import {fontSize}` and silently
 * resolve to undefined at runtime. Going through `theme.` cannot collide.
 *
 * See src/theme/README.md for how the pieces fit together.
 */
import {
  control,
  fontFamily,
  fontSize,
  fontStyle,
  fontWeight,
  hitTarget,
  iconSize,
  letterSpacing,
  lineHeight,
  radius,
  spacing,
} from './tokens';

export const theme = {
  control,
  fontFamily,
  fontSize,
  fontStyle,
  fontWeight,
  hitTarget,
  iconSize,
  letterSpacing,
  lineHeight,
  radius,
  spacing,
};
export {
  control,
  fontFamily,
  fontSize,
  fontStyle,
  fontWeight,
  hitTarget,
  iconSize,
  letterSpacing,
  lineHeight,
  radius,
  spacing,
} from './tokens';

export {
  FONT_BASE_PX,
  ICON_BASE_PX,
  MAX_STEP,
  MIN_STEP,
  PHONE_STEP_PX,
  STEP_PX,
  TABLET_STEP_PX,
} from './scaleConfig';

export {getFontScale, getIconScale, useAppScaleStore} from './scaleStore';

// Tenant coloration: User -> Division -> Sponsor -> default (themeColors.js).
export {
  DEFAULT_THEME_COLORS,
  DEFAULT_THEME_PALETTE,
  buttonPaint,
  getContrastTextColor,
  switchPaint,
} from './themeColors';
export {SvgTint, SvgTintReset} from './SvgTint';
export {Surface, SurfaceTintReset} from './SurfaceTint';
export {default as BodySurface} from './BodySurface';
export {getThemeColors, useThemeColors} from '../store/themeColorStore';
