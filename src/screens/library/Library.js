import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  SafeAreaView,
  Alert,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';

const { width, height } = Dimensions.get('window');

const GOOGLE_API_KEY = 'AIzaSyCKrncwzc23WJa5P2zmhO6-bUOIGOhdeF0';

const Library = () => {
  const [showMap, setShowMap] = useState(false);

  const [region, setRegion] = useState({
    latitude: 17.385044,
    longitude: 78.486671,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });

  const [addressData, setAddressData] = useState({
    city: '',
    state: '',
    zip: '',
    latitude: '',
    longitude: '',
  });

  // 🔹 Extract city/state/zip safely
  const extractAddress = (components) => {
    let city = '';
    let state = '';
    let zip = '';

    components.forEach(c => {
      if (
        c.types.includes('locality') ||
        c.types.includes('sublocality') ||
        c.types.includes('administrative_area_level_2')
      ) {
        city = c.long_name;
      }
      if (c.types.includes('administrative_area_level_1')) {
        state = c.long_name;
      }
      if (c.types.includes('postal_code')) {
        zip = c.long_name;
      }
    });

    return { city, state, zip };
  };

  // 🔹 Fetch address
  const getAddress = async (lat, lng) => {
    try {
      const res = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_API_KEY}`
      );
      const data = await res.json();

      if (data.results.length > 0) {
        const components = data.results[0].address_components;

        const { city, state, zip } = extractAddress(components);

        setAddressData({
          city,
          state,
          zip,
          latitude: lat,
          longitude: lng,
        });
      }
    } catch (e) {
      console.log('Geocode Error:', e);
    }
  };

  // 🔹 Open map
  const handleOpenMap = useCallback(() => {
    setShowMap(true);
    getAddress(region.latitude, region.longitude);
  }, [region]);

  // 🔹 Close map
  const handleCloseMap = useCallback(() => {
    setShowMap(false);
  }, []);

  // 🔹 Drag marker
  const handleDragEnd = async (e) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;

    setRegion(prev => ({
      ...prev,
      latitude,
      longitude,
    }));

    await getAddress(latitude, longitude);
  };

  // 🔹 Save button (guaranteed data)
  const handleSave = async () => {
    let { city, state, zip } = addressData;
    let lat = region.latitude;
    let lng = region.longitude;

    // fallback if empty
    if (!city || !state || !zip) {
      try {
        const res = await fetch(
          `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_API_KEY}`
        );
        const data = await res.json();

        if (data.results.length > 0) {
          const components = data.results[0].address_components;
          const extracted = extractAddress(components);

          city = extracted.city;
          state = extracted.state;
          zip = extracted.zip;

          setAddressData({
            city,
            state,
            zip,
            latitude: lat,
            longitude: lng,
          });
        }
      } catch (e) {
        console.log('Save fallback error:', e);
      }
    }

    Alert.alert(
      'Saved Location',
      `City: ${city || 'N/A'}
State: ${state || 'N/A'}
Zip: ${zip || 'N/A'}
Lat: ${lat}
Lng: ${lng}`
    );
  };

  return (
    <SafeAreaView style={styles.container}>

      {!showMap && (
        <View style={styles.centerContent}>
          <Pressable style={styles.button} onPress={handleOpenMap}>
            <Text style={styles.buttonText}>Open Map</Text>
          </Pressable>
        </View>
      )}

      {showMap && (
        <View style={styles.mapWrapper}>

          <MapView
            style={styles.map}
            region={region}
            onRegionChangeComplete={setRegion}
          >
            <Marker
              coordinate={region}
              draggable
              onDragEnd={handleDragEnd}
            />
          </MapView>

          <Pressable style={styles.closeBtn} onPress={handleCloseMap}>
            <Text style={styles.closeText}>Close</Text>
          </Pressable>

          <View style={styles.infoBox}>
            <Text>City: {addressData.city || '-'}</Text>
            <Text>State: {addressData.state || '-'}</Text>
            <Text>Zip: {addressData.zip || '-'}</Text>
          </View>

          <Pressable style={styles.saveBtn} onPress={handleSave}>
            <Text style={styles.saveText}>Save Location</Text>
          </Pressable>

        </View>
      )}
    </SafeAreaView>
  );
};

export default Library;

const styles = StyleSheet.create({
  container: { flex: 1 },

  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  button: {
    backgroundColor: '#007AFF',
    padding: 14,
    borderRadius: 10,
  },

  buttonText: { color: '#fff' },

  mapWrapper: {
    ...StyleSheet.absoluteFillObject,
  },

  map: {
    width,
    height,
  },

  closeBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: '#000',
    padding: 8,
    borderRadius: 6,
  },

  closeText: { color: '#fff' },

  infoBox: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 10,
    elevation: 5,
  },

  saveBtn: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    backgroundColor: '#007AFF',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },

  saveText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});