import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {FontsFamily, FontsValues} from '../../../../utils/Values';

export const CommunicationStatusModalStyle = StyleSheet.create({
  statusIcon: {paddingVertical: 5, paddingRight: 5},
  statusText: {
    color: Colors.shadow,
    fontSize: FontsValues.SEMIMEDIUM,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  statusView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.customTxInpts,
    alignItems: 'center',
    alignSelf: 'flex-end',
    borderRadius: 8,
    width: '100%',
  },
  modalParent: {height: '100%', justifyContent: 'space-between', width: '100%'},
  modalView: {
    height: '61%',
    width: '33%',
    alignSelf: 'flex-end',
  },
  mainView: {
    width: '97%',
    height: '40%',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  container: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)'},
  filterIcon: {
    width: 15,
    height: 15,
    marginVertical: 5,
    marginRight: 5,
  },
});
