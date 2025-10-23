import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';

export const ChatScreenHeaderStyle = StyleSheet.create({
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 40,
  },
  backImg: {
    width: '10%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backImageStyle: iconSize => ({
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    height: increaseIconSize(IconSizes.LARGE, iconSize),
    resizeMode: 'contain',
  }),
  middleView: {
    height: '100%',
    paddingHorizontal: 10,
    justifyContent: 'space-evenly',
  },
  headerTxt: fontSize => ({
    color: Colors.black2,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.5,
  }),
  secondaryTxt: fontSize => ({
    color: Colors.gray_7,
    fontSize: increaseFontSize(FontsValues.VERYSMALL, fontSize),
  }),
  rightView: {
    flex: 1,
    height: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  callImageStyle: iconSize => ({marginRight: 5}),
  videocamImageStyle: iconSize => ({}),
  ellipseImageStyle: iconSize => ({}),
});
