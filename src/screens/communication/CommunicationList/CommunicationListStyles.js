import {StyleSheet} from 'react-native';
import {theme} from '../../../theme';
import Colors from '../../../utils/Colors';

export const CommunicationListStyles = StyleSheet.create({
  headerStyle: fontSize => ({
    paddingLeft: 10,
    paddingVertical: 10,
    color: Colors.details,
    fontFamily: theme.fontFamily.medium,
  }),
});
