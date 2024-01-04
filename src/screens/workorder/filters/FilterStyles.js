import {StyleSheet} from 'react-native';
import {
  FontsValues,
  FontsFamily,
  AttachmentDimensions,
  alignProps,
  FlexProps,
  JustifyContentProps,
  SearchDimensions,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import Strings from '../../../utils/Strings';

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
  txtStyle: {
    color: Colors.black3,
    fontSize: FontsValues.SMALL,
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
    width: '25%',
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
    width: '40%',
    alignSelf: alignProps.SELFCENTER,
    borderWidth: 1,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    paddingHorizontal: 10,
  },
});
