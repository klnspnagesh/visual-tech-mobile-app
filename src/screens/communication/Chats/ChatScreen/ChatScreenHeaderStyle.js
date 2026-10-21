import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import {
  scaleIconBox,
} from '../../../../utils/Values';

export const ChatScreenHeaderStyle = StyleSheet.create({
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
  },
  backImg: {
    width: '10%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backImageStyle: iconSize => ({
    width: scaleIconBox(theme.iconSize.px25),
    height: scaleIconBox(theme.iconSize.px25),
    resizeMode: 'contain',
  }),
  middleView: {
    flexShrink: 1,
    height: '100%',
    paddingHorizontal: 10,
    justifyContent: 'space-evenly',
  },
  headerTxt: fontSize => ({
    color: Colors.black2,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    letterSpacing: 0.5,
  }),
  secondaryTxt: fontSize => ({
    color: Colors.gray_7,
    fontSize: theme.fontSize.xxs,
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
