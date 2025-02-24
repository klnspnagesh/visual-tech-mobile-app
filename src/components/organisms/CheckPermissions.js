import {
  checkMultiple,
  request,
  requestMultiple,
  PERMISSIONS,
  RESULTS,
} from 'react-native-permissions';
import {Platform, Alert} from 'react-native';

const CheckPermissions = callback => {
  const iosPermissions = [PERMISSIONS.IOS.CAMERA, PERMISSIONS.IOS.MICROPHONE];
  const androidPermissions = [
    PERMISSIONS.ANDROID.CAMERA,
    PERMISSIONS.ANDROID.RECORD_AUDIO,
  ];
  checkMultiple(
    Platform.OS === 'ios' ? iosPermissions : androidPermissions,
  ).then(statuses => {
    const [CAMERA, AUDIO] =
      Platform.OS === 'ios' ? iosPermissions : androidPermissions;
    if (
      statuses[CAMERA] === RESULTS.UNAVAILABLE ||
      statuses[AUDIO] === RESULTS.UNAVAILABLE
    ) {
      Alert.alert('Error', 'Hardware to support video calls is not available');
    } else if (
      statuses[CAMERA] === RESULTS.BLOCKED ||
      statuses[AUDIO] === RESULTS.BLOCKED
    ) {
      Alert.alert(
        'Error',
        'Permission to access hardware was blocked, please grant manually',
        [
          {
            text: 'OK',
            onPress: () =>
              openSettings().catch(() => console.warn('cannot open settings')),
          },
        ],
      );
    } else if (
      statuses[CAMERA] === RESULTS.DENIED &&
      statuses[AUDIO] === RESULTS.DENIED
    ) {
      requestMultiple(
        Platform.OS === 'ios' ? iosPermissions : androidPermissions,
      ).then(newStatuses => {
        if (
          newStatuses[CAMERA] === RESULTS.GRANTED &&
          newStatuses[AUDIO] === RESULTS.GRANTED
        ) {
          callback && callback();
        } else {
          Alert.alert('Error', 'One of the permissions was not granted');
        }
      });
    } else if (
      statuses[CAMERA] === RESULTS.DENIED ||
      statuses[AUDIO] === RESULTS.DENIED
    ) {
      request(statuses[CAMERA] === RESULTS.DENIED ? CAMERA : AUDIO).then(
        result => {
          if (result === RESULTS.GRANTED) {
            callback && callback();
          } else {
            Alert.alert('Error', 'Permission not granted');
          }
        },
      );
    } else if (
      statuses[CAMERA] === RESULTS.GRANTED ||
      statuses[AUDIO] === RESULTS.GRANTED
    ) {
      callback && callback();
    }
  });
};

export default CheckPermissions;



export const requestPhotoLibraryPermission = async () => {
  try {
    // On iOS, request permissions for both PHOTO_LIBRARY and MEDIA_LIBRARY
    if (Platform.OS === 'ios') {
      const result = await request(PERMISSIONS.IOS.PHOTO_LIBRARY);
      const mediaResult = await request(PERMISSIONS.IOS.MEDIA_LIBRARY);

      if (result === RESULTS.GRANTED || mediaResult === RESULTS.GRANTED) {
        console.log('Permission granted to access library');
      } else {
        console.log('Permission denied to access photo library');
        Alert.alert(
          'Permission Denied',
          'You need to grant access to the photo library for this feature to work.',
          [{ text: 'OK' }]
        );
      }
    }

  } catch (error) {
    console.error('Error requesting permission: ', error);
  }
};