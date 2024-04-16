import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';

const Settingstyles = StyleSheet.create({
  settingsmodalView: {
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    flex: 1,
    width: '88%',
    height: '60%',
    padding: '5%',
    borderRadius: 10,
    overflow: 'hidden',
  },

  settingsmodalViewLandscape: {
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: '150%',
    width: '88%',
    padding: '2%',
    borderRadius: 10,
    overflow: 'hidden',
  },
});
export default Settingstyles;
