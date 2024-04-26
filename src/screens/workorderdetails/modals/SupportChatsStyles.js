import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {IconSizes, increaseIconSize} from '../../../utils/Values';

export const SupportChatsStyles = StyleSheet.create({
  mrgTop: {marginTop: 17},
  mainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  headerStyle: {
    width: '95%',
    height: 50,
    flexDirection: 'row',
    alignSelf: 'center',
    justifyContent: 'space-between',
  },
  noCovStyle: fontSize => ({
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  }),
  listStyle: {
    flex: 1,
  },
  actionButtonIcon: iconSize => ({
    width: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    height: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    color: Colors.white,
    resizeMode: 'contain',
    tintColor: Colors.white,
  }),
});
