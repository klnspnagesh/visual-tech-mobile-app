import {StyleSheet} from 'react-native';

export const FilterStyles = StyleSheet.create({
  container: {
    width: '90%',
    height: 50,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignSelf: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  txtStyle: {
    color: '#050709',
    fontSize: 12,
    paddingLeft: 3,
    paddingRight: 8,
    fontFamily: 'Sofia Pro Bold',
  },
  IconStyle: {
    width: 16,
    height: 16,
    resizeMode: 'contain',
  },
  filterView: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: '#DCDCDC',
    borderRadius: 10,
    paddingHorizontal: 10,
  },
});
