import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import { FontsFamily } from '../../../utils/Values';
export const SearchStyles = StyleSheet.create({
  container: (width, height) => ({
    width: width,
    height: height,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.searchbgColor,
    borderRadius: 10,
    paddingHorizontal: 10,
    alignSelf: 'center',
    borderBottomWidth:2,
    borderBottomColor:Colors.shadowColor,
  }),
  searchInput: {
    paddingLeft: 10,
    color:Colors.searchColor,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  },
});
