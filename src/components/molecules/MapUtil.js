import { Alert, Linking, Platform } from 'react-native';
import Environment, { mapsNavigation } from '../../config/Environment';
import { ACCEPT, APIMETHODS, BEARER_VALUE, CONTENT_TYPE } from '../../utils/constants';
import { getToken } from '../../store/globalStore';
import { fetchSponsorDetails } from '../../sqlDatabase/LocalDbComponents/DbSponsor';

// ─── Cache ────────────────────────────────────────────────────────────────────
// Geocode results are stable for a session — cache them to avoid redundant calls.
// 5-minute TTL covers the typical map-open → drag → save flow without stale data.
const CACHE_TTL = 5 * 60 * 1000;
const geocodeCache = new Map();   // url → { data, ts }
const pendingRequests = new Map(); // url → Promise  (deduplicates in-flight calls)

const getCached = (key) => {
  const entry = geocodeCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL) { geocodeCache.delete(key); return null; }
  return entry.data;
};

const setCached = (key, data) => geocodeCache.set(key, { data, ts: Date.now() });

// ─── Helpers ──────────────────────────────────────────────────────────────────
const buildAddress = parts => parts.filter(Boolean).join(', ');

const fetchFromMiddleware = async url => {
  const response = await fetch(Environment.middleWareUrl + url, {
    method: APIMETHODS.GET,
    headers: {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `${BEARER_VALUE} ${getToken()}`,
    },
  });
  if (!response.ok) throw new Error('Failed to fetch');
  return response.json();
};

// Wraps fetchFromMiddleware with caching + in-flight deduplication.
// If the same URL is already being fetched, callers share the same Promise.
const fetchWithCache = (url) => {
  const cached = getCached(url);
  if (cached) return Promise.resolve(cached);

  if (pendingRequests.has(url)) return pendingRequests.get(url);

  const promise = fetchFromMiddleware(url)
    .then(data => { setCached(url, data); return data; })
    .finally(() => pendingRequests.delete(url));

  pendingRequests.set(url, promise);
  return promise;
};

// ─── Exports ──────────────────────────────────────────────────────────────────
export const openMapWithDestination = async (fullAddress) => {
  if (!fullAddress) return;
  const destination = encodeURIComponent(fullAddress);
  try {
    if (Platform.OS === 'ios') {
      const googleMapsUrl = `${mapsNavigation.ios.googleMaps}${destination}&directionsmode=driving`;
      const appleMapsUrl = `${mapsNavigation.ios.appleMaps}${destination}&dirflg=d`;
      const canOpenGoogle = await Linking.canOpenURL(googleMapsUrl);
      await Linking.openURL(canOpenGoogle ? googleMapsUrl : appleMapsUrl);
    } else {
      const geoUrl = `${mapsNavigation.android.geoApp}${destination}`;
      const webFallback = `${mapsNavigation.android.webFallback}${destination}&travelmode=driving`;
      const supported = await Linking.canOpenURL(geoUrl);
      await Linking.openURL(supported ? geoUrl : webFallback);
    }
  } catch (error) {
    console.error('Map open error:', error);
    Linking.openURL(`${mapsNavigation.locationUrl}${destination}`);
  }
};

export const getMapsFromLatitudeLongitude = async (lat, lon) => {
  try {
    return await fetchWithCache(`/Maintenance/api/maps/geocode?lat=${lat}&lng=${lon}`);
  } catch (error) {
    console.error('No Latitude and Longitude', error);
    return [];
  }
};

export const getMapsFromAddress = async (address) => {
  try {
    if (!address) return null;
    return await fetchWithCache(`/Maintenance/geocode/json?address=${encodeURIComponent(address)}`);
  } catch (error) {
    console.error('No address', error);
    return null;
  }
};

export const openMapsFromSponsor = async (sponsor) => {
  try {
    if (!sponsor) return;

    const lat = Number(sponsor?.latitude);
    const lng = Number(sponsor?.longitude);
    const address = buildAddress([
      sponsor?.address, sponsor?.city, sponsor?.state, sponsor?.zip_code, sponsor?.country,
    ]);

    let finalLat = null;
    let finalLng = null;
    let url = '';

    // Number(null/undefined/"") → 0 or NaN, both falsy — no need for explicit !== 0 check
    if (lat && lng) {
      finalLat = lat;
      finalLng = lng;
      try { await getMapsFromLatitudeLongitude(lat, lng); } catch (e) { console.error('Geo API failed:', e); }
    } else if (address) {
      try {
        const geoAddressData = await getMapsFromAddress(address);
        const latFromApi = geoAddressData?.results?.[0]?.geometry?.location?.lat ?? geoAddressData?.latitude;
        const lngFromApi = geoAddressData?.results?.[0]?.geometry?.location?.lng ?? geoAddressData?.longitude;
        if (latFromApi && lngFromApi) {
          finalLat = latFromApi;
          finalLng = lngFromApi;
        }
      } catch (e) {
        console.error('Geo Address API failed:', e);
      }
    }

    if (!finalLat || !finalLng) {
      if (address) {
        url = `https://www.google.com/maps?q=${encodeURIComponent(address)}`;
      } else {
        Alert.alert('No Location', 'No valid location data available');
        return;
      }
    } else {
      url = `https://www.google.com/maps?q=${finalLat},${finalLng}`;
    }

    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    } else {
      Alert.alert('Error', 'Unable to open maps');
    }
  } catch (err) {
    console.error('MAP ERROR', err);
    Alert.alert('Error', 'Something went wrong while opening maps');
  }
};

export const openMapsWithPriority = async ({ workOrderData, customerDefaultValue }) => {
  try {
    let address = '';

    if (workOrderData?.address) {
      address = buildAddress([
        workOrderData?.address, workOrderData?.city, workOrderData?.state,
        workOrderData?.zip_code, workOrderData?.country,
      ]);
    }

    if (!address) {
      const sponsor = await fetchSponsorDetails();
      if (sponsor) {
        address = buildAddress([
          sponsor?.address, sponsor?.city, sponsor?.state, sponsor?.zip_code, sponsor?.country,
        ]);
      }
    }

    if (!address && customerDefaultValue?.address) {
      address = buildAddress([
        customerDefaultValue?.address, customerDefaultValue?.city, customerDefaultValue?.state,
        customerDefaultValue?.zip_code, customerDefaultValue?.country,
      ]);
    }

    if (!address) {
      Alert.alert('No Location', 'No valid address found');
      return;
    }

    try {
      const geoData = await getMapsFromAddress(address);
      const lat = geoData?.latitude;
      const lng = geoData?.longitude;
      if (lat && lng) return { lat, lng, address };
    } catch (e) {
      console.error('Geo failed:', e);
    }

    Alert.alert('No Location', 'Could not resolve coordinates for this address');
    return null;
  } catch (err) {
    console.error('MAP ERROR', err);
    return null;
  }
};
