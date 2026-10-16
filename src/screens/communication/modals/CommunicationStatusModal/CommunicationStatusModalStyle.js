import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import {
  FlexProps,
  JustifyContentProps,
  alignProps,
  SearchDimensions,
  ChangePswdModal,
  UpdateAppModal,
  scaleIconBox,
} from '../../../../utils/Values';
import {Varaitions} from '../../../../utils/constants';

export const CommunicationStatusModalStyle = StyleSheet.create({
  statusIcon: {paddingVertical: 5, paddingRight: 5},
  statusText: fontSize => ({
    flexShrink: 1,
    color: Colors.shadow,
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.medium,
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
    // flexGrow (not height 100%) so the list can push the minHeight box taller at large text.
    flexGrow: 1,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    width: SearchDimensions.WIDTH100,
  },
  modalView: orientation => ({
    minHeight:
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
    minHeight: ChangePswdModal.HEIGHT40,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: alignProps.SELFCENTER,
  },
  container: {flex: 1, backgroundColor: Colors.modalbgColor},
  filterIcon: iconSize => ({
    width: scaleIconBox(15),
    height: scaleIconBox(25),
    marginVertical: 5,
    marginRight: 10,
  }),
});
