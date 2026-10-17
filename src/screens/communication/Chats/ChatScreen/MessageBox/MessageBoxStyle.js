import {StyleSheet} from 'react-native';
import Colors from '../../../../../utils/Colors';
import {theme} from '../../../../../theme';
import {
  scaleIconBox,
} from '../../../../../utils/Values';

export const MessageBoxStyle = StyleSheet.create({
  container: {
    width: '95%',
    alignSelf: 'center',
  },
  messageContainer: (userId, item) => ({
    flexDirection: 'row',
    width: '80%',
    alignSelf: item.author === userId ? 'flex-start' : 'flex-end',
    alignItems: 'flex-start',
    marginVertical: 10,
    justifyContent: 'space-evenly',
  }),
  userIconImage: iconSize => ({
    width: scaleIconBox(theme.iconSize.sm),
    height: scaleIconBox(theme.iconSize.sm),
  }),
  messageBoxView: (userId, item) => ({
    flexShrink: 1,
    alignItems: item.author === userId ? 'flex-start' : 'flex-end',
    width: '90%',
    alignSelf: item.author === userId ? 'flex-start' : 'flex-end',
    backgroundColor:
      item.author === userId ? Colors.searchContainer : Colors.blue7,
    padding: 12,
    borderRadius: 8,
    elevation: 8,
  }),
  MsgText: (userId, item, fontSize) => ({
    color: item.author === userId ? Colors.black2 : Colors.white,
    alignSelf: 'stretch',
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: 0.12,
  }),
  userNameandDate: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginBottom: 10,
  },
  userAvatar: (userId, item, fontSize) => ({
    flexShrink: 1,
    color: item.author === userId ? Colors.black2 : Colors.white,
    marginRight: 8,
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.bold,
    letterSpacing: 0.12,
  }),
  msgTime: (userId, item, fontSize) => ({
    color: item.author === userId ? Colors.gray_7 : Colors.white,
    fontSize: theme.fontSize.xxs,
    fontFamily: theme.fontFamily.regular,
    letterSpacing: 0.12,
  }),
});
