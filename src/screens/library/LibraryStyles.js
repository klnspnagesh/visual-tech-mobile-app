import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import {
  FlexProps,
  alignProps,
  scaleIconBox,
} from '../../utils/Values';
import { attachmentScreenBase } from '../../components/molecules/AttachmentUtils';

const LibraryStyles = StyleSheet.create({
  ...attachmentScreenBase,
  typeText: fontSize => ({
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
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
    height: scaleIconBox(theme.iconSize.sm),
    width: scaleIconBox(theme.iconSize.sm),
  }),
  forwardIconDocs: iconSize => ({
    marginTop: 2,
    marginLeft: 4,
    height: scaleIconBox(theme.iconSize.px22),
    width: scaleIconBox(theme.iconSize.px22),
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
