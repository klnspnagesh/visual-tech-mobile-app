import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';

export const BottomButtonsStyles = StyleSheet.create({
  container: {
    flex: 0.1,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  cancelbtnStyle: addMemembers => ({
    backgroundColor: Colors.black3,
    width: addMemembers ? '40%' : '90%',
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  }),
  canceltextStyle: fontSize => ({
    color: Colors.white,
    fontFamily: theme.fontFamily.bold,
    letterSpacing: 1.2,
    fontSize: theme.fontSize.sm,
  }),
  beginChatbtnStyle: {
    backgroundColor: Colors.searchbgColor,
    width: '40%',
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  beginChattextStyle: fontSize => ({
    color: Colors.black3,
    fontFamily: theme.fontFamily.bold,
    letterSpacing: 1.2,
    fontSize: theme.fontSize.sm,
  }),
});
