import React, { useState, useEffect, useRef } from 'react';
import { Modal, View, TouchableOpacity, Text, StyleSheet, Alert, ActivityIndicator, TextInput, Platform, PermissionsAndroid, Keyboard } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker } from 'react-native-maps';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Geolocation from 'react-native-geolocation-service';
import { getMapsFromLatitudeLongitude, getMapsFromAddress } from './MapUtil';
import { scale } from '../../utils/Responsive';
import { FontsFamily, FontsValues } from '../../utils/Values';

const MAP_TYPES = [
  { label: 'Standard', value: 'standard' },
  { label: 'Satellite', value: 'satellite' },
  { label: 'Terrain', value: 'terrain' },
];


const MapModal = ({ visible, onClose, location, onMapSave }) => {
  const insets = useSafeAreaInsets();
  const [saving, setSaving] = useState(false);
  const [markerPos, setMarkerPos] = useState(null);
  const [initialRegion, setInitialRegion] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [searching, setSearching] = useState(false);
  const [mapType, setMapType] = useState('standard');
  const [locating, setLocating] = useState(false);
  const [showMarker, setShowMarker] = useState(true);
  const [isCurrentLocation, setIsCurrentLocation] = useState(false);

  const markerPosRef = useRef(null);
  const mapRef = useRef(null);

  useEffect(() => {
    if (location?.lat && location?.lng) {
      const pos = { latitude: location.lat, longitude: location.lng };
      markerPosRef.current = pos;
      setMarkerPos(pos);
      setInitialRegion({
        latitude: location.lat,
        longitude: location.lng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
      if (location.address) {
        setSearchText(location.address);
      }
    }
  }, [location]);

  const updateMarkerPos = (coordinate) => {
    markerPosRef.current = coordinate;
    setMarkerPos(coordinate);
  };

const handleMapPress = (e) => {
  setShowMarker(true);
  setIsCurrentLocation(false);
  updateMarkerPos(e.nativeEvent.coordinate);
};
  const handleMarkerDragEnd = (e) => updateMarkerPos(e.nativeEvent.coordinate);

  const handleSearch = async () => {
    if (!searchText.trim()) return;
    Keyboard.dismiss();
    setSearching(true);
    try {
      const geoData = await getMapsFromAddress(searchText.trim());
      const lat = geoData?.results?.[0]?.geometry?.location?.lat ?? geoData?.latitude;
      const lng = geoData?.results?.[0]?.geometry?.location?.lng ?? geoData?.longitude;

      if (!lat || !lng) { Alert.alert('Not Found', 'Could not find that address.'); return; }

      const newPos = { latitude: lat, longitude: lng };
      setShowMarker(true);
      setIsCurrentLocation(false);
      updateMarkerPos(newPos);
      mapRef.current?.animateToRegion({ ...newPos, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 600);
    } catch {
      Alert.alert('Error', 'Failed to search for address.');
    } finally {
      setSearching(false);
    }
  };





const handleCurrentLocation = async () => {
  if (locating) return;
  setLocating(true);
    setShowMarker(false);

  try {
    let hasPermission = false;

    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      ]);

      hasPermission =
        granted['android.permission.ACCESS_FINE_LOCATION'] === 'granted' ||
        granted['android.permission.ACCESS_COARSE_LOCATION'] === 'granted';
    } else {
      const auth = await Geolocation.requestAuthorization('whenInUse');
      hasPermission = auth === 'granted';
    }

    if (!hasPermission) {
      Alert.alert('Permission Denied');
      setLocating(false);
      return;
    }

    const onSuccess = (position) => {
      if (!position?.coords) {
        setLocating(false);
        Alert.alert('Failed to get location');
        return;
      }

      const { latitude, longitude } = position.coords;

      if (latitude == null || longitude == null) {
        setLocating(false);
        Alert.alert('Invalid coordinates');
        return;
      }

        const newPos = { latitude, longitude };

        updateMarkerPos(newPos);
      setShowMarker(true);
      setIsCurrentLocation(true);

      if (mapRef.current && typeof mapRef.current.animateToRegion === 'function') {
        mapRef.current.animateToRegion({ ...newPos, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 500);
      }

      setLocating(false);
    };

    const onError = (error) => {
      // TIMEOUT error code is 3 — retry once with low accuracy as fallback
      if (error.code === 3) {
        Geolocation.getCurrentPosition(
          onSuccess,
          () => {
            setLocating(false);
            Alert.alert('Location Unavailable', 'Could not determine your location. Please check GPS/network and try again.');
          },
          { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 }
        );
      } else {
        setLocating(false);
        Alert.alert('Error', error.message || 'Location error');
      }
    };

    Geolocation.getCurrentPosition(
      onSuccess,
      onError,
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 30000,
      }
    );
  } catch (e) {
    setLocating(false);
    Alert.alert('Error', 'Something went wrong');
  }
};
  const handleSave = async () => {
    const pos = markerPosRef.current;
    if (!pos) return;
    setSaving(true);
    try {
      const geoData = await getMapsFromLatitudeLongitude(pos.latitude, pos.longitude);
      let city = '', state = '', zip = '', address = '', country = '';
      const components = geoData?.results?.[0]?.address_components;
      if (components?.length) {
        const get = (type) => components.find(c => c.types?.includes(type))?.long_name || '';
        city = get('locality') || get('sublocality') || get('administrative_area_level_2');
        state = get('administrative_area_level_1');
        zip = get('postal_code');
        country = get('country');
        address = `${get('street_number')} ${get('route')}`.trim() || geoData?.results?.[0]?.formatted_address || '';
      } else {
        city = geoData?.city || geoData?.municipality || '';
        state = geoData?.state || geoData?.region || '';
        zip = geoData?.zip_code || geoData?.postal_code || geoData?.zip || '';
        country = geoData?.country || '';
        address = geoData?.address || '';
      }

      // Sanity-check: geocode lat/lng in response must be close to the saved marker position.
      // If the backend returns coordinates far from the marker, the result is unreliable
      // (e.g. server defaulting to its own IP location).
      const geoLat = geoData?.results?.[0]?.geometry?.location?.lat ?? geoData?.latitude;
      const geoLng = geoData?.results?.[0]?.geometry?.location?.lng ?? geoData?.longitude;
      const latDiff = geoLat != null ? Math.abs(geoLat - pos.latitude) : null;
      const lngDiff = geoLng != null ? Math.abs(geoLng - pos.longitude) : null;
      const isMismatch = latDiff != null && lngDiff != null && (latDiff > 1 || lngDiff > 1);

      if (isMismatch) {
        console.warn('Geocode response coordinates do not match marker position — skipping address fields', { pos, geoLat, geoLng });
        if (onMapSave) onMapSave({ city: '', state: '', zip: '', address: '', country: '', latitude: pos.latitude, longitude: pos.longitude });
      } else {
        if (onMapSave) onMapSave({ city, state, zip, address, country, latitude: pos.latitude, longitude: pos.longitude });
      }
    } catch (err) {
      console.error('Save error:', err);
      Alert.alert('Error', 'Failed to retrieve location details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={{ flex: 1 }}>


          <>
            {initialRegion && markerPos ? (
   <MapView
  ref={mapRef}
  key={`${initialRegion.latitude}-${initialRegion.longitude}`}
  style={{ flex: 1 }}
  initialRegion={initialRegion}
  mapType={mapType}
  onPress={handleMapPress}
  showsUserLocation={false}
  showsMyLocationButton={false}
>
            {showMarker && (
  <Marker
    coordinate={markerPos}
    draggable
    onDragEnd={handleMarkerDragEnd}
    anchor={isCurrentLocation ? { x: 0.5, y: 0.5 } : { x: 0.5, y: 1 }}
  >
    {isCurrentLocation && (
      <View style={styles.blueDotOuter}>
        <View style={styles.blueDotInner} />
      </View>
    )}
  </Marker>
)}
              </MapView>
            ) : null}

            <View style={[styles.searchContainer, { top: insets.top + 56 }]}>
              <TextInput
                style={styles.searchInput}
                placeholder="Search address..."
                placeholderTextColor="#999"
                value={searchText}
                onChangeText={setSearchText}
                onSubmitEditing={handleSearch}
                returnKeyType="search"
              />
              <TouchableOpacity style={styles.searchBtn} onPress={handleSearch} disabled={searching}>
                {searching
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={styles.searchBtnTxt}>Go</Text>}
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={[styles.closeBtn, { top: insets.top + 0 }]} onPress={onClose}>
              <Text style={styles.closeTxt}>✕</Text>
            </TouchableOpacity>

            <View style={[styles.mapTypeContainer, { top: insets.top + 5 }]}>
              {MAP_TYPES.map((type) => (
                <TouchableOpacity
                  key={type.value}
                  style={[styles.mapTypeBtn, mapType === type.value && styles.mapTypeBtnActive]}
                  onPress={() => setMapType(type.value)}
                >
                  <Text style={[styles.mapTypeTxt, mapType === type.value && styles.mapTypeTxtActive]}>
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.currentLocationBtn} onPress={handleCurrentLocation} disabled={locating}>
              {locating
                ? <ActivityIndicator color="#007AFF" size="small" />
                : <Icon name="my-location" size={22} color="#007AFF" />}
            </TouchableOpacity>

            <View style={styles.saveContainer}>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                {saving
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <View style={{flexDirection:'row',gap:scale(4)}}><Icon name="save" size={22} style={{marginTop:3}} color="#fff" /><Text style={styles.saveTxt}>save</Text></View>}
              </TouchableOpacity>
            </View>
          </>


      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  searchContainer: {
    position: 'absolute', top: 60, left: 16, right: 16,
    flexDirection: 'row', backgroundColor: '#fff', borderRadius: 10,
    overflow: 'hidden', shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5,
  },
  searchInput: { flex: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#000' },
  searchBtn: {
    backgroundColor: '#007AFF', paddingHorizontal: 16,
    justifyContent: 'center', alignItems: 'center', minWidth: 48,
  },
  searchBtnTxt: { color: '#fff', fontWeight: '700', fontSize: 14 },
  closeBtn: {
    position: 'absolute', top: 8, right: 16,
    backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20,
  },
  closeTxt: { color: '#fff', fontSize: 14, fontWeight: '600' },
  saveContainer: { position: 'absolute', bottom: 36, right: 16, alignItems: 'center' },
  saveBtn: {
    backgroundColor: '#007AFF',paddingVertical:scale(6),
    borderRadius: 28, minWidth: scale(100), alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 5,
  },
  saveTxt: { color: '#fff', fontSize: FontsValues.LARGEMEDIUM,fontFamily:FontsFamily.SOFIAPROMEDIUM,letterSpacing:0.5 },
  mapTypeContainer: {
    position: 'absolute', top: 8, left: 16, flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 8, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5,
  },
  mapTypeBtn: { paddingHorizontal: 12, paddingVertical: 8 },
  mapTypeBtnActive: { backgroundColor: '#007AFF' },
  mapTypeTxt: { fontSize: FontsValues.SMALLSEMI, fontFamily:FontsFamily.SOFIAPROMEDIUM, color: '#333',letterSpacing:0.5 },
  mapTypeTxtActive: { color: '#fff' },
  blueDotOuter: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: 'rgba(0,122,255,0.2)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1.5, borderColor: '#fff',
  },
  blueDotInner: {
    width: 14, height: 14, borderRadius: 7,
    backgroundColor: '#007AFF',
  },
  currentLocationBtn: {
    position: 'absolute', bottom: 100, right: 16,
    backgroundColor: '#fff', width: 48, height: 48, borderRadius: 24,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.35, shadowRadius: 4, elevation: 6,
  },
});

export default MapModal;
