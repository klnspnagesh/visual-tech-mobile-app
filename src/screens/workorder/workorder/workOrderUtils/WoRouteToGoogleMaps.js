import {mapsNavigation} from '../../../../config/Environment';

// The Work Orders list's car button: a driving route in Google Maps from the
// technician's location through every work order the list's filters show.
// The app draws no map; it hands Google a link. Network and device calls are
// passed in (see openWoRoute) so this file stays plain logic.

// Google Maps links take 9 waypoints plus the destination.
export const MAX_ROUTE_STOPS = 10;
// The list's own search APIs are asked for this many rows, not the list's page size.
export const ROUTE_WO_COUNT = 500;
export const GEOCODE_CHUNK_SIZE = 100;
// Work orders this close (5 decimals, about 1 m) are one stop.
const STOP_DECIMALS = 5;
const EARTH_RADIUS_KM = 6371;

// What openWoRoute reports; the screen turns each into a message.
export const ROUTE_NOTES = {
  LOAD_FAILED: 'load_failed',
  NO_LOCATIONS: 'no_locations',
  OPEN_FAILED: 'open_failed',
  ABROAD: 'abroad',
  // Abroad, and the route starts at the division's address.
  ABROAD_DIVISION: 'abroad_division',
  TOO_MANY_STOPS: 'too_many_stops',
  NO_LOCATION_COUNT: 'no_location_count',
};

// { latitude, longitude } as numbers, or null when empty, non-numeric, out of
// range or exactly 0,0 (an unset location, not a real one).
export const toValidCoordinates = (latitude, longitude) => {
  if (latitude == null || longitude == null) return null;
  if (String(latitude).trim() === '' || String(longitude).trim() === '') return null;
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  if (lat === 0 && lng === 0) return null;
  return {latitude: lat, longitude: lng};
};

// "address, city, state, zip_code, country" with the blanks dropped.
export const buildWoAddress = wo =>
  [wo?.address, wo?.city, wo?.state, wo?.zip_code, wo?.country]
    .map(part => String(part ?? '').trim())
    .filter(Boolean)
    .join(', ');

// Route rows: { id, latitude, longitude, address, city, state, zip_code, country }.
// A work order downloaded to the device (WorkOrderListStore.workOrdersById).
export const fromStoreWorkOrder = (wo, assignmentId) => {
  if (!wo) return null;
  const address = wo.woAdress || {};
  return {
    id: String(wo.interfacenumber || wo.interface_number || wo.id || assignmentId),
    latitude: address.latitude,
    longitude: address.longitude,
    address: address.street_1,
    city: address.city,
    state: address.state,
    zip_code: address.zip,
    country: address.country,
  };
};

// A row from the middleware's work order search APIs.
export const fromApiWorkOrder = wo => ({
  id: String(wo?.interface_number ?? wo?.id ?? ''),
  latitude: wo?.Wo_latitude ?? wo?.num_lat,
  longitude: wo?.Wo_longitude ?? wo?.num_lng,
  address: wo?.address,
  city: wo?.city,
  state: wo?.state,
  zip_code: wo?.zip_code,
  country: wo?.country,
});

