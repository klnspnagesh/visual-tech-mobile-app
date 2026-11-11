import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {FlexProps, alignProps} from '../../../utils/Values';
export const SearchStyles = StyleSheet.create({
  // OLD: container: (width, height) => ({
  container: width => ({
    width: width,
    // A floor, not a fixed size: the input grows with the text size setting.
    // OLD: minHeight: height, - each screen passed its own (35/41/42), so
    // search bars differed across the app. One height everywhere now; the
    // floor includes the border, whatever its width.
    minHeight: theme.control.height.md,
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
    // Fills the bar's height (the whole bar is tappable) without Android's
    // default TextInput padding making it taller than the bar.
    alignSelf: 'stretch',
    paddingVertical: 0,
    textAlignVertical: 'center',
    // Android adds font padding above the glyphs, which sits the text visibly
    // below the bar's middle. iOS has none and ignores this.
    includeFontPadding: false,
    paddingEnd: 8,
    color: Colors.searchColor,
    fontFamily: theme.fontFamily.bold,
  },
});
