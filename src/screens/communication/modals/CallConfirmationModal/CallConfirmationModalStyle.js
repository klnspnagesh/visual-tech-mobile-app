import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';

export const CallConfirmationModalStyle = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(100, 100, 100, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalView: {
    width: '90%',
    minHeight: 150,
    backgroundColor: Colors.white,
    borderRadius: 8,
    // justifyContent: 'space-evenly',
    // space-between keeps the ModalHeader pinned to the top of the card.
    justifyContent: 'space-between',
  },
  confirmTextView: {
    minHeight: 60,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: fontSize => ({
    color: Colors.black,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
  }),
  callButtonsView: {
    minHeight: 60,
    width: '90%',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'space-around',
    flexDirection: 'row',
  },
  callButtons: {
    width: '45%',
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    backgroundColor: Colors.blue7,
    flexDirection: 'row',
    borderRadius: 8,
    paddingHorizontal: 20,
  },
  callButtonText: fontSize => ({
    flexShrink: 1,
    color: Colors.white,
  }),
  callIcon: {
    tintColor: Colors.white,
    width: 15,
    height: 15,
    resizeMode: 'contain',
  },
});
