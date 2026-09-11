/**
 * @format
 */

import {AppRegistry, PermissionsAndroid, Platform} from 'react-native';
import App from './App';
import {AppProvider} from './src/screens/AppContextLogin/LoginAppContext';
import {name as appName} from './app.json';
import 'react-native-reanimated';
import {enableScreens} from 'react-native-screens';
import { NetworkProvider } from './src/components/atoms/useIsConnected';
import { OrientationProvider } from './src/utils/OrientationChange';
// Adopts attachment files already on disk whose DB row still points at Azure —
// a background download can finish without its JS completion callback surviving.
import { startAttachmentCacheReconciler } from './src/services/AttachmentServices';
startAttachmentCacheReconciler();
// Function to request permissions
const requestPermissions = async () => {
  if (Platform.OS === 'android') {
    await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
  } else if (Platform.OS === 'ios') {
    enableScreens(true);
  }
};

// Request permissions when the app starts
requestPermissions();

const AppWithProvider = () => (
  <AppProvider>
    <NetworkProvider>
      <OrientationProvider>
      <App />
      </OrientationProvider>
    </NetworkProvider>
  </AppProvider>
);

AppRegistry.registerComponent(appName, () => AppWithProvider);
