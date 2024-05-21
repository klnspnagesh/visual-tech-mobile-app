import {StyleSheet} from 'react-native';
import Colors from '../../../../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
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
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  messageBoxView: (userId, item) => ({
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
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.12,
  }),
  userNameandDate: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  userAvatar: (userId, item, fontSize) => ({
    color: item.author === userId ? Colors.black2 : Colors.white,
    marginRight: 8,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 0.12,
  }),
  msgTime: (userId, item, fontSize) => ({
    color: item.author === userId ? Colors.gray_7 : Colors.white,
    fontSize: increaseFontSize(FontsValues.VERYSMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    letterSpacing: 0.12,
  }),
});
