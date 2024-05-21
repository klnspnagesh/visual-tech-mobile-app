import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
} from '../../../utils/Values';

export const AddTechnicianStyles = StyleSheet.create({
  container: {flex: 1, backgroundColor: Colors.white},
  customTextStyle: fontSize => ({
    color: Colors.black3,
    textAlign: alignProps.ITEMSCENTER,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 1.2,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
  }),
  customTextView: {
    height: 25,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  recentCallsStyle: {flex: 1},
});
