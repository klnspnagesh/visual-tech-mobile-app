import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';
import { FontsValues,FontsFamily } from '../../utils/Values';

const LibraryStyles = StyleSheet.create({
  header1: {
    marginTop: 50,
    fontSize: FontsValues.SEMILARGE,
    marginLeft: 3,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    textAlign: 'center',
  },
 MainView:{
  flex:1,
  backgroundColor:Colors.white,
  justifyContent:'center',
  alignItems:'center',
 },
});
export default LibraryStyles;
