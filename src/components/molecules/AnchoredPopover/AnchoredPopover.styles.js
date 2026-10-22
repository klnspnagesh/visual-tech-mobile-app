import {StyleSheet} from 'react-native';
import {theme} from '../../../theme';
import Colors from '../../../utils/Colors';
import {moderateScale, scale} from '../../../utils/Responsive';

export const POPOVER_ANCHOR_GAP = scale(theme.spacing.xs);
export const POPOVER_SCREEN_GUTTER = scale(theme.spacing.sm);

export default StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
  },
  // Same dim CreateWorkOrderUi puts behind an open dropdown.
  backdropDimmed: {
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  anchorSlot: {
    position: 'absolute',
  },
  panel: {
    position: 'absolute',
    backgroundColor: Colors.white,
    borderRadius: moderateScale(theme.radius.lg),
    shadowColor: Colors.shadow,
    shadowOffset: {width: 0, height: moderateScale(4)},
    shadowOpacity: 0.25,
    shadowRadius: moderateScale(2),
    elevation: 4,
  },
});
