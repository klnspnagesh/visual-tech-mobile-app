import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {FlexProps, alignProps} from '../../../utils/Values';
export const SearchStyles = StyleSheet.create({
  container: (width, height) => ({
    width: width,
    // A floor, not a fixed size: the input grows with the text size setting.
    minHeight: height,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 10,
    paddingHorizontal: 10,
    alignSelf: alignProps.SELFCENTER,
    borderBottomWidth: 2,
    borderBottomColor: Colors.shadowColor,
  }),
  searchInput: {
    flex: 1,
    paddingEnd: 8,
    color: Colors.searchColor,
    fontFamily: theme.fontFamily.bold,
  },
});
