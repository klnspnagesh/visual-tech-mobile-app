import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';

const APP_VERSION_KEY = 'APP_VERSION';

export const checkAppUpdate = async () => {
  try {
    const storedVersion = await AsyncStorage.getItem(APP_VERSION_KEY);
    const parsed_stored_version = JSON.parse(storedVersion)
    const currentVersion = DeviceInfo.getVersion();

    // ✅ Explicit check
    if (!storedVersion) {
      return false; // first install → no update
    }

    const isUpdated = parsed_stored_version.trim() !== currentVersion.trim();

    return isUpdated;
  } catch (e) {
    return false;
  }
};