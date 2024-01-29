import {StyleSheet} from 'react-native';
import {
  FontsFamily,
  AttachmentDimensions,
  alignProps,
  FlexProps,
  JustifyContentProps,
  SearchDimensions,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {Varaitions} from '../../../utils/constants';

export const FilterStyles = StyleSheet.create({
  container: {
    width: SearchDimensions.WIDTH95,
    height: 50,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    alignSelf: alignProps.SELFCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 8,
  },
  commtxtStyle: {
    color: Colors.black3,
    fontSize: 12,
    paddingLeft: 3,
    paddingRight: 8,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  },
  txtStyle: {
    color: Colors.black3,
    fontSize: 12,
    paddingLeft: 3,
    paddingRight: 8,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  },
  IconStyle: {
    width: 22,
    height: 20,
    marginTop: 2,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  },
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
  filterViewStatus: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    height: 36,
    width:
      orientation === Varaitions.LANDSCAPE
        ? SearchDimensions.WIDTHORIENTATION
        : SearchDimensions.WIDTH34,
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
    width: SearchDimensions.WIDTH25,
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
        : '33%',
    alignSelf: alignProps.SELFCENTER,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    borderWidth: 1,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    paddingHorizontal: 10,
  }),
});
