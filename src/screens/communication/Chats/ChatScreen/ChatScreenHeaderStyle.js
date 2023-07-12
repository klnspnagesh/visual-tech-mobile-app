import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {FontsFamily, FontsValues} from '../../../../utils/Values';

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
  backImageStyle: {
    width: 20,
    height: 20,
    resizeMode: 'contain',
  },
  middleView: {
    width: '50%',
    height: '100%',
    justifyContent: 'space-evenly',
  },
  headerTxt: {
    color: Colors.black2,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SMALL,
    letterSpacing: 0.14,
  },
  secondaryTxt: {
    color: Colors.gray_7,
    fontSize: FontsValues.VERYSMALL,
  },
  rightView: {
    width: '40%',
    height: '100%',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  callImageStyle: {},
  videocamImageStyle: {},
  ellipseImageStyle: {},
});
