import {StyleSheet} from 'react-native';
import {theme} from '../../../theme';
import {
  AttachmentDimensions,
  alignProps,
  FlexProps,
  JustifyContentProps,
  SearchDimensions,
  scaleIconBox,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {Varaitions} from '../../../utils/constants';

export const FilterStyles = StyleSheet.create({
  container: {
    width: SearchDimensions.WIDTH95,
    minHeight: 50,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignSelf: alignProps.SELFCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 8,
  },
  commtxtStyle: fontSize => ({
    color: Colors.black3,
    fontSize: theme.fontSize.xs,
    paddingLeft: 3,
    paddingRight: 8,
    fontFamily: theme.fontFamily.bold,
  }),
  txtStyle: fontSize => ({
    color: Colors.black3,
    fontSize: theme.fontSize.xs,
    letterSpacing: 0.2,
    fontFamily: theme.fontFamily.bold,
  }),
  IconStyle: iconSize => ({
    width: scaleIconBox(theme.iconSize.px22),
    height: scaleIconBox(theme.iconSize.sm),
    marginTop: 2,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  calenderIconStyle: iconSize => ({
    width: scaleIconBox(theme.iconSize.px18),
    height: scaleIconBox(theme.iconSize.px18),
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  filterIconStyle: iconSize => ({
    width: scaleIconBox(theme.iconSize.px15),
    height: scaleIconBox(theme.iconSize.px15),
    marginTop: 2,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  filterViewStatus: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    minHeight: 36,
    width:
      orientation === Varaitions.LANDSCAPE
        ? SearchDimensions.WIDTHORIENTATION
        : '32%',
    alignSelf: alignProps.SELFCENTER,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    borderWidth: 1,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    paddingHorizontal: 10,
  }),
  filterViewDate: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    minHeight: 36,
    width: '32%',
    alignSelf: alignProps.SELFCENTER,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    borderWidth: 1,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    paddingHorizontal: 10,
  },
  filterViewWono: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    minHeight: 36,
    width:
      orientation === Varaitions.LANDSCAPE
        ? SearchDimensions.WIDTHORIENTATION
        : '32%',
    alignSelf: alignProps.SELFCENTER,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    borderWidth: 1,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    paddingHorizontal: 10,
  }),
});
