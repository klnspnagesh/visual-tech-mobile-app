import {StyleSheet} from 'react-native';
import {
  FontsValues,
  FontsFamily,
  AttachmentDimensions,
  JustifyContentProps,
  alignProps,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';

export const CommunicationFiltersStyle = StyleSheet.create({
  container: {
    width: '97%',
    height: 50,
    flexDirection: 'row',
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignSelf: alignProps.SELFCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 8,
  },
  txtStyle: {
    color: Colors.black3,
    fontSize: FontsValues.SEMISMALL,
    paddingLeft: 3,
    paddingRight: 8,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  },
  IconStyle: {
    width: 16,
    height: 16,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  },
  ctype_filterView: {
    flexDirection: 'row',
    alignItems: alignProps.ITEMSCENTER,
    height: 36,
    width: '45%',
    alignSelf: alignProps.SELFCENTER,
    borderWidth: 1,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    paddingHorizontal: 8,
  },
  cstatus_filterView: {
    flexDirection: 'row',
    alignItems: alignProps.ITEMSCENTER,
    height: 36,
    width: '33%',
    alignSelf: alignProps.SELFCENTER,
    borderWidth: 1,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    paddingHorizontal: 8,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  cdate_filterView: {
    flexDirection: 'row',
    alignItems: alignProps.ITEMSCENTER,
    height: 36,
    width: '20%',
    alignSelf: alignProps.SELFCENTER,
    borderWidth: 1,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    paddingHorizontal: 8,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
});
