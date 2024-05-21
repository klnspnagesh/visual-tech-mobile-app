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

export const CommunicationStatusModalStyle = StyleSheet.create({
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
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    backgroundColor: Colors.customTxInpts,
    alignItems: alignProps.ITEMSCENTER,
    alignSelf: alignProps.FLEXEND,
    borderRadius: 8,
    width: SearchDimensions.WIDTH100,
  },
  modalParent: {
    height: ChangePswdModal.HEIGHT100,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    width: SearchDimensions.WIDTH100,
  },
  modalView: orientation => ({
    height:
      orientation === Varaitions.LANDSCAPE
        ? ChangePswdModal.HEIGHT120
        : ChangePswdModal.HEIGHT60,
    width: SearchDimensions.WIDTH33,
    alignSelf: alignProps.FLEXEND,
    marginTop:
      orientation === Varaitions.LANDSCAPE
        ? UpdateAppModal.MARGNTOP19
        : UpdateAppModal.MARGNTOP0,
  }),
  mainView: {
    width: SearchDimensions.WIDTH,
    height: ChangePswdModal.HEIGHT40,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: alignProps.SELFCENTER,
  },
  container: {flex: 1, backgroundColor: Colors.modalbgColor},
  filterIcon: iconSize => ({
    width: increaseIconSize(15, iconSize),
    height: increaseIconSize(25, iconSize),
    marginVertical: 5,
    marginRight: 10,
  }),
});
