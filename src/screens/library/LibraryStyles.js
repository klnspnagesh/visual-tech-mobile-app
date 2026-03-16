import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';
import {
  FontsValues,
  FontsFamily,
  FlexProps,
  alignProps,
  increaseFontSize,
  IconSizes,
  increaseIconSize,
} from '../../utils/Values';

const LibraryStyles = StyleSheet.create({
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
     paddingVertical: 5, 
  },
  mainIconTxt: {flexDirection: FlexProps.DIRECTIONROW, marginTop: 6},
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
export default LibraryStyles;
