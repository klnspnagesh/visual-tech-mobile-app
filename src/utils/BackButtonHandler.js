// utils/BackButtonHandler.js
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

/**
 * Disable back navigation on Android & iOS
 * - Android: blocks hardware back
 * - iOS: blocks swipe gesture & header back button
 */
export const disableBackButton = (navigation) => {
  // ✅ Android hardware back
  if (!backHandlerRef) {
    backHandlerRef = BackHandler.addEventListener('hardwareBackPress', () => true);
  }

  if (Platform.OS === 'ios' && navigation) {
    // Save original gestureEnabled to restore later
    navigation._originalGestureEnabled = navigation?.options?.gestureEnabled ?? true;

    // Disable swipe gesture
    navigation.setOptions({ gestureEnabled: false });

    // Prevent header back button
    navigation._beforeRemoveListener = navigation.addListener('beforeRemove', (e) => {
      e.preventDefault();
    });
  }
};

/**
 * Re-enable back navigation
 */
export const enableBackButton = (navigation) => {
  // ✅ Android: remove hardware back block
  if (backHandlerRef) {
    backHandlerRef.remove();
    backHandlerRef = null;
  }

  if (Platform.OS === 'ios' && navigation) {
    // Remove header back prevention
    if (navigation._beforeRemoveListener) {
      navigation._beforeRemoveListener();
      navigation._beforeRemoveListener = null;
    }

    // Restore swipe gesture
    if (navigation._originalGestureEnabled !== undefined) {
      navigation.setOptions({ gestureEnabled: navigation._originalGestureEnabled });
      delete navigation._originalGestureEnabled;
    }
  }
};
