import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';

const APP_VERSION_KEY = 'APP_VERSION';

export const checkAppUpdate = async () => {
  try {
    const storedVersion = await AsyncStorage.getItem(APP_VERSION_KEY);
    const parsed_stored_version = JSON.parse(storedVersion)
    const currentVersion = DeviceInfo.getVersion();

    console.log('isUpdated::', parsed_stored_version, 'current:', currentVersion);
    console.log('isUpdated::', typeof parsed_stored_version, 'current:', typeof currentVersion);

    // ✅ Explicit check
    if (!storedVersion) {
      return false; // first install → no update
    }

    const isUpdated = parsed_stored_version.trim() !== currentVersion.trim();

    console.log('isUpdated:', isUpdated);

    return isUpdated;
  } catch (e) {
    console.log('Version check error', e);
    return false;
  }
};