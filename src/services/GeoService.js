import {PermissionsAndroid, Platform} from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import {ninePackApi} from './ApiClient';

// Geocoding goes through vtapi only, never a Google API directly.

// The route only orders stops nearest-first and checks the country, so a
// recent or network-level fix is plenty: a cached one comes back at once,
// where a fresh high-accuracy GPS fix took seconds before Maps opened.
const POSITION_TIMEOUT_MS = 3000;
const POSITION_MAX_AGE_MS = 10 * 60 * 1000;

const pickCoordinates = row => ({
  latitude: row?.latitude ?? row?.lat,
  longitude: row?.longitude ?? row?.lng,
});

// POST /geo/geocode/batch for one chunk of addresses. Resolves to
// [{ latitude, longitude } | null] in the order given.
export const geocodeAddressChunk = async addresses => {
  const response = await ninePackApi.post('/geo/geocode/batch', {addresses});
  const body = response?.data;
  const rows = Array.isArray(body) ? body : body?.results ?? body?.data ?? [];
  return addresses.map((address, i) => {
    const row = rows.find(r => r?.address === address) ?? (rows.length === addresses.length ? rows[i] : null);
    return row ? pickCoordinates(row) : null;
  });
};

// GET /geo/reverse: the 2-letter country at a point, '' when vtapi finds none.
// Other failures throw, so the caller can tell "not found" from "unknown".
export const reverseGeocodeCountry = async ({latitude, longitude}) => {
  try {
    const response = await ninePackApi.get('/geo/reverse', {params: {lat: latitude, lng: longitude}});
    const body = response?.data;
    return String(body?.country ?? body?.data?.country ?? '');
  } catch (error) {
    if (error?.response?.status === 404) return '';
    throw error;
  }
};

const hasLocationPermission = async () => {
  if (Platform.OS === 'android') {
    const granted = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
    ]);
    return (
      granted['android.permission.ACCESS_FINE_LOCATION'] === 'granted' ||
      granted['android.permission.ACCESS_COARSE_LOCATION'] === 'granted'
    );
  }
  return (await Geolocation.requestAuthorization('whenInUse')) === 'granted';
};

// The device position (a fix up to POSITION_MAX_AGE_MS old will do), or null
// when denied, unavailable or not found within POSITION_TIMEOUT_MS. Never rejects.
export const getDevicePosition = async () => {
  try {
    if (!(await hasLocationPermission())) return null;
    return await new Promise(resolve => {
      // getCurrentPosition's own timeout covers the fix; this covers a callback that never comes.
      const guard = setTimeout(() => resolve(null), POSITION_TIMEOUT_MS + 1000);
      const done = value => {
        clearTimeout(guard);
        resolve(value);
      };
      Geolocation.getCurrentPosition(
        ({coords}) => done(coords ? {latitude: coords.latitude, longitude: coords.longitude} : null),
        () => done(null),
        {enableHighAccuracy: false, timeout: POSITION_TIMEOUT_MS, maximumAge: POSITION_MAX_AGE_MS},
      );
    });
  } catch (error) {
    console.error('Device position error:', error);
    return null;
  }
};
