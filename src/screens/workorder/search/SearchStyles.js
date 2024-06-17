import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FlexProps, FontsFamily, alignProps} from '../../../utils/Values';
export const SearchStyles = StyleSheet.create({
  container: (width, height) => ({
    width: width,
    height: height,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 10,
    paddingHorizontal: 10,
    alignSelf: alignProps.SELFCENTER,
    borderBottomWidth: 2,
    borderBottomColor: Colors.shadowColor,
    // marginTop: 5,
  }),
  searchInput: {
    paddingLeft: 10,
    paddingEnd: 35,
    color: Colors.searchColor,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    width: '97%',
  },
});
