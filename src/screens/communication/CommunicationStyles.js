import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';

export const CommunicationsStyles = StyleSheet.create({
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
  noCovStyle: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listStyle: {
    flex: 1,
  },
  actionButtonIcon: {
    width: 20,
    height: 20,
    gap: 10,
    color: Colors.white,
    resizeMode: 'contain',

    tintColor: Colors.white,
  },
});
