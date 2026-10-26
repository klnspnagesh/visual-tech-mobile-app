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

export const CommunicationTypeModalStyle = StyleSheet.create({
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
    alignItems: alignProps.ITEMSCENTER,
    minHeight: 36,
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
    width: scaleIconBox(15),
    height: scaleIconBox(15),
    marginVertical: 5,
    marginRight: 5,
  }),
  comTypeStyle: fontSize => ({
    flexShrink: 1,
    color: Colors.shadow,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    paddingHorizontal: 5,
    paddingVertical: 5,
  }),
  comstatusView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    minHeight: 36,
    width: SearchDimensions.WIDTH100,
    alignSelf: alignProps.SELFCENTER,
    borderWidth: 1,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    backgroundColor: Colors.customTxInpts,
  },
});
