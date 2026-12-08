import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ActivityIndicator, Modal, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import MapView, {Marker} from 'react-native-maps';
import Icon from 'react-native-vector-icons/MaterialIcons';
import ModalHeader from '../../../../components/molecules/ModalHeader';
import DynamicButton from '../../../../components/DynamicButton';
import {
  loadDivisionLocation,
  openRouteForStops,
  resolveStopCoordinates,
} from '../../../../components/molecules/MapUtil';
import {useRenamedText} from '../../../../Hooks/usePageNames';
import {work_order_test_ids} from '../../../../utils/AutomationTestId';
import {scale} from '../../../../utils/Responsive';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import DirectionsIcon from '../../../../assets/Images/MapsGoIcon.svg';

// Addresses without coordinates are geocoded a few at a time so a long list
// doesn't flood the middleware.
const GEOCODE_BATCH = 5;
const REGION_DELTA = {latitudeDelta: 0.05, longitudeDelta: 0.05};
const FIT_PADDING = {top: 60, right: 60, bottom: 60, left: 60};

const resolveInBatches = async (stops, isOnline) => {
  const resolved = [];
  for (let i = 0; i < stops.length; i += GEOCODE_BATCH) {
    const batch = stops.slice(i, i + GEOCODE_BATCH);
    const coords = await Promise.all(batch.map(stop => resolveStopCoordinates(stop, isOnline)));
    batch.forEach((stop, idx) => {
      if (coords[idx]) resolved.push({...stop, ...coords[idx]});
    });
  }
  return resolved;
};

/**
 * Work order list's car button: the division as the start pin and one pin per
 * listed work order. "Directions" opens Google Maps with a route from the
 * division through the work orders, in list order.
 *
 * stops: [{ key, title, subtitle, latitude, longitude, address }]
 */
const WoRouteMapModal = ({visible, onClose, stops = [], isOnline}) => {
  const insets = useSafeAreaInsets();
  const rt = useRenamedText();
  const mapRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [division, setDivision] = useState(null);
  const [pins, setPins] = useState([]);

  useEffect(() => {
    if (!visible) return undefined;
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const divisionLocation = await loadDivisionLocation();
        const divisionCoords = divisionLocation
          ? await resolveStopCoordinates(divisionLocation, isOnline)
          : null;
        const resolved = await resolveInBatches(stops, isOnline);
        if (cancelled) return;
        setDivision(divisionLocation && {...divisionLocation, ...divisionCoords, hasPin: !!divisionCoords});
        setPins(resolved);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible, stops, isOnline]);

  const coordinates = useMemo(() => {
    const list = pins.map(({latitude, longitude}) => ({latitude, longitude}));
    if (division?.hasPin) list.unshift({latitude: division.latitude, longitude: division.longitude});
    return list;
  }, [pins, division]);

  const initialRegion = coordinates.length ? {...coordinates[0], ...REGION_DELTA} : null;

  const fitPins = useCallback(() => {
    if (coordinates.length > 1) {
      mapRef.current?.fitToCoordinates(coordinates, {edgePadding: FIT_PADDING, animated: false});
    }
  }, [coordinates]);

  // Google Maps resolves addresses itself, so work orders without a pin still
  // go on the route.
  const onDirectionsPress = useCallback(() => {
    openRouteForStops(stops, division);
  }, [stops, division]);

  const summary = [
    rt(`${pins.length} of ${stops.length} work orders on the map`),
    !division && 'Division address not set: the route starts from your current location',
    division && !division.hasPin && 'Division address could not be located on the map',
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <ModalHeader
          title="Route Map"
          onClose={onClose}
          closeTestID={work_order_test_ids.work_order_route_map_close}
          closeIcon={<Icon name="close" size={theme.iconSize.base} color={Colors.modalHeaderText} />}
          inset={{top: insets.top + scale(8), horizontal: scale(16)}}
        />

        <View style={styles.mapArea}>
          {loading ? (
            <ActivityIndicator style={styles.centered} size="large" color={Colors.gray3} />
          ) : initialRegion ? (
            <MapView
              ref={mapRef}
              style={styles.map}
              initialRegion={initialRegion}
              onMapReady={fitPins}
              showsUserLocation={false}
              showsMyLocationButton={false}>
              {division?.hasPin && (
                <Marker
                  testID={work_order_test_ids.work_order_route_map_division_marker}
                  accessibilityLabel={work_order_test_ids.work_order_route_map_division_marker}
                  coordinate={{latitude: division.latitude, longitude: division.longitude}}
                  title={division.name || 'Division'}
                  description={division.address}
                  pinColor={Colors.green}
                />
              )}
              {pins.map(pin => (
                <Marker
                  key={pin.key}
                  testID={work_order_test_ids.work_order_route_map_wo_marker(pin.key)}
                  accessibilityLabel={work_order_test_ids.work_order_route_map_wo_marker(pin.key)}
                  coordinate={{latitude: pin.latitude, longitude: pin.longitude}}
                  title={pin.title}
                  description={[pin.subtitle, pin.address].filter(Boolean).join('\n')}
                  pinColor={Colors.red}
                />
              ))}
            </MapView>
          ) : (
            <Text style={[styles.centered, styles.emptyText]}>
              {rt('No work order addresses could be located on the map')}
            </Text>
          )}
        </View>

        <View style={[styles.footer, {paddingBottom: insets.bottom + scale(12)}]}>
          {!loading && (
            <Text testID={work_order_test_ids.work_order_route_map_summary} style={styles.summaryText}>
              {summary}
            </Text>
          )}
          <DynamicButton
            testID={work_order_test_ids.work_order_route_map_directions}
            title="Directions"
            Icon={DirectionsIcon}
            onPress={onDirectionsPress}
            disabled={loading || !stops.length}
          />
        </View>
      </View>
    </Modal>
  );
};

export default React.memo(WoRouteMapModal);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  mapArea: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignSelf: 'center',
    textAlignVertical: 'center',
  },
  emptyText: {
    fontSize: theme.fontSize.base,
    color: Colors.gray2,
    textAlign: 'center',
    paddingHorizontal: scale(24),
  },
  footer: {
    paddingHorizontal: scale(16),
    paddingTop: scale(12),
    backgroundColor: Colors.white,
  },
  summaryText: {
    fontSize: theme.fontSize.sm,
    color: Colors.gray2,
    marginBottom: scale(10),
  },
});
