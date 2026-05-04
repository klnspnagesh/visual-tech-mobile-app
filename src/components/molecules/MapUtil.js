import { Alert, Linking, Platform } from 'react-native';
import Environment, { mapsNavigation } from '../../config/Environment';
import { ACCEPT, APIMETHODS, BEARER_VALUE, CONTENT_TYPE } from '../../utils/constants';
import { getToken } from '../../store/globalStore';
import { fetchSponsorDetails } from '../../sqlDatabase/LocalDbComponents/DbSponsor';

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
    console.log('Map open error:', error);
    Linking.openURL(`${mapsNavigation.locationUrl}${destination}`);
  }
};

export const getMapsFromLatitudeLongitude = async (lat, lon) => {
  try {
    const url = `/Maintenance/api/maps/geocode?lat=${lat}&lng=${lon}`
    const response = await fetch(
      Environment.middleWareUrl + url,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
      },
    );

    if (!response.ok) {
      throw new Error('Failed to fetch Map Data');
    }

    const resJson = await response.json();

    return resJson;
  } catch (error) {
    console.error('No Latitude and Longitude', error);
    return [];
  }
};



export const getMapsFromAddress = async (address) => {
  try {
    if (!address) return null;
    const encodedAddress = encodeURIComponent(address);
    const url = `/Maintenance/geocode/json?address=${encodedAddress}`;
    const response = await fetch(
      Environment.middleWareUrl + url,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
      }
    );
    if (!response.ok) {
      const text = await response.text();
      throw new Error('Failed to fetch address');
    }
    const resJson = await response.json();
    return resJson;
  } catch (error) {
    console.error('No address ❌', error);
    return null;
  }
};




export const openMapsFromSponsor = async (sponsor) => {
  try {
    if (!sponsor) return;

    const lat = Number(sponsor?.latitude);
    const lng = Number(sponsor?.longitude);

    const addressParts = [
      sponsor?.address,
      sponsor?.city,
      sponsor?.state,
      sponsor?.zip_code,
      sponsor?.country,
    ].filter(Boolean);

    const address = addressParts.join(', ');

    let finalLat = null;
    let finalLng = null;
    let url = '';

    // ✅ Case 1: valid lat/lng
    if (lat && lng && lat !== 0 && lng !== 0) {
      finalLat = lat;
      finalLng = lng;

      // optional logging API
      try {
        const geoData = await getMapsFromLatitudeLongitude(lat, lng);
      } catch (e) {
        console.log('Geo API failed:', e);
      }
    }

    // ✅ Case 2: fallback to address → get lat/lng
    else if (address) {
      try {
        const geoAddressData = await getMapsFromAddress(address);
        const latFromApi =
          geoAddressData?.results?.[0]?.geometry?.location?.lat ||
          geoAddressData?.latitude;

        const lngFromApi =
          geoAddressData?.results?.[0]?.geometry?.location?.lng ||
          geoAddressData?.longitude;

        if (latFromApi && lngFromApi) {
          finalLat = latFromApi;
          finalLng = lngFromApi;
        }
      } catch (e) {
        console.log('Geo Address API failed:', e);
      }
    }

    // ❌ No usable data
    if (!finalLat || !finalLng) {
      if (address) {
        // fallback → open by address directly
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
    console.log('MAP ERROR ❌', err);
    Alert.alert('Error', 'Something went wrong while opening maps');
  }
};




export const openMapsWithPriority = async ({
  workOrderData,
  customerDefaultValue,
}) => {
  try {
    let address = '';

    // ✅ 1. Work order address (highest priority)
    if (workOrderData?.address) {
      address = [
        workOrderData?.address,
        workOrderData?.city,
        workOrderData?.state,
        workOrderData?.zip_code,
        workOrderData?.country,
      ].filter(Boolean).join(', ');
    }

    // ✅ 2. Sponsor address
    if (!address) {
      const res = await fetchSponsorDetails();
      const sponsor = res?.[0];

      if (sponsor) {
        address = [
          sponsor?.address,
          sponsor?.city,
          sponsor?.state,
          sponsor?.zip_code,
          sponsor?.country,
        ].filter(Boolean).join(', ');
      }
    }

    // ✅ 3. Customer default address
    if (!address && customerDefaultValue?.address) {
      address = [
        customerDefaultValue?.address,
        customerDefaultValue?.city,
        customerDefaultValue?.state,
        customerDefaultValue?.zip_code,
        customerDefaultValue?.country,
      ].filter(Boolean).join(', ');
    }

    // ❌ No address found
    if (!address) {
      Alert.alert('No Location', 'No valid address found');
      return;
    }



    // Resolve address → lat/lng for in-app map modal
    try {
      const geoData = await getMapsFromAddress(address);
      const lat = geoData?.latitude;
      const lng = geoData?.longitude;

      if (lat && lng) {
        return { lat, lng, address };
      }
    } catch (e) {
      console.log('Geo failed:', e);
    }

    Alert.alert('No Location', 'Could not resolve coordinates for this address');
    return null;

  } catch (err) {
    console.log('MAP ERROR ❌', err);
    return null;
  }
};
