import {StyleSheet} from 'react-native';
import {
  FontsValues,
  FontsFamily,
  AttachmentDimensions,
  alignProps,
  FlexProps,
  JustifyContentProps,
  increaseFontSize,
  increaseIconSize,
  IconSizes,
} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import {Status, Varaitions} from '../../../../utils/constants';

export const EquipmentFilterStyles = StyleSheet.create({
  container: orientation => ({
    width: '95%',
    height: 50,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent:
      orientation === Varaitions.LANDSCAPE
        ? JustifyContentProps.CONTENTCENTER
        : JustifyContentProps.SPACEEVENLY,
    alignSelf: alignProps.SELFCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 10,
  }),
  txtStyle: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    paddingLeft: 3,

    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  ViewStyle:{
 flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'
  },
  IconStyle: iconSize => ({
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    marginTop: 2,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  calenderIconStyle: {
    width: 18,
    height: 18,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  },
  filterIconStyle: {
    width: 15,
    height: 15,
    marginTop: 2,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  },
  filterViewStatus: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    height: 36,
    width: '34%',
    alignSelf: alignProps.SELFCENTER,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    borderWidth: 1,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    paddingHorizontal: 10,
  },
  filterViewDate: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    height: 36,
    width: '20%',
    alignSelf: alignProps.SELFCENTER,
    borderWidth: 1,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    paddingHorizontal: 10,
  },
  filterViewWono: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    height: 36,
    width: Status.AUTO,
    alignSelf: alignProps.SELFCENTER,
    borderWidth: 1,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    paddingHorizontal: 5,
    marginHorizontal: 2,
  },
});
