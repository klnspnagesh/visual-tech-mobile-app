import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontsFamily, FontsValues} from '../../../utils/Values';

export const AddTechnicianStyles = StyleSheet.create({
  container: {flex: 1, backgroundColor: Colors.white},
  customTextStyle: {
    color: Colors.black3,
    textAlign: 'center',
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 1.2,
    fontSize: FontsValues.SMALL,
  },
  customTextView: {
    height: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentCallsStyle: {flex: 1},
});
