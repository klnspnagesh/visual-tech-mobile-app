import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  increaseFontSize,
} from '../../../../utils/Values';

export const CallConfirmationModalStyle = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(100, 100, 100, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalView: {
    width: '90%',
    height: 150,
    backgroundColor: Colors.white,
    borderRadius: 8,
    justifyContent: 'space-evenly',
  },
  confirmTextView: {
    height: '40%',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: fontSize => ({
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
  }),
  callButtonsView: {
    height: '40%',
    width: '90%',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'space-around',
    flexDirection: 'row',
  },
  callButtons: {
    width: '45%',
    height: 40,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    backgroundColor: Colors.blue7,
    flexDirection: 'row',
    borderRadius: 8,
    paddingHorizontal: 20,
  },
  callButtonText: fontSize => ({
    color: Colors.white,
  }),
  callIcon: {
    tintColor: Colors.white,
    width: 15,
    height: 15,
    resizeMode: 'contain',
  },
});
