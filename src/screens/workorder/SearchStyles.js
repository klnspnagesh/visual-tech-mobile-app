import {StyleSheet} from 'react-native';

export const SearchStyles = StyleSheet.create({
  container: (width, height) => ({
    width: width,
    height: height,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E9EBEC',
    borderRadius: 10,
    paddingHorizontal: 10,
    alignSelf: 'center',
  }),
  searchInput: {
    paddingLeft: 10,
    color: '#37393C',
    fontFamily: 'Sofia Pro Bold',
  },
});
