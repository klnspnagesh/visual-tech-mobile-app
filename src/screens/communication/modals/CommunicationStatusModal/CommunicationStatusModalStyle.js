import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
} from '../../../../utils/Values';
import { Varaitions } from '../../../../utils/constants';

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
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    backgroundColor: Colors.customTxInpts,
    alignItems: alignProps.ITEMSCENTER,
    alignSelf: alignProps.FLEXEND,
    borderRadius: 8,
    width: '100%',
  },
  modalParent: {
    height: '100%',
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    width: '100%',
  },
  modalView:(orientation)=>({
    height: orientation === Varaitions.LANDSCAPE ? '120%' : '60%',
    width: '33%',
    alignSelf: alignProps.FLEXEND,
    marginTop: orientation === Varaitions.LANDSCAPE ? '19%' : '0%',
  }),
  mainView: {
    width: '97%',
    height: '40%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: alignProps.SELFCENTER,
  },
  container: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)'},
  filterIcon: {
    width: 15,
    height: 15,
    marginVertical: 5,
    marginRight: 5,
  },
});
