import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {
  AttachmentDimensions,
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';

export const StatusOptionModalStyle = StyleSheet.create({
  statusTextIcon: iconSize => ({
    width: increaseIconSize(IconSizes.LITTLESMALL, iconSize),
    height: increaseIconSize(IconSizes.LITTLESMALL, iconSize),
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    paddingRight: 30,
  }),
  statusIcon: {
    paddingVertical: 5,
    paddingRight: 5,
  },
  statusText: fontSize => ({
    color: Colors.shadow,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    paddingHorizontal: 10,
    paddingVertical: 5,
  }),
  statusView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    height: 36,
    width: '100%',
    alignSelf: alignProps.FLEXEND,
    borderWidth: 1,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    backgroundColor: Colors.customTxInpts,
  },
  modalParent: {height: 190, justifyContent: JustifyContentProps.SPACEAROUND},
  modalView: {
    height: 150,
    width: '34%',
    alignSelf: alignProps.FLEXEND,
    marginTop: 80,
    // marginRight: 5,
  },
  mainView: {
    width: '95%',
    height: 190,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: alignProps.SELFCENTER,
  },
  container: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)'},
});
