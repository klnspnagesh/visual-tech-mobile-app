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
  modalParent: {height: '100%', justifyContent: 'space-around', width: '100%'},
  modalView: {
    height: '60%',
    width: '45%',
    alignSelf: 'flex-start',
  },
  mainView: {
    width: '97%',
    height: '35%',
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
  comTypeStyle: {
    color: Colors.shadow,
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  comstatusView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.customTxInpts,
    alignItems: 'center',
    alignSelf: 'flex-end',
    borderRadius: 8,
    width: '100%',
  },
});
