import {StyleSheet} from 'react-native';

export const StatusOptionModalStyle = StyleSheet.create({
  statusIcon: {paddingVertical: 5, paddingRight: 5},
  statusText: {
    color: '#050709',
    fontSize: 12,
    fontFamily:'Sofia Pro Bold',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    alignItems: 'center',
    alignSelf: 'flex-end',
    borderRadius: 8,
  },
  modalParent: {height: 150, justifyContent: 'space-around'},
  modalView: {height: 150, width: 110, alignSelf: 'flex-end', marginTop: 140},
  mainView: {width: '90%', height: 190, justifyContent: 'center'},
  container: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)'},
});
