import { loginAsync } from '../../services/AuthService';
import DeviceInfo from 'react-native-device-info';
import {saveUserInLocalStorageAsync} from '../../services/LocalStorage';
import {BottomTabValues} from '../../utils/constants';
import {Platform} from 'react-native';
import { getPersistentDeviceId } from '../../utils/Values';
import * as Keychain from 'react-native-keychain';
import { addTransactionInUUID } from '../../services/uuidOperations';
const FEATURE_FLAGS_SERVICE = 'ninepack_feature_flags_v1';

export const LoginValidation = async (username, password, companyId,uuidNo, traningCheck) => {
  console.log(username, password, companyId, uuidNo, traningCheck, 'LoginValidation');
  if (
    companyId.length === 0 ||
    username.length === 0 ||
    password.length === 0
  ) {
    return false;
  } else {
    try {
      const deviceToken = Platform.OS === 'ios' ? await getPersistentDeviceId() : await DeviceInfo.getUniqueId();
      // const location = await LocationService.getCurrentLocation();
      const deviceName = Platform.OS === 'ios' ? DeviceInfo.getModel() : await DeviceInfo.getDeviceName();
      const formattedName = deviceName.replace(/\s+/g, '');
  
      const inpObj = {
        name: Platform.OS === 'ios' ? formattedName : deviceName,
        device_id: deviceToken,
        longitude: 0,
        latitude: 0,
      };
      await saveUserInLocalStorageAsync(
        inpObj.device_id,
        BottomTabValues.DeviceId,
      );

      const res = await loginAsync(username, password, companyId,uuidNo, inpObj, traningCheck);
console.log(res,'ajgksdjgksdjgsdj')
      if(!res?.success) {
          return false
      }
     await Keychain.setGenericPassword(
  'feature_flags',
  JSON.stringify(res?.data?.packageAccess),
  {
    service: FEATURE_FLAGS_SERVICE,
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  }
);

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
