import {StyleSheet} from 'react-native';
import {
  FontsValues,
  FontsFamily,
  AttachmentDimensions,
  alignProps,
  FlexProps,
  JustifyContentProps,
} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import {Status} from '../../../../utils/constants';

export const EquipmentFilterStyles = StyleSheet.create({
  container: {
    width: '95%',
    height: 50,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    alignSelf: alignProps.SELFCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  txtStyle: {
    color: Colors.black3,
    fontSize: FontsValues.SMALL,
    paddingLeft: 3,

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
  },
});
