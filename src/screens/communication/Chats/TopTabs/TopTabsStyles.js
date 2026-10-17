import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import {
  FlexProps,
  JustifyContentProps,
  alignProps,
} from '../../../../utils/Values';

export const TopTabsStyles = StyleSheet.create({
  container: {
    width: '100%',
    minHeight: 30,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    alignItems: alignProps.FLEXEND,
  },
  addbtnStyle: addMemembers => ({
    backgroundColor: addMemembers ? Colors.CHAT_TABS_BGC : Colors.white,
    borderWidth: 1,
    borderColor: addMemembers ? Colors.black3 : Colors.details,
    width: '45%',
    minHeight: 25,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 16,
  }),
  addtextStyle: (addMemembers, fontSize) => ({
    color: addMemembers ? Colors.black3 : Colors.details,
    fontFamily: addMemembers
      ? theme.fontFamily.bold
      : theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    letterSpacing: 0.25,
  }),
  recentbtnStyle: recentcalls => ({
    backgroundColor: recentcalls ? Colors.CHAT_TABS_BGC : Colors.white,
    borderWidth: 1,
    borderColor: recentcalls ? Colors.black3 : Colors.details,
    width: '45%',
    minHeight: 25,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 16,
  }),
  recenttextStyle: (recentcalls, fontSize) => ({
    color: recentcalls ? Colors.black3 : Colors.details,
    fontFamily: recentcalls
      ? theme.fontFamily.bold
      : theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    letterSpacing: 0.25,
  }),
});
