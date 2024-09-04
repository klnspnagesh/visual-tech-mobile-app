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
    // alignSelf: 'center',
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
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    resizeMode: 'contain',
  }),
  middleView: {
    // width: '50%',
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
    // width: '90%',
    height: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  callImageStyle: iconSize => ({marginRight: 5}),
  videocamImageStyle: iconSize => ({}),
  ellipseImageStyle: iconSize => ({}),
});
