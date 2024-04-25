import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';
import {
  FontsValues,
  FontsFamily,
  paddingValues,
  FlexProps,
  alignProps,
  increaseFontSize,
  IconSizes,
  increaseIconSize,
} from '../../utils/Values';

const LibraryStyles = StyleSheet.create({
  header1: {
    marginTop: 50,
    fontSize: FontsValues.SEMILARGE,
    marginLeft: 3,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    textAlign: alignProps.ITEMSCENTER,
  },
  typeText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    color: Colors.OOO,
    paddingLeft: 5,
  }),
  borderLine: {
    borderBottomColor: Colors.eaeaea,
    borderBottomWidth: 2,
  },
  forwardIcon: iconSize => ({
    marginTop: 2,
    marginLeft: 4,
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  forwardIconDocs: iconSize => ({
    marginTop: 2,
    marginLeft: 4,
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
  }),
  iconTxt: {
    flex: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.SPACEBETWEEN,
  },
  mainIconTxt: {flexDirection: FlexProps.DIRECTIONROW, marginTop: 6},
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
export default LibraryStyles;
