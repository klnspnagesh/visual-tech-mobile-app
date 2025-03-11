import {loginAsync} from '../../services/AuthService';
import LocationService from '../../services/LocationService';
import DeviceInfo from 'react-native-device-info';
import {saveUserInLocalStorageAsync} from '../../services/LocalStorage';
import {firebase} from '@react-native-firebase/messaging';
import {Alert, Platform} from 'react-native';
import {BottomTabValues} from '../../utils/constants';

export const LoginValidation = async (username, password, companyId) => {
  if (
    companyId.length === 0 ||
    username.length === 0 ||
    password.length === 0
  ) {
    return false;
  } else {
    try {
      // let fcmToken = await firebase.messaging().getToken();
      const deviceToken = await DeviceInfo.getUniqueId();
      const location = await LocationService.getCurrentLocation();
      const deviceName = await DeviceInfo.getDeviceName();

      const inpObj = {
        name: deviceName,
        device_id: deviceToken,
        longitude: location['longitude'],
        latitude: location['latitude'],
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
