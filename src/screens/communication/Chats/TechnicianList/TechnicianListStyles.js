import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {FontsFamily, FontsValues} from '../../../../utils/Values';

export const TechnicianListStyles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: 5,
  },
  headerStyle: {
    backgroundColor: Colors.searchbgColor,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    height: 22,
  },
  cantactTextStyle: cantacts => ({
    color: Colors.black3,
    fontSize: FontsValues.SMALL,
    fontFamily: cantacts
      ? FontsFamily.SOFIAPROBOLD
      : FontsFamily.SOFIAPROREGULAR,
    letterSpacing: 0.25,
  }),
  groupsTextStyle: groups => ({
    color: Colors.black3,
    fontSize: FontsValues.SMALL,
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
  nameStyle: {
    color: Colors.black,
    fontSize: FontsValues.SEMIMEDIUM,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 1,
  },
  addButton: {
    width: 17,
    height: 17,
  },
  avatarStyle: {
    width: 40,
    height: 40,
  },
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
