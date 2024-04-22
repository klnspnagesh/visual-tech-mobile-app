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
  header1: {
    marginTop: 50,
    fontSize: FontsValues.SEMILARGE,
    marginLeft: 3,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    textAlign: alignProps.ITEMSCENTER,
  },
  typeText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(16, fontSize),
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
  subView: {marginTop: 8, padding: 5},
  innerView: {marginTop: 8},
  secondView: {marginTop: 12},
});
export default MediacenterStyles;
