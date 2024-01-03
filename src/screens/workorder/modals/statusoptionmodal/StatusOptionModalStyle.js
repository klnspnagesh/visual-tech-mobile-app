import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {
  AttachmentDimensions,
  FontsFamily,
  FontsValues,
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.customTxInpts,
    alignItems: 'center',
    alignSelf: 'flex-end',
    borderRadius: 10,
    width: 115,
  },
  modalParent: {height: 170, justifyContent: 'space-around'},
  modalView: {
    height: 150,
    width: 110,
    alignSelf: 'flex-end',
    marginTop: 80,
    // marginRight: 5,
  },
  mainView: {width: '90%', height: 190, justifyContent: 'center'},
  container: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)'},
});
