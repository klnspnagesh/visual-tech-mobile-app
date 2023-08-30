import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {FontsFamily, FontsValues} from '../../../../utils/Values';

export const TopTabsStyles = StyleSheet.create({
  container: {
    width: '100%',
    height: 30,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
  },
  addbtnStyle: addMemembers => ({
    backgroundColor: addMemembers ? Colors.CHAT_TABS_BGC : Colors.white,
    borderWidth: 1,
    borderColor: addMemembers ? Colors.black3 : Colors.details,
    width: '45%',
    height: 25,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
  }),
  addtextStyle: addMemembers => ({
    color: addMemembers ? Colors.black3 : Colors.details,
    fontFamily: addMemembers
      ? FontsFamily.SOFIAPROBOLD
      : FontsFamily.SOFIAPROMEDIUM,
    fontSize: FontsValues.SMALL,
    letterSpacing: 0.25,
  }),
  recentbtnStyle: recentcalls => ({
    backgroundColor: recentcalls ? Colors.CHAT_TABS_BGC : Colors.white,
    borderWidth: 1,
    borderColor: recentcalls ? Colors.black3 : Colors.details,
    width: '45%',
    height: 25,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
  }),
  recenttextStyle: recentcalls => ({
    color: recentcalls ? Colors.black3 : Colors.details,
    fontFamily: recentcalls
      ? FontsFamily.SOFIAPROBOLD
      : FontsFamily.SOFIAPROMEDIUM,
    fontSize: FontsValues.SMALL,
    letterSpacing: 0.25,
  }),
});
