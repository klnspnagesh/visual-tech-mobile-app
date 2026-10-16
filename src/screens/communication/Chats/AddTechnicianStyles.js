import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {
  JustifyContentProps,
  alignProps,
} from '../../../utils/Values';

export const AddTechnicianStyles = StyleSheet.create({
  container: {flex: 1, backgroundColor: Colors.white},
  customTextStyle: fontSize => ({
    color: Colors.black3,
    textAlign: alignProps.ITEMSCENTER,
    fontFamily: theme.fontFamily.bold,
    letterSpacing: 1.2,
    fontSize: theme.fontSize.sm,
  }),
  customTextView: {
    minHeight: 25,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  recentCallsStyle: {flex: 1},
});
