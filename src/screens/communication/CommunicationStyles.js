import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';
import {IconSizes, increaseIconSize} from '../../utils/Values';

export const CommunicationsStyles = StyleSheet.create({
  mainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  headerStyle: {
    width: '98%',
    height: 45,
    flexDirection: 'row',
    alignSelf: 'center',
    justifyContent: 'space-between',
    // alignItems: 'center',
    // backgroundColor: 'red',
  },
  noCovStyle: fontSize => ({
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  }),
  listStyle: {
    flex: 1,
    marginTop: 5,
  },
  actionButtonIcon: iconSize => ({
    width: increaseIconSize(IconSizes.VERYSMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    gap: 10,
    color: Colors.white,
    resizeMode: 'contain',

    tintColor: Colors.white,
  }),
});
