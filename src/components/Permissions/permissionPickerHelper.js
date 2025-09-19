// utils/permissionPickerHelper.js
import { Platform, Alert } from 'react-native';
import {
  PERMISSIONS,
  RESULTS,
  request,
  requestMultiple,
  openSettings,
} from 'react-native-permissions';
import { PickerTypes } from '../../utils/constants';

const showPermissionAlert = (message) => {
  Alert.alert(
    'Permission Required',
    message,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Open Settings', onPress: openSettings }
    ]
  );
};

/**
 * Requests permissions based on picker type.
 * Returns true if granted, false if denied.
 */
export const requestPickerPermission = async (type) => {
  try {
    switch (type) {
      case PickerTypes.PICKERIMAGE: {
        const cameraPermission = await request(
          Platform.OS === 'ios'
            ? PERMISSIONS.IOS.CAMERA
            : PERMISSIONS.ANDROID.CAMERA
        );
        if (cameraPermission !== RESULTS.GRANTED) {
          showPermissionAlert('Camera access is required to take a photo.');
          return false;
        }
        return true;
      }

    case PickerTypes.DOCUMENT: {
    if (Platform.OS === 'ios') {
        const photoPermission = await request(PERMISSIONS.IOS.PHOTO_LIBRARY);

        if (photoPermission === RESULTS.GRANTED || photoPermission === RESULTS.LIMITED) {
        // ✅ Proceed even if LIMITED
        // if (photoPermission === RESULTS.LIMITED) {
        //     Alert.alert(
        //     'Limited Access',
        //     'You have granted limited photo access. You can change this in Settings to allow full access if needed.',
        //     [
        //         { text: 'Continue', style: 'default' },
        //         { text: 'Open Settings', onPress: openSettings }
        //     ]
        //     );
        // }
        return true;
        }

        showPermissionAlert('Photo library access is required to pick files.');
        return false;
    } else {
        if (Platform.Version >= 33) {
        const results = await requestMultiple([
            PERMISSIONS.ANDROID.READ_MEDIA_IMAGES,
            PERMISSIONS.ANDROID.READ_MEDIA_VIDEO,
        ]);
        const allGranted = Object.values(results).every(r => r === RESULTS.GRANTED);
        if (!allGranted) {
            showPermissionAlert('Media access is required to pick files.');
            return false;
        }
        return true;
        } else {
        const storagePermission = await request(PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE);
        if (storagePermission !== RESULTS.GRANTED) {
            showPermissionAlert('Storage access is required to pick files.');
            return false;
        }
        return true;
        }
    }
    }


      case PickerTypes.PICKERAUDIO: {
        const audioPermission = await request(
          Platform.OS === 'ios'
            ? PERMISSIONS.IOS.MICROPHONE
            : PERMISSIONS.ANDROID.RECORD_AUDIO
        );
        if (audioPermission !== RESULTS.GRANTED) {
          showPermissionAlert('Microphone access is required to record audio.');
          return false;
        }
        return true;
      }

      case PickerTypes.PICKERVIDEO: {
        if (Platform.OS === 'ios') {
          const results = await requestMultiple([
            PERMISSIONS.IOS.CAMERA,
            PERMISSIONS.IOS.MICROPHONE,
          ]);
          const allGranted = Object.values(results).every(r => r === RESULTS.GRANTED);
          if (!allGranted) {
            showPermissionAlert('Camera and microphone access are required to record video.');
            return false;
          }
          return true;
        } else {
          const permissions = [PERMISSIONS.ANDROID.CAMERA, PERMISSIONS.ANDROID.RECORD_AUDIO];
          const results = await requestMultiple(permissions);
          const allGranted = Object.values(results).every(r => r === RESULTS.GRANTED);
          if (!allGranted) {
            showPermissionAlert('Camera and microphone access are required to record video.');
            return false;
          }
          return true;
        }
      }

      default:
        return false;
    }
  } catch (err) {
    console.error(err);
    return false;
  }
};