// Saved coordinates first; every other work order's address is geocoded, each
// distinct address once, GEOCODE_CHUNK_SIZE per call, the calls at the same
// time. geocodeChunk(addresses) resolves to [{ latitude, longitude } | null] in
// the same order. A failed chunk only loses its own addresses. Returns the
// located rows in list order and how many work orders have no location.
export const locateWorkOrders = async (workOrders, geocodeChunk) => {
  const saved = workOrders.map(wo => toValidCoordinates(wo.latitude, wo.longitude));
  const addresses = [
    ...new Set(
      workOrders.filter((wo, i) => !saved[i]).map(buildWoAddress).filter(Boolean),
    ),
  ];

  const chunks = [];
  for (let i = 0; i < addresses.length; i += GEOCODE_CHUNK_SIZE) {
    chunks.push(addresses.slice(i, i + GEOCODE_CHUNK_SIZE));
  }
  const geocoded = new Map();
  await Promise.all(
    chunks.map(async chunk => {
      try {
        const results = (await geocodeChunk(chunk)) || [];
        chunk.forEach((address, idx) => {
          const coords = toValidCoordinates(results[idx]?.latitude, results[idx]?.longitude);
          if (coords) geocoded.set(address, coords);
        });
      } catch (error) {
        console.error('Route geocode error:', error);
      }
    }),
  );

  const located = [];
  let missing = 0;
  workOrders.forEach((wo, i) => {
    const coords = saved[i] || geocoded.get(buildWoAddress(wo));
    if (coords) located.push({...wo, ...coords});
    else missing += 1;
  });
  return {located, missing};
};

// One stop per spot; a stop keeps every work order at it, in list order.
export const mergeStops = located => {
  const stops = new Map();
  located.forEach(wo => {
    const key = `${wo.latitude.toFixed(STOP_DECIMALS)},${wo.longitude.toFixed(STOP_DECIMALS)}`;
    if (!stops.has(key)) {
      stops.set(key, {latitude: wo.latitude, longitude: wo.longitude, workOrders: []});
    }
    stops.get(key).workOrders.push(wo);
  });
  return [...stops.values()];
};

// Great-circle distance in km.
export const haversineKm = (a, b) => {
  const toRad = deg => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
};

// Nearest-next from the device position, or from the first stop without one.
// Google Maps links keep the stops in the order given.
export const orderNearestNext = (stops, position = null) => {
  const remaining = [...stops];
  const ordered = [];
  let current = position;
  if (!current && remaining.length) {
    current = remaining.shift();
    ordered.push(current);
  }
  while (remaining.length) {
    let nearest = 0;
    for (let i = 1; i < remaining.length; i += 1) {
      if (haversineKm(current, remaining[i]) < haversineKm(current, remaining[nearest])) nearest = i;
    }
    current = remaining.splice(nearest, 1)[0];
    ordered.push(current);
  }
  return ordered;
};

const US_NAMES = ['US', 'USA', 'UNITED STATES', 'UNITED STATES OF AMERICA'];

export const normaliseCountry = country => {
  const value = String(country ?? '').trim().toUpperCase();
  return US_NAMES.includes(value) ? 'US' : value;
};

// Outside when the work order's country is known and the user's differs or
// was not found (vtapi's geocoder covers the US only, so "not found" means
// outside). An unknown work order country keeps the device start.
export const isOutsideWoCountry = (userCountry, woCountry) => {
  const wo = normaliseCountry(woCountry);
  if (!wo) return false;
  return normaliseCountry(userCountry) !== wo;
};

const toPoint = ({latitude, longitude}) => `${latitude},${longitude}`;

// Driving route through the stops in order; the last is the destination.
// Without an origin Google starts at "Your location", which also gives the
// phone a Start button for turn-by-turn navigation.
export const buildDirectionsUrl = (stops, origin = null) => {
  const route = stops.slice(0, MAX_ROUTE_STOPS);
  const destination = route[route.length - 1];
  const waypoints = route.slice(0, -1);
  let url = `${mapsNavigation.routeUrl}&destination=${encodeURIComponent(toPoint(destination))}`;
  if (waypoints.length) {
    url += `&waypoints=${encodeURIComponent(waypoints.map(toPoint).join('|'))}`;
  }
  if (origin) url += `&origin=${encodeURIComponent(toPoint(origin))}`;
  return url;
};

export const buildPlaceSearchUrl = stop =>
  `${mapsNavigation.placeSearchUrl}&query=${encodeURIComponent(toPoint(stop))}`;

