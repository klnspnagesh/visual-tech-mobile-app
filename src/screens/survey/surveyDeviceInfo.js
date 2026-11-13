// The `device_info` sent with a kiosk survey response (contract limit 8 KB).
import { Dimensions, Platform } from 'react-native';
import DeviceInfo from 'react-native-device-info';

const safe = (read, fallback = null) => {
  try {
    const value = read();
    return value === undefined ? fallback : value;
  } catch {
    return fallback;
  }
};

export const getSurveyDeviceInfo = () => {
  const intl = safe(() => Intl.DateTimeFormat().resolvedOptions(), {});
  const screen = safe(() => Dimensions.get('screen'), {});
  return {
    device_type: safe(() => DeviceInfo.isTablet(), false) ? 'tablet' : 'phone',
    os: Platform.OS,
    os_version: String(safe(() => DeviceInfo.getSystemVersion(), Platform.Version) ?? ''),
    app_version: String(safe(() => DeviceInfo.getVersion(), '') ?? ''),
    timezone: intl?.timeZone || null,
    language: intl?.locale || null,
    screen: {
      width: Math.round(screen?.width || 0),
      height: Math.round(screen?.height || 0),
      scale: screen?.scale || 1,
    },
  };
};
