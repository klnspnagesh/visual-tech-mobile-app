/**
 * @format
 */

import {AppRegistry, PermissionsAndroid, Platform} from 'react-native';
import App from './App';
import {AppProvider} from './src/screens/AppContextLogin/LoginAppContext';
import {name as appName} from './app.json';
import {
  CHANNEL_DES,
  CHANNEL_ID,
  CHANNEL_NAME,
  CHANNEL_SOUND,
} from './src/utils/constants';
import 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

// PermissionsAndroid.request(PermissionsAndroid.READ_PHONE_STATE);
PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);


const AppWithProvider = () => (
  <AppProvider>
        <GestureHandlerRootView style={{flex: 1}}>

    <App />
    </GestureHandlerRootView>
  </AppProvider>
);

AppRegistry.registerComponent(appName, () => AppWithProvider);
