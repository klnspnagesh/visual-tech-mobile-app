import {StyleSheet} from 'react-native';
import {
  AttachmentDimensions,
  JustifyContentProps,
  alignProps,
  FlexProps,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';

export const CommunicationFiltersStyle = StyleSheet.create({
  container: {
    width: '97%',
    minHeight: 50,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignSelf: alignProps.SELFCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  iconStyle3: {
    width: 18,
    height: 18,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  },
  IconStyle: {
    width: 15,
    height: 15,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  },
  IconStyle2: {
    width: 24,
    height: 24,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  },
  ctype_filterView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    minHeight: 36,
    width: '45%',
    alignSelf: alignProps.SELFCENTER,
    borderWidth: 1,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    paddingHorizontal: 8,
  },
  cstatus_filterView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    minHeight: 36,
    width: '33%',
    alignSelf: alignProps.SELFCENTER,
    borderWidth: 1,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    paddingHorizontal: 8,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  cdate_filterView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    minHeight: 36,
    width: '20%',
    alignSelf: alignProps.SELFCENTER,
    borderWidth: 1,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    paddingHorizontal: 8,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  // Lets the label wrap inside its fixed-width chip at large text.
  filterText: {flexShrink: 1},
});
