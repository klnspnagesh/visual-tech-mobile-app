// utils/BackButtonHandler.js
import { BackHandler } from 'react-native';

let backHandlerRef = null;

export const disableBackButton = () => {
  if (backHandlerRef) return; // already disabled
  backHandlerRef = BackHandler.addEventListener('hardwareBackPress', () => true); // block back
};

export const enableBackButton = () => {
  if (backHandlerRef) {
    backHandlerRef.remove(); // remove listener
    backHandlerRef = null;
  }
};
