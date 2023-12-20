import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {FontsFamily, FontsValues} from '../../../../utils/Values';

export const CommunicationTypeModalStyle = StyleSheet.create({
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
  modalParent: {height: 120, justifyContent: 'space-around', width: '100%'},
  modalView: {
    height: '60%',
    width: '45%',
    alignSelf: 'flex-start',
    marginTop: '20%',
  },
  mainView: {
    width: '97%',
    height: '35%',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  container: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)'},
});
