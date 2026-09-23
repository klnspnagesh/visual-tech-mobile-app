import {StyleSheet} from 'react-native';
import {theme} from '../../theme';
import {
  FlexProps,
  JustifyContentProps,
} from '../../utils/Values';
import { attachmentScreenBase } from '../../components/molecules/AttachmentUtils';

const MediacenterStyles = StyleSheet.create({
  ...attachmentScreenBase,
  typeText: fontSize => ({
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    color: '#000',
    paddingLeft: 5,
  }),
  borderLine: {
    borderBottomColor: '#eaeaea',
    borderBottomWidth: 2,
  },
  forwardIcon: () => ({marginTop: 2, marginLeft: 4}),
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
  subView: {marginTop: 8},
});
export default MediacenterStyles;
