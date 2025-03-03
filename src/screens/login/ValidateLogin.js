import PushNotification from 'react-native-push-notification';
import {loginAsync} from '../../services/AuthService';
import LocationService from '../../services/LocationService';
import DeviceInfo from 'react-native-device-info';
import {saveUserInLocalStorageAsync} from '../../services/LocalStorage';
import {firebase} from '@react-native-firebase/messaging';
import {Alert, Platform} from 'react-native';
import { BottomTabValues } from '../../utils/constants';

export const LoginValidation = async (username, password, companyId) => {
  console.log('entered');
 
  if (
    companyId.length === 0 ||
    username.length === 0 ||
    password.length === 0
  ) {
    return false; // Invalid input, return false
  } else {
    try {
      let inpObj = await new Promise((resolve, reject) => {
        PushNotification.configure({
          onRegister: async function (token) {
            try {
              let fcmToken = '';
              if (Platform.OS === 'ios') {
                fcmToken = await firebase.messaging().getToken();
              }
 
              const location = await LocationService.getCurrentLocation();
              console.log(location, 'linasdjkahsdakjsh');
              const deviceName = await DeviceInfo.getDeviceName();
 
              const obj = {
                name: deviceName,
                device_id: Platform.OS === 'ios' ? fcmToken : token.token,
                longitude: location['longitude'],
                latitude: location['latitude'],
              };
              await saveUserInLocalStorageAsync(
                obj.device_id,
                BottomTabValues.DeviceId,
              );
              console.log(obj, 'Final inpObj');
              resolve(obj);
            } catch (error) {
              console.log(error, 'Error fetching device details');
              reject(error);
            }
          },
          requestPermissions: true,
        });
      });
 
      console.log(inpObj, 'Before loginAsync');
 
      const res = await loginAsync(username, password, companyId, inpObj);
      return res;
    } catch (error) {
      console.log(error, 'Error during login');
      return false;
    }
  }
};

// export const LoginValidation = async (username, password, companyId) => {
//   console.log('LoginValidation', username, password, companyId);
//   let device_token = '';
//   if (
//     companyId.length === 0 ||
//     username.length === 0 ||
//     password.length === 0
//   ) {
//     return false; // Invalid input, return false
//   } else {
//     try {
//       PushNotification.configure({
//         onRegister: async function (token) {
//           try {
//             let fcmToken = '';
//             if (Platform.OS === 'ios') {
//               fcmToken = await firebase.messaging().getToken();
//             }
//             const location = await LocationService.getCurrentLocation();
//             const deviceName = await DeviceInfo.getDeviceName();
//             const inpObj = {
//               name: deviceName,
//               device_id: Platform.OS === 'ios' ? fcmToken : token.token,
//               device_detail_id: 0,
//               longitude: location['longitude'],
//               latitude: location['latitude'],
//             };
 
//             await saveUserInLocalStorageAsync(
//               Platform.OS === 'ios' ? fcmToken : token.token,
//               BottomTabValues.DeviceId,
//             );
//             device_token = Platform.OS === 'ios' ? fcmToken : token.token;
//             console.log(device_token, 'sdhfoeifjdlgh;l;ojio');
//             // const deviceToken = await getUserFromStorageAsync(
//             //   BottomTabValues.DeviceId,
//             // );
//           } catch (error) {
//             console.log(error, 'aldfjlsdkhflh9wuwer');
//           }
//         },
//       });
//       const res = await loginAsync(username, password, companyId, device_token);
 
//       return res;
//     } catch (error) {
//       return false;
//     } finally {
//     }
//   }
// };
