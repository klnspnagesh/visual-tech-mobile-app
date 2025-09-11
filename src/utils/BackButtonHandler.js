// // utils/BackButtonHandler.js
// import { BackHandler } from 'react-native';

// let backHandlerRef = null;

// export const disableBackButton = () => {
//   if (backHandlerRef) return; // already disabled
//   backHandlerRef = BackHandler.addEventListener('hardwareBackPress', () => true); // block back
// };

// export const enableBackButton = () => {
//   if (backHandlerRef) {
//     backHandlerRef.remove(); // remove listener
//     backHandlerRef = null;
//   }
// };

// utils/BackButtonHandler.js
import { BackHandler, Platform } from 'react-native';
 
let backHandlerRef = null;
let navigationListenerRef = null;
 
/**
* Disable back navigation on both Android & iOS
* - Android: blocks hardware back
* - iOS: blocks swipe gesture & header back button
*/
export const disableBackButton = (navigation) => {
  // ✅ Android hardware back
  if (!backHandlerRef) {
    backHandlerRef = BackHandler.addEventListener('hardwareBackPress', () => true);
  }
 
  if (navigation) {
    // ✅ Prevent navigation (header back + swipe completion)
    if (!navigationListenerRef) {
      navigationListenerRef = navigation.addListener('beforeRemove', (e) => {
        e.preventDefault();
      });
    }
 
    // ✅ iOS-specific: disable the swipe gesture entirely
    if (Platform.OS === 'ios') {
      navigation.setOptions({ gestureEnabled: false });
    }
  }
};
 
/**
* Re-enable normal back navigation
*/
export const enableBackButton = (navigation) => {
  if (backHandlerRef) {
    backHandlerRef.remove();
    backHandlerRef = null;
  }
 
  if (navigationListenerRef && navigation) {
    navigationListenerRef(); // unsubscribe
    navigationListenerRef = null;
  }
 
  // ✅ Re-enable iOS swipe gesture
  if (navigation && Platform.OS === 'ios') {
    navigation.setOptions({ gestureEnabled: true });
  }
};