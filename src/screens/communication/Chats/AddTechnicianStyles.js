import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontsFamily, FontsValues, JustifyContentProps, alignProps} from '../../../utils/Values';

export const AddTechnicianStyles = StyleSheet.create({
  container: {flex: 1, backgroundColor: Colors.white},
  customTextStyle: {
    color: Colors.black3,
    textAlign: alignProps.ITEMSCENTER,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 1.2,
    fontSize: FontsValues.SMALL,
  },
  customTextView: {
    height: 25,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  recentCallsStyle: {flex: 1},
});
