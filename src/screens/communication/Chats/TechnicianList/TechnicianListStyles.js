import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';

export const TechnicianListStyles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: 15,
  },
  headerStyle: {
    backgroundColor: Colors.searchbgColor,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    height: 22,
  },
  cantactTextStyle: (cantacts, fontSize) => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: cantacts
      ? FontsFamily.SOFIAPROBOLD
      : FontsFamily.SOFIAPROREGULAR,
    letterSpacing: 0.25,
  }),
  groupsTextStyle: (groups, fontSize) => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: groups ? FontsFamily.SOFIAPROBOLD : FontsFamily.SOFIAPROREGULAR,
    letterSpacing: 0.25,
  }),
  itemMainView: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    width: '95%',
    alignSelf: 'center',
  },
  nameStyle: fontSize => ({
    color: Colors.black,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 1,
  }),
  addButton: iconSize => ({
    width: increaseIconSize(17, iconSize),
    height: increaseIconSize(17, iconSize),
  }),
  avatarStyle: iconSize => ({
    width: increaseIconSize(40, iconSize),
    height: increaseIconSize(40, iconSize),
  }),
  avatarView: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '10%',
  },
  secondView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '95%',
    alignItems: 'center',
    alignSelf: 'center',
    height: 48,
  },
  contentView: {
    width: '90%',
  },
  bottomLine: {
    width: '95%',
    height: 1,
    backgroundColor: Colors.black2,
    alignSelf: 'center',
  },
});
