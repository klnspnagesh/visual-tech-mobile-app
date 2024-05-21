import {StyleSheet} from 'react-native';
import {
  FontsFamily,
  AttachmentDimensions,
  alignProps,
  FlexProps,
  JustifyContentProps,
  SearchDimensions,
  increaseFontSize,
  FontsValues,
  increaseIconSize,
  IconSizes,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {Varaitions} from '../../../utils/constants';

export const FilterStyles = StyleSheet.create({
  container: {
    width: SearchDimensions.WIDTH95,
    height: 50,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignSelf: alignProps.SELFCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 8,
  },
  commtxtStyle: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    paddingLeft: 3,
    paddingRight: 8,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  txtStyle: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    // paddingLeft: 3,
    // paddingRight: 8,
    letterSpacing: 0.2,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  IconStyle: iconSize => ({
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    marginTop: 2,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  calenderIconStyle: iconSize => ({
    width: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    height: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  filterIconStyle: iconSize => ({
    width: increaseIconSize(IconSizes.LITTLESMALL, iconSize),
    height: increaseIconSize(IconSizes.LITTLESMALL, iconSize),
    marginTop: 2,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  filterViewStatus: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    height: 36,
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
    height: 36,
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
    height: 36,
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
