import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';
import {
  FontsValues,
  FontsFamily,
  paddingValues,
  FlexProps,
  alignProps,
  JustifyContentProps,
  IconSizes,
  increaseFontSize,
} from '../../utils/Values';

const MediacenterStyles = StyleSheet.create({
  typeText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    color: '#000',
    paddingLeft: 5,
    marginTop: 3,
  }),
  borderLine: {
    borderBottomColor: '#eaeaea',
    borderBottomWidth: 2,
  },
  forwardIcon: IconSize => ({marginTop: 2, marginLeft: 4}),

  iconTxt: {
    display: 'flex',
    flexDirection: FlexProps.DIRECTIONROW,
    jusutifyContent: JustifyContentProps.CONTENTCENTER,
    padding: 5,
  },
  mainIconTxt: {
    display: JustifyContentProps.FLEX,
    jusutifyContent: JustifyContentProps.SPACEBETWEEN,
    flexDirection: FlexProps.DIRECTIONROW,
  },

  MainIconsContainer: {
    display: 'flex',
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    flexDirection: FlexProps.DIRECTIONROW,
  },

  bottomLine: {height: 10},
  bottomLineTop: {marginBottom: 80},
  onLine: {
    alignSelf: alignProps.ITEMSCENTER,
    marginRight: 10,
  },
  icon: {marginTop: 2, marginLeft: 4},
  collapseView: {marginTop: 5},
  mainView: {flex: 1, backgroundColor: Colors.INWHITE},
  subView: {marginTop: 8, padding: 5, backgroundColor: 'red'},
  innerView: {marginTop: 8},
  secondView: {marginTop: 12},
});
export default MediacenterStyles;
