import {StyleSheet} from 'react-native';
import {
  FontsValues,
  FontsFamily,
  AttachmentDimensions,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';

export const CommunicationFiltersStyle = StyleSheet.create({
  container: {
    width: '90%',
    height: 50,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignSelf: 'center',
    alignItems: 'center',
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
  filterView: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    paddingHorizontal: 10,
  },
});
