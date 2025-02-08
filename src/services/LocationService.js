import { Alert, Linking, PermissionsAndroid, Platform, ToastAndroid } from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import appConfig from '../../app.json';
import { getUserFromStorageAsync } from './LocalStorage';
import { ACCEPT, APIMETHODS, CONTENT_TYPE, DEV_NINEPACK_URL } from '../utils/constants';
import RNFetchBlob from 'rn-fetch-blob';

const LocationService = {
  async hasPermissionIOS() {
    const openSetting = () => {
      Linking.openSettings().catch(() => {
        Alert.alert('Unable to open settings');
      });
    };

    const status = await Geolocation.requestAuthorization('whenInUse');

    if (status === 'granted') {
      return true;
    }

    if (status === 'denied') {
      Alert.alert('Location permission denied');
    }

    if (status === 'disabled') {
      Alert.alert(
        `Turn on Location Services to allow "${appConfig.displayName}" to determine your location.`,
        '',
        [
          { text: 'Go to Settings', onPress: openSetting },
          { text: "Don't Use Location", onPress: () => {} },
        ]
      );
    }

    return false;
  },

  async hasLocationPermission() {
    if (Platform.OS === 'ios') {
      return await this.hasPermissionIOS();
    }

    if (Platform.OS === 'android' && Platform.Version < 23) {
      return true;
    }

    const hasPermission = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
    );

    if (hasPermission) {
      return true;
    }

    const status = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
    );

    if (status === PermissionsAndroid.RESULTS.GRANTED) {
      return true;
    }

    if (status === PermissionsAndroid.RESULTS.DENIED) {
      ToastAndroid.show('Location permission denied by user.', ToastAndroid.LONG);
    } else if (status === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      ToastAndroid.show('Location permission revoked by user.', ToastAndroid.LONG);
    }

    return false;
  },

  async getCurrentLocation() {
    const hasPermission = await this.hasLocationPermission();

    if (!hasPermission) {
      return null;
    }
//  try {
//     const token = await getUserFromStorageAsync(TOKEN);
//     const headers = {
//       'Content-Type': CONTENT_TYPE,
//       Accept: ACCEPT,
//       Authorization: `Bearer ${token}`,
//     };
//     const url =
//       // DEV_NINEPACK_URL + `/pdf/field/mapping/workorder/${woId}/${stepId}`;
//       DEV_NINEPACK_URL +
//       `/pdf/pdfmapping_fields/${woId}/${stepId}/${woWorkflowId}/${workFlowId}`;
//     // /pdf/field/mapping/workorder/${woId}/workflowstep/${stepId}/workorder_workflow/${woWorkflowId}

//     const res = await RNFetchBlob.config({
//       trusty: true,
//     })
//       .fetch(APIMETHODS.GET, url, headers)
//       .then(resp => resp.json())
//       .then(resJson => {
//         return resJson;
//       })
//       .catch(_err => {});

//     return res.data;
//   } catch (error) {}
    const location = new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        position => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        error => {
          Alert.alert(`Code ${error.code}`, error.message);
          reject(error);
        },
        {
          accuracy: {
            android: 'high',
            ios: 'best',
          },
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
        }
      );
    });
    return location
  },
};

export default LocationService;
