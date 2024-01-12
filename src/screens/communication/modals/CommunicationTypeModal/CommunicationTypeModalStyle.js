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
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    height: 36,
    width: '100%',
    alignSelf: alignProps.SELFCENTER,
    borderWidth: 1,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    backgroundColor: Colors.customTxInpts,
  },
  modalParent: {
    height: '100%',
    justifyContent: JustifyContentProps.SPACEAROUND,
    width: '100%',
  },
  modalView:(orientation)=>({
    height: orientation === Varaitions.LANDSCAPE ? '130%'  : '50%',
    width: '45%',
    marginTop: orientation === Varaitions.LANDSCAPE ? '20%' : '4%',
    alignSelf: alignProps.FLEXSTART,
  }),
  mainView: {
    width: '97%',
    height: '35%',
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
  comTypeStyle: {
    color: Colors.shadow,
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    paddingHorizontal: 5,
    paddingVertical: 5,
  },
  comstatusView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    height: 36,
    width: '100%',
    alignSelf: alignProps.SELFCENTER,
    borderWidth: 1,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    backgroundColor: Colors.customTxInpts,
  },
});
