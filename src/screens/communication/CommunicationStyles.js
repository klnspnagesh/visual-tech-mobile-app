import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import {scaleIconBox} from '../../utils/Values';

export const CommunicationsStyles = StyleSheet.create({
  mainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  headerStyle: {
    width: '98%',
    minHeight: 45,
    alignItems: 'center',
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
    marginTop: 5,
  },
  actionButtonIcon: iconSize => ({
    width: scaleIconBox(theme.iconSize.xs),
    height: scaleIconBox(theme.iconSize.sm),
    gap: 10,
    color: Colors.white,
    resizeMode: 'contain',

    tintColor: Colors.white,
  }),
});
