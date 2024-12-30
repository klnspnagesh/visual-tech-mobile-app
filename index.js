// /**
//  * @format
//  */

// import {AppRegistry} from 'react-native';
// import App from './App';
// import { AppProvider } from './src/screens/AppContextLogin/LoginAppContext';
// import {name as appName} from './app.json';

// const AppWithProvider = () => (
//   <AppProvider>
//     <App />
//   </AppProvider>
// );

// AppRegistry.registerComponent(appName, () => AppWithProvider);


/**
 * @format
 */

import {AppRegistry, PermissionsAndroid} from 'react-native';
import App from './App';
import { AppProvider } from './src/screens/AppContextLogin/LoginAppContext';
import {name as appName} from './app.json';
import PushNotification, {Importance} from 'react-native-push-notification';
import {
  CHANNEL_DES,
  CHANNEL_ID,
  CHANNEL_NAME,
  CHANNEL_SOUND,
} from './src/utils/constants';
// PermissionsAndroid.request(PermissionsAndroid.READ_PHONE_STATE);
PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
PushNotification.createChannel(
  {
    channelId: CHANNEL_ID, // (required)
    channelName: CHANNEL_NAME, // (required)
    channelDescription: CHANNEL_DES, // (optional) default: undefined.
    soundName: CHANNEL_SOUND, // (optional) See `soundName` parameter of `localNotification` function
    importance: Importance.HIGH, // (optional) default: 4. Int value of the Android notification importance
    vibrate: true, // (optional) default: true. Creates the default vibration patten if true.
  },
  created => {},
);

const AppWithProvider = () => (
  <AppProvider>
    <App />
  </AppProvider>
);

AppRegistry.registerComponent(appName, () => AppWithProvider);




