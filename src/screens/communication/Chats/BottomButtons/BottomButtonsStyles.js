import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {FontsFamily, FontsValues} from '../../../../utils/Values';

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
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  }),
  canceltextStyle: {
    color: Colors.white,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 1.2,
    fontSize: FontsValues.SMALL,
  },
  beginChatbtnStyle: {
    backgroundColor: Colors.searchbgColor,
    width: '40%',
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  beginChattextStyle: {
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 1.2,
    fontSize: FontsValues.SMALL,
  },
});
