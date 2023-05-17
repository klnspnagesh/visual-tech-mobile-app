import {StyleSheet} from 'react-native';
import { FontsValues,FontsFamily } from '../../utils/Values';

const CustomerStyles = StyleSheet.create({
  header1: {
    marginTop: 50,
    fontSize: FontsValues.MEDIUM,
    marginLeft: 3,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    textAlign: 'center',
  },
  woCustNameMainView: {
    paddingHorizontal: 5,
    marginTop: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});

export default CustomerStyles;
