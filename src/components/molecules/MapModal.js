import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Modal, View, Pressable, Text, StyleSheet, Alert, ActivityIndicator, TextInput, Platform, PermissionsAndroid, Keyboard, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker } from 'react-native-maps';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Geolocation from 'react-native-geolocation-service';
import { getMapsFromLatitudeLongitude, getMapsFromAddress } from './MapUtil';
import { scale } from '../../utils/Responsive';
import {theme} from '../../theme';
import { molecules_common_test_ids } from '../../utils/AutomationTestId';
import DirectionsIcon from '../../assets/Images/MapsGoIcon.svg';
import Colors from '../../utils/Colors';
import InputPlaceholder, { showsPlaceholderOverlay } from '../atoms/InputPlaceholder';

const MAP_TYPES = [
  { label: 'Standard', value: 'standard' },
  { label: 'Satellite', value: 'satellite' },
  { label: 'Terrain', value: 'terrain' },
];

// Stable object references — prevent new allocations on every render
const ANCHOR_NORMAL = { x: 0.5, y: 1 };
const ANCHOR_CURRENT = { x: 0.5, y: 0.5 };
const GEO_DELTA = { latitudeDelta: 0.01, longitudeDelta: 0.01 };
const GEO_OPTIONS_HIGH = { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 };
const GEO_OPTIONS_LOW = { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 };

// The controls float over the map at fixed offsets from each other, so their
// labels follow the device font size only so far; past that they would grow
// into one another (the map-type chips into the search bar, Save into the
// current-location button).
const MAP_CHROME_MAX_FONT_MULTIPLIER = 1.2;
const SEARCH_PLACEHOLDER = 'Search address...';
// Room kept clear at the top right for the close button.
const CLOSE_BUTTON_ALLOWANCE = 72;

// Memoized map type button — avoids re-rendering all 3 buttons when only active changes
const MapTypeButton = React.memo(({ type, isActive, onPress }) => (
  <Pressable
    testID={molecules_common_test_ids.map_modal_type_button(type.value)}
    accessible={true}
    accessibilityLabel={molecules_common_test_ids.map_modal_type_button(type.value)}
    style={[styles.mapTypeBtn, isActive && styles.mapTypeBtnActive]}
    onPress={() => onPress(type.value)}
  >
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.5}
      maxFontSizeMultiplier={MAP_CHROME_MAX_FONT_MULTIPLIER}
      style={[styles.mapTypeTxt, isActive && styles.mapTypeTxtActive]}>
      {type.label}
    </Text>
  </Pressable>
));

