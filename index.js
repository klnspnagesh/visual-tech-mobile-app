/**
 * @format
 */

import {AppRegistry, PermissionsAndroid} from 'react-native';
import App from './App';
import {AppProvider} from './src/screens/AppContextLogin/LoginAppContext';
import {name as appName} from './app.json';
import 'react-native-reanimated';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {check, request, PERMISSIONS, RESULTS} from 'react-native-permissions';

// Function to request permissions
const requestPermissions = async () => {
  if (Platform.OS === 'android') {
    await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
  } else if (Platform.OS === 'ios') {
    const result = await request(PERMISSIONS.IOS.PHOTO_LIBRARY);
    console.log('Photo Library Permission:', result);

    if (result !== RESULTS.GRANTED) {
      console.warn(
        'Photo library permission denied. Some features may not work.',
      );
    }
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
