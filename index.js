/**
 * @format
 */

import {Alert, AppRegistry, PermissionsAndroid, Platform} from 'react-native';
import App from './App';
import {AppProvider} from './src/screens/AppContextLogin/LoginAppContext';
import {name as appName} from './app.json';
import 'react-native-reanimated';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {check, request, PERMISSIONS, RESULTS, openSettings} from 'react-native-permissions';
// import {requestTrackingPermission} from 'react-native-tracking-transparency';
import {enableScreens} from 'react-native-screens';
// Function to request permissions
const requestPermissions = async () => {
  if (Platform.OS === 'android') {
    await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
  } else if (Platform.OS === 'ios') {
    // Request App Tracking Transparency
    // try {
    //   const trackingStatus = await requestTrackingPermission();
    //   if (trackingStatus === 'authorized') {
    //     // Proceed with tracking logic (e.g., initialize ad SDKs)
    //   }
    // } catch (error) {
    //   console.warn('Tracking permission error:', error);
    // }

    enableScreens(true);

    // Request another iOS permission example (Photos)
  //   const result = await request(PERMISSIONS.IOS.PHOTO_LIBRARY);
  //   if (result !== RESULTS.GRANTED) {
  //       Alert.alert(
  //   'Permission Required',
  //   'Access to your photo library is needed to continue. Please enable it in Settings.',
  //   [
  //     { text: 'Cancel', style: 'cancel' },
  //     {
  //       text: 'Open Settings',
  //       onPress: () => openSettings().catch(() => {
  //         Alert.alert('Error', 'Unable to open settings');
  //       }),
  //     },
  //   ]
  // );
  //   }
  }
};

// Request permissions when the app starts
requestPermissions();

const AppWithProvider = () => (
  <AppProvider>
    <GestureHandlerRootView style={{flex: 1}}>
      <App />
    </GestureHandlerRootView>
  </AppProvider>
);

AppRegistry.registerComponent(appName, () => AppWithProvider);
