/**
 * @format
 */

import {AppRegistry, PermissionsAndroid} from 'react-native';
import App from './App';
import {AppProvider} from './src/screens/AppContextLogin/LoginAppContext';
import {name as appName} from './app.json';
import 'react-native-reanimated';
import {enableScreens} from "react-native-screens";
enableScreens(true);

// PermissionsAndroid.request(PermissionsAndroid.READ_PHONE_STATE);
PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);


const AppWithProvider = () => (
  <AppProvider>
    <App />
  </AppProvider>
);

AppRegistry.registerComponent(appName, () => AppWithProvider);
