import {loginAsync} from '../../services/AuthService';
import LocationService from '../../services/LocationService';
import DeviceInfo from 'react-native-device-info';
import {saveUserInLocalStorageAsync} from '../../services/LocalStorage';
import {BottomTabValues} from '../../utils/constants';
import {Platform} from 'react-native';
import { getPersistentDeviceId } from '../../utils/Values';

export const LoginValidation = async (username, password, companyId) => {
  if (
    companyId.length === 0 ||
    username.length === 0 ||
    password.length === 0
  ) {
    return false;
  } else {
    try {
      const deviceToken = Platform.OS === 'ios' ? await getPersistentDeviceId() : await DeviceInfo.getUniqueId();

      // // const location = await LocationService.getCurrentLocation();
      // const deviceName = await DeviceInfo.getDeviceName();

      // // const inpObj = {
      // //   name: deviceName,
      // //   device_id: deviceToken,
      // //   longitude: location['longitude'],
      // //   latitude: location['latitude'],
      // // };

      // const formattedName = deviceName.replace(/\s+/g, '-');


      const deviceName = Platform.OS === 'ios' ? DeviceInfo.getModel() : await DeviceInfo.getDeviceName();
      const formattedName = deviceName.replace(/\s+/g, '');


      const inpObj = {
        name: Platform.OS === 'ios' ? formattedName : deviceName,
        device_id: deviceToken,
        // longitude: location['longitude'],
        // latitude: location['latitude'],
        longitude:0,
        latitude:0,
      };
      await saveUserInLocalStorageAsync(
        inpObj.device_id,
        BottomTabValues.DeviceId,
      );

      const res = await loginAsync(username, password, companyId, inpObj);
      return res;
    } catch (error) {
      return false;
    }
  }
};

export const safeGetDeviceId = async () => {
  try {
    return await DeviceInfo.getDeviceId();
  } catch (e) {
    console.warn('Device ID fetch failed:', e.message);
    return 'unknown';
  }
};
