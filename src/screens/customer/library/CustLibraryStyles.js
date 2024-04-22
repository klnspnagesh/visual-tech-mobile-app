import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FontsValues,
  FontsFamily,
  paddingValues,
  FlexProps,
  alignProps,
  increaseIconSize,
  increaseFontSize,
} from '../../../utils/Values';

const CustLibraryStyles = StyleSheet.create({
  header1: {
    marginTop: 50,
    fontSize: FontsValues.SEMILARGE,
    marginLeft: 3,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    textAlign: alignProps.ITEMSCENTER,
  },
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
  mainIconTxt: {flexDirection: FlexProps.DIRECTIONROW},
  bottomLine: {height: 10},
  bottomLineTop: {marginBottom: 80},
  text: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: 14,
    letterSpacing: 0.9,
    color: Colors.shadow,
    paddingLeft: 35,
  },
  onLine: {
    alignSelf: alignProps.ITEMSCENTER,
    marginRight: 10,
  },
  subText: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.MEDIUM,
    color: Colors.shadow,
    paddingLeft: paddingValues.PADDING_5,
    marginTop: 1,
  },
  icon: {marginTop: 2, marginLeft: 4},
  collapseView: {marginTop: 5},
  mainView: {flex: 1, backgroundColor: Colors.INWHITE},
  subView: {marginTop: 8},
  innerView: {marginTop: 8},
  secondView: {marginTop: 12},
});
export default CustLibraryStyles;
