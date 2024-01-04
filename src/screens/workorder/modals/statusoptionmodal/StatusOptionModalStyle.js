import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {
  AttachmentDimensions,
  FlexProps,
  FontsFamily,
  FontsValues,
  alignProps,
} from '../../../../utils/Values';

export const StatusOptionModalStyle = StyleSheet.create({
  statusTextIcon: {
    width: 15,
    height: 15,
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    // paddingVertical: 5,
    paddingRight: 30,
    //  paddingLeft: 0,
  },
  statusIcon: {
    paddingVertical: 5,
    paddingRight: 5,
  },
  statusText: {
    color: Colors.shadow,
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    height: 36,
    width: '100%',
    alignSelf: alignProps.FLEXEND,
    borderWidth: 1,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    justifyContent: 'space-between',
    backgroundColor: Colors.customTxInpts,
  },
  modalParent: {height: 190, justifyContent: 'space-around'},
  modalView: {
    height: 150,
    width: '34%',
    alignSelf: 'flex-end',
    marginTop: 80,
    // marginRight: 5,
  },
  mainView: {
    width: '95%',
    height: 190,
    justifyContent: 'center',
    alignSelf: 'center',
  },
  container: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)'},
});
