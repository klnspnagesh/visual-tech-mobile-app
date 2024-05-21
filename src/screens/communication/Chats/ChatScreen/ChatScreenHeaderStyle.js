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
    alignSelf: 'center',
    height: 50,
  },
  backImg: {
    width: '10%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backImageStyle: iconSize => ({
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    resizeMode: 'contain',
  }),
  middleView: {
    width: '50%',
    height: '100%',
    justifyContent: 'space-evenly',
  },
  headerTxt: fontSize => ({
    color: Colors.black2,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.14,
  }),
  secondaryTxt: fontSize => ({
    color: Colors.gray_7,
    fontSize: increaseFontSize(FontsValues.VERYSMALL, fontSize),
  }),
  rightView: {
    width: '40%',
    height: '100%',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  callImageStyle: iconSize => ({}),
  videocamImageStyle: iconSize => ({}),
  ellipseImageStyle: iconSize => ({}),
});