// Which link to open for nearest-ordered stops: normally no origin; abroad,
// the route starts at the nearest stop (a place search when it is the only one).
export const buildRouteLink = (orderedStops, abroad = false) => {
  const route = orderedStops.slice(0, MAX_ROUTE_STOPS);
  if (!abroad) return buildDirectionsUrl(route);
  if (route.length === 1) return buildPlaceSearchUrl(route[0]);
  return buildDirectionsUrl(route.slice(1), route[0]);
};

const settle = promise => promise.then(
  value => ({ok: true, value}),
  error => ({ok: false, error}),
);

/**
 * Loads, locates and orders the work orders, then opens the route.
 *
 * deps:
 *   loadWorkOrders()           → route rows (see fromStoreWorkOrder); throws on failure
 *   getPosition()              → { latitude, longitude } | null; never blocks for long
 *   geocodeChunk(addresses)    → [{ latitude, longitude } | null], same order
 *   reverseCountry(point)      → country code, '' when not found; throws on failure
 *   getDivisionStart()         → the division's { latitude, longitude } | null;
 *                                optional, asked only when the user is abroad
 *   openUrl(url)               → opens Google Maps; throws when it can't
 *
 * Abroad (the user's country isn't the work orders'), the route starts at the
 * division's address, the stops nearest-first from there; without one, at the
 * work order nearest the user.
 *
 * Resolves to { url, notes: [{ code, ...params }] }; url is null when nothing opened.
 */
export const openWoRoute = async ({loadWorkOrders, getPosition, geocodeChunk, reverseCountry, getDivisionStart, openUrl}) => {
  const [loaded, located] = await Promise.all([
    settle(Promise.resolve().then(loadWorkOrders)),
    settle(Promise.resolve().then(getPosition)),
  ]);
  if (!loaded.ok || !Array.isArray(loaded.value)) {
    return {url: null, notes: [{code: ROUTE_NOTES.LOAD_FAILED}]};
  }
  const position = located.ok ? toValidCoordinates(located.value?.latitude, located.value?.longitude) : null;

  const {located: placed, missing} = await locateWorkOrders(loaded.value, geocodeChunk);
  const merged = mergeStops(placed);
  let stops = orderNearestNext(merged, position);
  if (!stops.length) {
    return {url: null, notes: [{code: ROUTE_NOTES.NO_LOCATIONS}]};
  }

  let abroad = false;
  if (position) {
    const [userCountry, woCountry] = await Promise.all([
      settle(Promise.resolve().then(() => reverseCountry(position))),
      settle(Promise.resolve().then(() => reverseCountry(stops[0]))),
    ]);
    // A failed lookup is unknown, not "not found": keep the device start.
    abroad = userCountry.ok && woCountry.ok && isOutsideWoCountry(userCountry.value, woCountry.value);
  }

  // Abroad: start at the division's address when there is one.
  let divisionStart = null;
  if (abroad && getDivisionStart) {
    const division = await settle(Promise.resolve().then(getDivisionStart));
    divisionStart = division.ok ? toValidCoordinates(division.value?.latitude, division.value?.longitude) : null;
    if (divisionStart) stops = orderNearestNext(merged, divisionStart);
  }

  const notes = [];
  if (abroad) notes.push({code: divisionStart ? ROUTE_NOTES.ABROAD_DIVISION : ROUTE_NOTES.ABROAD});
  if (stops.length > MAX_ROUTE_STOPS) {
    notes.push({code: ROUTE_NOTES.TOO_MANY_STOPS, shown: MAX_ROUTE_STOPS, total: stops.length});
  }
  if (missing) notes.push({code: ROUTE_NOTES.NO_LOCATION_COUNT, count: missing});

  const url = divisionStart
    ? buildDirectionsUrl(stops.slice(0, MAX_ROUTE_STOPS), divisionStart)
    : buildRouteLink(stops, abroad);
  try {
    await openUrl(url);
  } catch (error) {
    console.error('Route open error:', error);
    return {url: null, notes: [{code: ROUTE_NOTES.OPEN_FAILED}]};
  }
  return {url, notes};
};