const MapModal = React.memo(({ visible, onClose, location, onMapSave }) => {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const [saving, setSaving] = useState(false);
  const [markerPos, setMarkerPos] = useState(null);
  const [initialRegion, setInitialRegion] = useState(null);
  const [searchText, setSearchText] = useState('');
  // See atoms/InputPlaceholder: Android otherwise wraps the placeholder onto a
  // second line the bar clips, at a large text size. Drawn at the input's frame.
  const [searchInputFrame, setSearchInputFrame] = useState(null);
  const showSearchPlaceholderOverlay =
    !!searchInputFrame &&
    showsPlaceholderOverlay({
      placeholder: SEARCH_PLACEHOLDER,
      isEmpty: searchText === '',
      multiline: false,
    });
  const [searching, setSearching] = useState(false);
  const [mapType, setMapType] = useState('standard');
  const [locating, setLocating] = useState(false);
  const [showMarker, setShowMarker] = useState(true);
  const [isCurrentLocation, setIsCurrentLocation] = useState(false);

  const markerPosRef = useRef(null);
  const locatingRef = useRef(false); // guard ref so handleCurrentLocation needs no locating dep
  const mapRef = useRef(null);

  // Memoize inset-derived styles — recalculated only when insets change, not on every render
  const searchContainerStyle = useMemo(
    () => [styles.searchContainer, { top: insets.top + 56 }],
    [insets.top],
  );
  const closeBtnStyle = useMemo(
    () => [styles.closeBtn, { top: insets.top }],
    [insets.top],
  );
  const mapTypeContainerStyle = useMemo(
    () => [
      styles.mapTypeContainer,
      // The chips shrink to fit rather than running under the close button.
      { top: insets.top + 5, maxWidth: windowWidth - 16 - CLOSE_BUTTON_ALLOWANCE },
    ],
    [insets.top, windowWidth],
  );

  useEffect(() => {
    if (location?.lat && location?.lng) {
      const pos = { latitude: location.lat, longitude: location.lng };
      markerPosRef.current = pos;
      setMarkerPos(pos);
      setInitialRegion({
        latitude: location.lat,
        longitude: location.lng,
        ...GEO_DELTA,
      });
      if (location.address) setSearchText(location.address);
    }
  }, [location]);

  const updateMarkerPos = useCallback((coordinate) => {
    markerPosRef.current = coordinate;
    setMarkerPos(coordinate);
  }, []);

  const reverseGeocodeToSearch = useCallback(async (coordinate) => {
    try {
      const geoData = await getMapsFromLatitudeLongitude(coordinate.latitude, coordinate.longitude);
      const formatted =
        geoData?.results?.[0]?.formatted_address ||
        [geoData?.address, geoData?.city, geoData?.state, geoData?.zip_code ?? geoData?.postal_code ?? geoData?.zip, geoData?.country]
          .filter(Boolean)
          .join(', ');
      if (formatted) setSearchText(formatted);
    } catch {
      // silently ignore — search text stays as-is
    }
  }, []);

  const handleMapPress = useCallback((e) => {
    setShowMarker(true);
    setIsCurrentLocation(false);
    const coordinate = e.nativeEvent.coordinate;
    updateMarkerPos(coordinate);
    reverseGeocodeToSearch(coordinate);
  }, [updateMarkerPos, reverseGeocodeToSearch]);

  const handleMarkerDragEnd = useCallback(
    (e) => {
      const coordinate = e.nativeEvent.coordinate;
      updateMarkerPos(coordinate);
      reverseGeocodeToSearch(coordinate);
    },
    [updateMarkerPos, reverseGeocodeToSearch],
  );

  const handleSearch = useCallback(async () => {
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
      mapRef.current?.animateToRegion({ ...newPos, ...GEO_DELTA }, 600);
    } catch {
      Alert.alert('Error', 'Failed to search for address.');
    } finally {
      setSearching(false);
    }
  }, [searchText, updateMarkerPos]);

  const handleMapTypeChange = useCallback((value) => setMapType(value), []);

  const handleCurrentLocation = useCallback(async () => {
    // Use ref guard so this callback has no state deps and is never recreated
    if (locatingRef.current) return;
    locatingRef.current = true;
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
        locatingRef.current = false;
        setLocating(false);
        return;
      }

      const onSuccess = (position) => {
        if (!position?.coords) {
          locatingRef.current = false;
          setLocating(false);
          Alert.alert('Failed to get location');
          return;
        }

        const { latitude, longitude } = position.coords;
        if (latitude == null || longitude == null) {
          locatingRef.current = false;
          setLocating(false);
          Alert.alert('Invalid coordinates');
          return;
        }

        const newPos = { latitude, longitude };
        updateMarkerPos(newPos);
        setShowMarker(true);
        setIsCurrentLocation(true);
        reverseGeocodeToSearch(newPos);

        if (mapRef.current && typeof mapRef.current.animateToRegion === 'function') {
          mapRef.current.animateToRegion({ ...newPos, ...GEO_DELTA }, 500);
        }
        locatingRef.current = false;
        setLocating(false);
      };

      const onError = (error) => {
        if (error.code === 3) {
          Geolocation.getCurrentPosition(
            onSuccess,
            () => {
              locatingRef.current = false;
              setLocating(false);
              Alert.alert('Location Unavailable', 'Could not determine your location. Please check GPS/network and try again.');
            },
            GEO_OPTIONS_LOW,
          );
        } else {
          locatingRef.current = false;
          setLocating(false);
          Alert.alert('Error', error.message || 'Location error');
        }
      };

      Geolocation.getCurrentPosition(onSuccess, onError, GEO_OPTIONS_HIGH);
    } catch (e) {
      locatingRef.current = false;
      setLocating(false);
      Alert.alert('Error', 'Something went wrong');
    }
  }, [updateMarkerPos, reverseGeocodeToSearch]);

  const handleSave = useCallback(async () => {
    const pos = markerPosRef.current;
    if (!pos) return;
    setSaving(true);
    try {
      const geoData = await getMapsFromLatitudeLongitude(pos.latitude, pos.longitude);
      if(!geoData?.country) {
        Alert.alert("Please Select Valid Address")
        return
      }
      let city = '', state = '', zip = '', address = '', country = '';
      const components = geoData?.results?.[0]?.address_components;

      if (components?.length) {
        const get = (type) => components.find(c => c.types?.includes(type))?.long_name || '';
        city = get('locality') || get('sublocality') || get('administrative_area_level_2');
        state = get('administrative_area_level_1');
        zip = get('postal_code');
        country = get('country');
        address = `${get('street_number')} ${get('route')}`.trim();
      } else {
        city = geoData?.city || geoData?.municipality || '';
        state = geoData?.state || geoData?.region || '';
        zip = geoData?.zip_code || geoData?.postal_code || geoData?.zip || '';
        country = geoData?.country || '';
        address = geoData?.address || '';
      }

      const geoLat = geoData?.results?.[0]?.geometry?.location?.lat ?? geoData?.latitude;
      const geoLng = geoData?.results?.[0]?.geometry?.location?.lng ?? geoData?.longitude;
      const latDiff = geoLat != null ? Math.abs(geoLat - pos.latitude) : null;
      const lngDiff = geoLng != null ? Math.abs(geoLng - pos.longitude) : null;
      const isMismatch = latDiff != null && lngDiff != null && (latDiff > 1 || lngDiff > 1);

      if (isMismatch) {
        console.warn('Geocode response coordinates do not match marker position — skipping address fields', { pos, geoLat, geoLng });
        if (onMapSave) onMapSave({ city: '', state: '', zip: '', address: '', country: '', latitude: pos.latitude, longitude: pos.longitude });
      } else {
        const displayAddress = address || city || state ? address : country;
        if (onMapSave) onMapSave({ city, state, zip, address: displayAddress, country, latitude: pos.latitude, longitude: pos.longitude });
      }
    } catch (err) {
      console.error('Save error:', err);
      Alert.alert('Error', 'Failed to retrieve location details.');
    } finally {
      setSaving(false);
    }
  }, [onMapSave]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        {initialRegion && markerPos ? (
          <MapView
            ref={mapRef}
            key={`${initialRegion.latitude}-${initialRegion.longitude}`}
            style={styles.map}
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
                anchor={isCurrentLocation ? ANCHOR_CURRENT : ANCHOR_NORMAL}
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

        <View style={searchContainerStyle}>
          <TextInput
            testID={molecules_common_test_ids.map_modal_search_input}
            accessible={true}
            accessibilityLabel={molecules_common_test_ids.map_modal_search_input}
            style={styles.searchInput}
            placeholder={showSearchPlaceholderOverlay ? undefined : SEARCH_PLACEHOLDER}
            placeholderTextColor="#999"
            value={searchText}
            onChangeText={setSearchText}
            onLayout={e => setSearchInputFrame(e.nativeEvent.layout)}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          {showSearchPlaceholderOverlay && (
            <InputPlaceholder
              text={SEARCH_PLACEHOLDER}
              // Edge paddings outrank the overlay's own paddingHorizontal, so
              // it lines up with the input's 12px text inset.
              style={[styles.searchInput, styles.searchPlaceholderInset]}
              color="#999"
              frame={searchInputFrame}
            />
          )}
          <Pressable
            testID={molecules_common_test_ids.map_modal_search_button}
            accessible={true}
            accessibilityLabel={molecules_common_test_ids.map_modal_search_button}
            style={styles.searchBtn}
            onPress={handleSearch}
            disabled={searching}>
            {searching
              ? <ActivityIndicator color="#fff" size="small" />
              : (
                <View style={styles.searchBtnContent}>
                  <Text
                    maxFontSizeMultiplier={MAP_CHROME_MAX_FONT_MULTIPLIER}
                    style={styles.searchBtnTxt}>
                    Go
                  </Text>
                  <DirectionsIcon width={theme.iconSize.base} height={theme.iconSize.base} fill="#fff" />
                </View>
              )
              }
          </Pressable>
        </View>

        <Pressable
          testID={molecules_common_test_ids.map_modal_close_button}
          accessible={true}
          accessibilityLabel={molecules_common_test_ids.map_modal_close_button}
          style={closeBtnStyle}
          onPress={onClose}>
          <Text allowFontScaling={false} style={styles.closeTxt}>✕</Text>
        </Pressable>

        <View style={mapTypeContainerStyle}>
          {MAP_TYPES.map((type) => (
            <MapTypeButton
              key={type.value}
              type={type}
              isActive={mapType === type.value}
              onPress={handleMapTypeChange}
            />
          ))}
        </View>

        <Pressable
          testID={molecules_common_test_ids.map_modal_current_location_button}
          accessible={true}
          accessibilityLabel={molecules_common_test_ids.map_modal_current_location_button}
          style={styles.currentLocationBtn}
          onPress={handleCurrentLocation}
          disabled={locating}>
          {locating
            ? <ActivityIndicator color={Colors.blue7} size="small" />
            : <Icon name="my-location" size={theme.iconSize.px22} color="#007AFF" />}
        </Pressable>

        <View style={styles.saveContainer}>
          <Pressable
            testID={molecules_common_test_ids.map_modal_save_button}
            accessible={true}
            accessibilityLabel={molecules_common_test_ids.map_modal_save_button}
            style={styles.saveBtn}
            onPress={handleSave}
            disabled={saving}>
            {saving
              ? <ActivityIndicator color="#fff" size="small" />
              : <View style={styles.saveRow}>
                  <Text
                    maxFontSizeMultiplier={MAP_CHROME_MAX_FONT_MULTIPLIER}
                    style={styles.saveTxt}>
                    Save
                  </Text>
                  <Icon name="save" size={theme.iconSize.px22} style={styles.saveIcon} color="#fff" />
                </View>}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  saveRow: { flexDirection: 'row', alignItems: 'center', gap: scale(4) },
  saveIcon: {},
  searchContainer: {
    position: 'absolute', top: 60, left: 16, right: 16,
    flexDirection: 'row', backgroundColor: '#fff', borderRadius: 10,
    overflow: 'hidden', shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5,
  },
  // OLD: searchInput: { flex: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: theme.fontSize.sm, color: '#000' },
  // Same height as every other search bar (theme.control.height.md).
  searchInput: {
    flex: 1, minHeight: theme.control.height.md, paddingHorizontal: 12, paddingVertical: 0,
    fontSize: theme.fontSize.sm, color: '#000',
  },
  searchPlaceholderInset: { paddingLeft: 12, paddingRight: 12 },
  searchBtn: {
    backgroundColor: '#007AFF', paddingHorizontal: 16,
    justifyContent: 'center', alignItems: 'center', minWidth: 48,
  },
  searchBtnTxt: { color: '#fff', fontWeight: '700', fontSize: theme.fontSize.sm },
  searchBtnContent: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  closeBtn: {
    position: 'absolute', top: 8, right: 16,
    backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20,
  },
  closeTxt: { color: '#fff', fontSize: theme.fontSize.sm, fontWeight: '600' },
  saveContainer: { position: 'absolute', bottom: 36, right: 16, alignItems: 'center' },
  saveBtn: {
    backgroundColor: '#007AFF', paddingVertical: scale(6),
    borderRadius: 28, minWidth: scale(100), alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 5,
  },
  saveTxt: { color: '#fff', fontSize: theme.fontSize.px19, fontFamily: theme.fontFamily.medium, letterSpacing: 0.5, textAlignVertical: 'center', includeFontPadding: false },
  mapTypeContainer: {
    position: 'absolute', top: 8, left: 16, flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 8, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5,
  },
  mapTypeBtn: { flexShrink: 1, paddingHorizontal: 12, paddingVertical: 8 },
  mapTypeBtnActive: { backgroundColor: '#007AFF' },
  mapTypeTxt: { fontSize: theme.fontSize.md, fontFamily: theme.fontFamily.medium, color: '#333', letterSpacing: 0.5 },
  mapTypeTxtActive: { color: '#fff' },
  blueDotOuter: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: 'rgba(0,122,255,0.2)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1.5, borderColor: '#fff',
  },
  blueDotInner: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#007AFF' },
  currentLocationBtn: {
    position: 'absolute', bottom: 100, right: 16,
    backgroundColor: '#fff', width: 48, height: 48, borderRadius: 24,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.35, shadowRadius: 4, elevation: 6,
  },
});

export default MapModal;
 