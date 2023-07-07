import {StyleSheet} from 'react-native';
import Colors from '../../../../../utils/Colors';
import {FontsFamily, FontsValues} from '../../../../../utils/Values';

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
  userIconImage: {width: 20, height: 20},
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
  MsgText: (userId, item) => ({
    color: item.author === userId ? Colors.black2 : Colors.white,
    alignSelf: 'stretch',
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.12,
  }),
  userNameandDate: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  userAvatar: (userId, item) => ({
    color: item.author === userId ? Colors.black2 : Colors.white,
    marginRight: 8,
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 0.12,
  }),
  msgTime: (userId, item) => ({
    color: item.author === userId ? Colors.gray_7 : Colors.white,
    fontSize: FontsValues.VERYSMALL,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    letterSpacing: 0.12,
  }),
});
