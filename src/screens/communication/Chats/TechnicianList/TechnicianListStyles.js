import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import {
  scaleIconBox,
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
    minHeight: 22,
  },
  cantactTextStyle: (cantacts, fontSize) => ({
    color: Colors.black3,
    fontSize: theme.fontSize.sm,
    fontFamily: cantacts
      ? theme.fontFamily.bold
      : theme.fontFamily.regular,
    letterSpacing: 0.25,
  }),
  groupsTextStyle: (groups, fontSize) => ({
    color: Colors.black3,
    fontSize: theme.fontSize.sm,
    fontFamily: groups ? theme.fontFamily.bold : theme.fontFamily.regular,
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
    flexShrink: 1,
    color: Colors.black,
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.bold,
    letterSpacing: 1,
  }),
  addButton: iconSize => ({
    width: scaleIconBox(17),
    height: scaleIconBox(17),
  }),
  avatarStyle: iconSize => ({
    width: scaleIconBox(40),
    height: scaleIconBox(40),
  }),
  // The avatar grows with the icon setting; once it is wider than this
  // column it would sit under the name, so the column grows with it (and the
  // content column beside it shrinks). Unchanged at the default size.
  avatarView: iconSize => ({
    flexDirection: 'row',
    alignItems: 'center',
    width: '10%',
    minWidth: scaleIconBox(40) > 40 ? scaleIconBox(40) : undefined,
  }),
  secondView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '95%',
    alignItems: 'center',
    alignSelf: 'center',
    minHeight: 48,
  },
  contentView: {
    width: '90%',
    flexShrink: 1,
  },
  bottomLine: {
    width: '95%',
    height: 1,
    backgroundColor: Colors.black2,
    alignSelf: 'center',
  },
});
