import { Linking, Platform } from 'react-native';
import { mapsNavigation } from '../../config/Environment';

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