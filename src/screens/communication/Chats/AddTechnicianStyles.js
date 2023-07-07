import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontsFamily, FontsValues} from '../../../utils/Values';

export const AddTechnicianStyles = StyleSheet.create({
  container: {flex: 1},
  customTextStyle: {
    color: Colors.black3,
    textAlign: 'center',
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 1.2,
    fontSize: FontsValues.SMALL,
  },
  customTextView: {marginBottom: 10},
  recentCallsStyle: {flex: 1},
});
