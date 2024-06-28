import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
  SearchDimensions,
  ChangePswdModal,
  UpdateAppModal,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';
import {Varaitions} from '../../../../utils/constants';

export const CommunicationTypeModalStyle = StyleSheet.create({
  statusIcon: {paddingVertical: 5, paddingRight: 5},
  statusText: fontSize => ({
    color: Colors.shadow,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    paddingHorizontal: 8,
    paddingVertical: 5,
  }),
  statusView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    height: 36,
    width: SearchDimensions.WIDTH100,
    alignSelf: alignProps.SELFCENTER,
    borderWidth: 1,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    backgroundColor: Colors.customTxInpts,
  },
  modalParent: {
    height: ChangePswdModal.HEIGHT100,
    justifyContent: JustifyContentProps.SPACEAROUND,
    width: SearchDimensions.WIDTH100,
  },
  modalView: orientation => ({
    height:
      orientation === Varaitions.LANDSCAPE
        ? ChangePswdModal.HEIGHT130
        : ChangePswdModal.HEIGHT50,
    width: SearchDimensions.WIDTH45,
    marginTop:
      orientation === Varaitions.LANDSCAPE
        ? UpdateAppModal.MARGNTOP20
        : UpdateAppModal.MARGNTOP4,
    alignSelf: alignProps.FLEXSTART,
  }),
  mainView: {
    width: SearchDimensions.WIDTH,
    height: ChangePswdModal.HEIGHT35,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: alignProps.SELFCENTER,
    marginTop: 5,
  },
  container: {flex: 1, backgroundColor: Colors.modalbgColor},
  filterIcon: iconSize => ({
    width: increaseIconSize(15, iconSize),
    height: increaseIconSize(15, iconSize),
    marginVertical: 5,
    marginRight: 5,
  }),
  comTypeStyle: fontSize => ({
    color: Colors.shadow,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    paddingHorizontal: 5,
    paddingVertical: 5,
  }),
  comstatusView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    height: 36,
    width: SearchDimensions.WIDTH100,
    alignSelf: alignProps.SELFCENTER,
    borderWidth: 1,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    backgroundColor: Colors.customTxInpts,
  },
});
