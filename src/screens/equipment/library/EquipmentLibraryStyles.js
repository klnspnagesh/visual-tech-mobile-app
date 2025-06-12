import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FontsValues,
  FontsFamily,
  FlexProps,
  alignProps,
  increaseFontSize,
} from '../../../utils/Values';

const EquipmentLibraryStyles = StyleSheet.create({
  typeText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    color: Colors.black,
    paddingLeft: 5,
    marginTop: 3,
  }),
  borderLine: {
    borderBottomColor: Colors.eaeaea,
    borderBottomWidth: 2,
  },
  forwardIcon: iconSize => ({
    marginTop: 2,
    marginLeft: 4,
    // height: 25,
    // width: 25,
  }),
  iconTxt: {flexDirection: FlexProps.DIRECTIONROW},
  mainIconTxt: {flexDirection: FlexProps.DIRECTIONROW, padding: 5},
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
export default EquipmentLibraryStyles;
