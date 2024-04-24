import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';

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
  actionButtonIcon: {
    width: 19,
    height: 19,
    color: Colors.white,
    resizeMode: 'contain',
    tintColor: Colors.white,
  },
});
