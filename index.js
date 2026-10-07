/**
 * @format
 */

import './polyfills';
// Swaps react-native's Text/TextInput for the app-wide scaling wrappers.
// Must run before anything renders - see src/theme/installScaling.js.
import './src/theme/installScaling';
import {AppRegistry, Platform} from 'react-native';
import App from './App';
import {AppProvider} from './src/screens/AppContextLogin/LoginAppContext';
import {name as appName} from './app.json';
import 'react-native-reanimated';
import {enableScreens} from 'react-native-screens';
import { NetworkProvider } from './src/components/atoms/useIsConnected';
import { OrientationProvider } from './src/utils/OrientationChange';
import { startNetworkLogging } from 'react-native-network-logger';
// Adopts attachment files already on disk whose DB row still points at Azure —
// a background download can finish without its JS completion callback surviving.
import { startAttachmentCacheReconciler } from './src/services/AttachmentServices';
startAttachmentCacheReconciler();
// Function to request permissions
const requestPermissions = () => {
  if (Platform.OS === 'ios') {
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
 startNetworkLogging({
   ignoredUrls: ['http://localhost:8081/symbolicate'],
   ignoredPatterns: [/\/socket\.io\//],
 });
AppRegistry.registerComponent(appName, () => AppWithProvider);
