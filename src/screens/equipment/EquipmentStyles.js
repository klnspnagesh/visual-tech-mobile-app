import {StyleSheet} from 'react-native';
import { FontsValues,FontsFamily } from '../../utils/Values';
import Colors from '../../utils/Colors';

const EquipmentStyles = StyleSheet.create({
  mainView:{flex:1,justifyContent:'center',alignItems:'center',backgroundColor:Colors.white},
  header1: {
    flex:1,
    fontSize: FontsValues.MEDIUM,
    marginLeft: 3,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    textAlign: 'center',
    backgroundColor:Colors.white,
  },
});
export default EquipmentStyles;
