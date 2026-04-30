import React, { useState, useEffect, useRef } from 'react';
import { Modal, View, TouchableOpacity, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { getMapsFromLatitudeLongitude } from './MapUtil';

const MapModal = ({ visible, onClose, location, onMapSave }) => {
  const [saving, setSaving] = useState(false);
  const [markerPos, setMarkerPos] = useState(null);
  const [initialRegion, setInitialRegion] = useState(null);

  // ref always holds latest marker position — avoids stale closure in handleSave
  const markerPosRef = useRef(null);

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
    }
  }, [location]);

  const updateMarkerPos = (coordinate) => {
    markerPosRef.current = coordinate;
    setMarkerPos(coordinate);
  };

  const handleMapPress = (e) => {
    updateMarkerPos(e.nativeEvent.coordinate);
  };

  const handleMarkerDragEnd = (e) => {
    updateMarkerPos(e.nativeEvent.coordinate);
  };

  const handleSave = async () => {
    const pos = markerPosRef.current;
    if (!pos) return;

    setSaving(true);
    try {
      const geoData = await getMapsFromLatitudeLongitude(pos.latitude, pos.longitude);

      let city = '';
      let state = '';
      let zip = '';
      let address = ''

      // Google Maps address_components format
      const components = geoData?.results?.[0]?.address_components;
      if (components?.length) {
        const get = (type) =>
          components.find(c => c.types?.includes(type))?.long_name || '';
        city = get('locality') || get('sublocality') || get('administrative_area_level_2');
        state = get('administrative_area_level_1');
        zip = get('postal_code');
        address =get('address')
      } else {
        // Flat object format
        city = geoData?.city || geoData?.municipality || '';
        state = geoData?.state || geoData?.region || '';
        zip = geoData?.zip_code || geoData?.postal_code || geoData?.zip || '';
        address = geoData?.address || '';
      }

      const message = `City: ${city || 'N/A'}\nState: ${state || 'N/A'}\nZip: ${zip || 'N/A'}\n address: ${address}`;
      // Alert.alert('Location Details', message, [{ text: 'OK' }]);

      if (onMapSave) {
        onMapSave({ city, state, zip, address });
      }
    } catch (err) {
      console.error('Save error:', err);
      Alert.alert('Error', 'Failed to retrieve location details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1 }}>
        {initialRegion && markerPos ? (
          <MapView
            key={`${initialRegion.latitude}-${initialRegion.longitude}`}
            style={{ flex: 1 }}
            initialRegion={initialRegion}
            onPress={handleMapPress}
          >
            <Marker
              coordinate={markerPos}
              draggable
              onDragEnd={handleMarkerDragEnd}
            />
          </MapView>
        ) : null}

        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Text style={styles.closeTxt}>✕ Close</Text>
        </TouchableOpacity>

        <View style={styles.saveContainer}>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
            {saving ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.saveTxt}>Save</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  closeBtn: {
    position: 'absolute',
    top: 44,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  closeTxt: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  saveContainer: {
    position: 'absolute',
    bottom: 32,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  saveBtn: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 48,
    paddingVertical: 14,
    borderRadius: 28,
    minWidth: 140,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  saveTxt: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default MapModal;
