import {StyleSheet} from 'react-native';
import {theme} from '../../../theme';
import Colors from '../../../utils/Colors';
import {moderateScale, scale} from '../../../utils/Responsive';

// Text, lineHeight and .svg icons are scaled by the global wrappers
// (Adjust Icon/Text setting). Layout metrics below scale with the device.
// The panel itself (background, radius, shadow) comes from AnchoredPopover.
export default StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.sm),
    padding: scale(theme.spacing.sm),
    // Keeps the pressed highlight inside the menu's rounded corners
    // without clipping the shadow with overflow: hidden.
    borderRadius: moderateScale(theme.radius.lg),
  },
  itemPressed: {
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  itemDisabled: {
    opacity: 0.5,
  },
  iconSlot: {
    width: theme.iconSize.base,
    height: theme.iconSize.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Figma menu section title ("SHOW AS") - Tag text style.
  header: {
    paddingHorizontal: scale(theme.spacing.sm),
    paddingTop: scale(theme.spacing.sm),
    paddingBottom: scale(theme.spacing.xs),
    color: Colors.black2,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xxs,
    lineHeight: 16,
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    marginVertical: scale(theme.spacing.xs),
    backgroundColor: Colors.TXTINPT,
  },
  itemLabel: {
    flexShrink: 1,
    color: Colors.black2,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
});
