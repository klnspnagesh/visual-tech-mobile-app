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
import { attachmentScreenBase } from '../../components/molecules/AttachmentUtils';

const LibraryStyles = StyleSheet.create({
  ...attachmentScreenBase,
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
  subView: {marginTop: 8},
});
export default LibraryStyles;
