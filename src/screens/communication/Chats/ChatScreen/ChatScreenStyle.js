import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';

export const ChatScreenStyle = StyleSheet.create({
  sendImage: {width: 20, height: 20, resizeMode: 'contain'},
  sendButtonView: {
    backgroundColor: Colors.searchbgColor,
    borderRadius: 4,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    width: '100%',
    height: 40,
    paddingLeft: 12,
    color: Colors.black2,
    paddingHorizontal: 0,
  },
  textInputView: {
    width: '70%',
    minHeight: 40,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 4,
  },
  attachImage: {width: 20, height: 20, resizeMode: 'contain'},
  attachButtonView: {
    backgroundColor: Colors.searchbgColor,
    borderRadius: 4,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerView: {
    flex: 0.05,
    width: '95%',
    alignSelf: 'center',
    flexDirection: 'row',
    marginBottom: 30,
    justifyContent: 'space-around',
  },
  flatListView: {flex: 0.95, marginBottom: 10, marginTop: 10},
  container: {flex: 1, backgroundColor: Colors.white},
  BorderLine: {
    width: '100%',
    backgroundColor: Colors.blue7,
    height: 2,
    marginVertical: 5,
  },
});
