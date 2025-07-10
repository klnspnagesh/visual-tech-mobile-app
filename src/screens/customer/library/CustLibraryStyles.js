import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FontsValues,
  FontsFamily,
  FlexProps,
  alignProps,
  increaseIconSize,
  increaseFontSize,
} from '../../../utils/Values';

const CustLibraryStyles = StyleSheet.create({
  typeText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    color: Colors.OOO,
    paddingLeft: 5,
    marginTop: 2,
  }),
  borderLine: {
    borderBottomColor: Colors.eaeaea,
    borderBottomWidth: 2,
  },
  forwardIcon: iconSize => ({
    marginTop: 2,
    marginLeft: 4,
    height: increaseIconSize(20, iconSize),
    width: increaseIconSize(20, iconSize),
  }),
  iconTxt: {flexDirection: FlexProps.DIRECTIONROW, marginLeft: 3},
  mainIconTxt: {flexDirection: FlexProps.DIRECTIONROW, paddingHorizontal: 5},
  bottomLine: {height: 10},
  bottomLineTop: {marginBottom: 80},
  onLine: {
    alignSelf: alignProps.ITEMSCENTER,
    marginRight: 10,
  },
  icon: {marginTop: 2, marginLeft: 4},
  collapseView: {marginTop: 5},
  mainView: {flex: 1, backgroundColor: Colors.INWHITE},
  subView: {marginTop: 8},
  innerView: {marginTop: 8},
  secondView: {marginTop: 12},
});
export default CustLibraryStyles;
