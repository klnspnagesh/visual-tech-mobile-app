/**
 * Work Orders list car button: route to the listed work orders in Google Maps.
 * Covers coordinate validation, locating, nearest-next ordering, the link, the
 * abroad rule and the open flow (WoRouteToGoogleMaps.js).
 */
import {
  MAX_ROUTE_STOPS,
  ROUTE_NOTES,
  buildRouteLink,
  isOutsideWoCountry,
  locateWorkOrders,
  mergeStops,
  normaliseCountry,
  openWoRoute,
  orderNearestNext,
  toValidCoordinates,
} from '../src/screens/workorder/workorder/workOrderUtils/WoRouteToGoogleMaps';

// Dummy work orders along a line of latitude in Texas, west to east.
const AUSTIN = {latitude: 30.2672, longitude: -97.7431};
const SAN_MARCOS = {latitude: 29.8833, longitude: -97.9414};
const HOUSTON = {latitude: 29.7604, longitude: -95.3698};
const DALLAS = {latitude: 32.7767, longitude: -96.797};
const TORONTO = {latitude: 43.6532, longitude: -79.3832};

const wo = (id, coords = {}, address = {}) => ({id, ...coords, ...address});
const stop = coords => ({...coords, workOrders: []});
const params = url => new URL(url).searchParams;
const point = ({latitude, longitude}) => `${latitude},${longitude}`;

describe('toValidCoordinates', () => {
  it('accepts numbers and numeric strings', () => {
    expect(toValidCoordinates(30.2672, -97.7431)).toEqual(AUSTIN);
    expect(toValidCoordinates('30.2672', '-97.7431')).toEqual(AUSTIN);
  });

  it.each([
    ['empty', '', ''],
    ['null', null, null],
    ['undefined', undefined, undefined],
    ['non-numeric', 'abc', '-97'],
    ['0,0', 0, 0],
    ['0,0 as strings', '0', '0'],
    ['latitude out of range', 91, 10],
    ['longitude out of range', 10, -181],
  ])('rejects %s', (_, lat, lng) => {
    expect(toValidCoordinates(lat, lng)).toBeNull();
  });
});

describe('locateWorkOrders', () => {
  it('uses saved coordinates before geocoding', async () => {
    const geocodeChunk = jest.fn();
    const {located, missing} = await locateWorkOrders([wo('1', AUSTIN)], geocodeChunk);
    expect(geocodeChunk).not.toHaveBeenCalled();
    expect(located).toEqual([expect.objectContaining({id: '1', ...AUSTIN})]);
    expect(missing).toBe(0);
  });

  it('geocodes each distinct address once, in one batch', async () => {
    const office = {address: '1 Main St', city: 'Houston', state: 'TX', zip_code: '77002', country: 'US'};
    const depot = {address: '9 Elm St', city: 'Dallas', state: '', zip_code: '75201', country: 'US'};
    const geocodeChunk = jest.fn(async addresses =>
      addresses.map(a => (a.includes('Houston') ? HOUSTON : DALLAS)),
    );
    const {located} = await locateWorkOrders(
      [wo('1', {}, office), wo('2', {latitude: 0, longitude: 0}, office), wo('3', {}, depot)],
      geocodeChunk,
    );
    expect(geocodeChunk).toHaveBeenCalledTimes(1);
    expect(geocodeChunk).toHaveBeenCalledWith([
      '1 Main St, Houston, TX, 77002, US',
      '9 Elm St, Dallas, 75201, US',
    ]);
    expect(located.map(w => [w.id, w.latitude])).toEqual([
      ['1', HOUSTON.latitude],
      ['2', HOUSTON.latitude],
      ['3', DALLAS.latitude],
    ]);
  });

  it('sends addresses in chunks of 100', async () => {
    const many = Array.from({length: 150}, (_, i) => wo(String(i), {}, {address: `${i} Oak St`}));
    const geocodeChunk = jest.fn(async addresses => addresses.map(() => AUSTIN));
    await locateWorkOrders(many, geocodeChunk);
    expect(geocodeChunk.mock.calls.map(([chunk]) => chunk.length)).toEqual([100, 50]);
  });

  it('asks for every chunk at once, not one after another', async () => {
    const many = Array.from({length: 250}, (_, i) => wo(String(i), {}, {address: `${i} Oak St`}));
    const releases = [];
    const geocodeChunk = jest.fn(
      addresses => new Promise(resolve => releases.push(() => resolve(addresses.map(() => AUSTIN)))),
    );
    const run = locateWorkOrders(many, geocodeChunk);
    await Promise.resolve();
    // All three chunks asked for before any has answered.
    expect(geocodeChunk).toHaveBeenCalledTimes(3);
    releases.forEach(release => release());
    const {located, missing} = await run;
    expect(located).toHaveLength(250);
    expect(missing).toBe(0);
  });

  it('failure: a failed chunk only loses its own addresses when the chunks run together', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const many = Array.from({length: 150}, (_, i) => wo(String(i), {}, {address: `${i} Oak St`}));
    const geocodeChunk = jest.fn(async addresses => {
      if (addresses.length === 100) throw new Error('vtapi down');
      return addresses.map(() => AUSTIN);
    });
    const {located, missing} = await locateWorkOrders(many, geocodeChunk);
    expect(located).toHaveLength(50);
    expect(missing).toBe(100);
    console.error.mockRestore();
  });

  it('counts work orders with no location', async () => {
    const geocodeChunk = jest.fn(async addresses => addresses.map(() => null));
    const {located, missing} = await locateWorkOrders(
      [wo('1', AUSTIN), wo('2', {}, {address: 'Nowhere'}), wo('3')],
      geocodeChunk,
    );
    expect(located.map(w => w.id)).toEqual(['1']);
    expect(missing).toBe(2);
  });

  it('keeps the saved ones when geocoding fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const geocodeChunk = jest.fn().mockRejectedValue(new Error('vtapi down'));
    const {located, missing} = await locateWorkOrders(
      [wo('1', AUSTIN), wo('2', {}, {address: '1 Main St'})],
      geocodeChunk,
    );
    expect(located.map(w => w.id)).toEqual(['1']);
    expect(missing).toBe(1);
    console.error.mockRestore();
  });
});

describe('orderNearestNext', () => {
  const stops = [stop(DALLAS), stop(HOUSTON), stop(SAN_MARCOS), stop(AUSTIN)];

  it('orders from the user, nearest first', () => {
    const user = {latitude: 30.25, longitude: -97.75}; // Austin
    expect(orderNearestNext(stops, user).map(point)).toEqual(
      [AUSTIN, SAN_MARCOS, HOUSTON, DALLAS].map(point),
    );
  });

  it('orders from the far end when the user is there', () => {
    const user = {latitude: 32.78, longitude: -96.8}; // Dallas
    expect(orderNearestNext(stops, user).map(point)).toEqual(
      [DALLAS, AUSTIN, SAN_MARCOS, HOUSTON].map(point),
    );
  });

  it('starts at the first stop without a position', () => {
    expect(orderNearestNext(stops, null).map(point)).toEqual(
      [DALLAS, AUSTIN, SAN_MARCOS, HOUSTON].map(point),
    );
  });

  it('merges work orders at the same spot into one stop', () => {
    const merged = mergeStops([
      {id: '1', ...AUSTIN},
      {id: '2', latitude: AUSTIN.latitude + 0.000001, longitude: AUSTIN.longitude},
      {id: '3', ...HOUSTON},
    ]);
    expect(merged).toHaveLength(2);
    expect(merged[0].workOrders.map(w => w.id)).toEqual(['1', '2']);
  });
});

describe('buildRouteLink', () => {
  const ordered = [AUSTIN, SAN_MARCOS, HOUSTON].map(stop);

  it('has no origin; the last stop is the destination; waypoints are pipe-joined', () => {
    const url = buildRouteLink(ordered);
    expect(url.startsWith('https://www.google.com/maps/dir/?api=1')).toBe(true);
    const p = params(url);
    expect(p.get('travelmode')).toBe('driving');
    expect(p.has('origin')).toBe(false);
    expect(p.get('destination')).toBe(point(HOUSTON));
    expect(p.get('waypoints')).toBe(`${point(AUSTIN)}|${point(SAN_MARCOS)}`);
  });

  it('caps the route at 10 stops', () => {
    const many = Array.from({length: 14}, (_, i) => stop({latitude: 30 + i / 10, longitude: -97}));
    const p = params(buildRouteLink(many));
    expect(p.get('waypoints').split('|')).toHaveLength(MAX_ROUTE_STOPS - 1);
    expect(p.get('destination')).toBe(point(many[MAX_ROUTE_STOPS - 1]));
  });

  it('abroad, starts at the nearest work order', () => {
    const p = params(buildRouteLink(ordered, true));
    expect(p.get('origin')).toBe(point(AUSTIN));
    expect(p.get('waypoints')).toBe(point(SAN_MARCOS));
    expect(p.get('destination')).toBe(point(HOUSTON));
  });

  it('abroad with one work order, opens a single-place search', () => {
    const url = buildRouteLink([stop(AUSTIN)], true);
    expect(url.startsWith('https://www.google.com/maps/search/?api=1')).toBe(true);
    expect(params(url).get('query')).toBe(point(AUSTIN));
  });
});

describe('abroad rule', () => {
  it('normalises the US names', () => {
    expect(['US', 'usa', 'United States', ' united states of america ']
      .map(normaliseCountry)).toEqual(['US', 'US', 'US', 'US']);
  });

  it('is outside when the countries differ', () => {
    expect(isOutsideWoCountry('CA', 'US')).toBe(true);
  });

  it("is outside when the user's country is not found", () => {
    expect(isOutsideWoCountry('', 'USA')).toBe(true);
  });

  it('is inside in the same country', () => {
    expect(isOutsideWoCountry('United States', 'us')).toBe(false);
  });

  it("keeps the device start when the work order's country is unknown", () => {
    expect(isOutsideWoCountry('CA', '')).toBe(false);
  });
});

describe('openWoRoute', () => {
  const deps = overrides => ({
    loadWorkOrders: jest.fn(async () => [wo('1', HOUSTON), wo('2', AUSTIN)]),
    getPosition: jest.fn(async () => ({latitude: 30.25, longitude: -97.75})),
    geocodeChunk: jest.fn(async addresses => addresses.map(() => null)),
    reverseCountry: jest.fn(async () => 'US'),
    openUrl: jest.fn(async () => {}),
    ...overrides,
  });

  it('loads the work orders and the position in parallel', async () => {
    let releaseLoad;
    const d = deps({loadWorkOrders: jest.fn(() => new Promise(r => { releaseLoad = r; }))});
    const run = openWoRoute(d);
    await Promise.resolve();
    expect(d.getPosition).toHaveBeenCalled();
    releaseLoad([wo('1', AUSTIN)]);
    await run;
  });

  it('opens the nearest-ordered route with no origin', async () => {
    const d = deps();
    const {url, notes} = await openWoRoute(d);
    expect(d.openUrl).toHaveBeenCalledWith(url);
    const p = params(url);
    expect(p.has('origin')).toBe(false);
    expect(p.get('waypoints')).toBe(point(AUSTIN));
    expect(p.get('destination')).toBe(point(HOUSTON));
    expect(notes).toEqual([]);
  });

  it('reports a load failure and opens nothing', async () => {
    const d = deps({loadWorkOrders: jest.fn().mockRejectedValue(new Error('500'))});
    const {url, notes} = await openWoRoute(d);
    expect(url).toBeNull();
    expect(d.openUrl).not.toHaveBeenCalled();
    expect(notes).toEqual([{code: ROUTE_NOTES.LOAD_FAILED}]);
  });

  it('reports no locations and opens nothing', async () => {
    const d = deps({loadWorkOrders: jest.fn(async () => [wo('1'), wo('2', {latitude: 0, longitude: 0})])});
    const {url, notes} = await openWoRoute(d);
    expect(url).toBeNull();
    expect(d.openUrl).not.toHaveBeenCalled();
    expect(notes).toEqual([{code: ROUTE_NOTES.NO_LOCATIONS}]);
  });

  it('still opens the route when location is denied', async () => {
    const d = deps({getPosition: jest.fn(async () => null)});
    const {url} = await openWoRoute(d);
    expect(d.openUrl).toHaveBeenCalledWith(url);
    expect(params(url).has('origin')).toBe(false);
    // No position: no country check, and the list's first work order starts the order.
    expect(d.reverseCountry).not.toHaveBeenCalled();
    expect(params(url).get('waypoints')).toBe(point(HOUSTON));
  });

  it('still opens the route when the position lookup throws', async () => {
    const d = deps({getPosition: jest.fn().mockRejectedValue(new Error('timeout'))});
    await openWoRoute(d);
    expect(d.openUrl).toHaveBeenCalled();
  });

  it('abroad, sets origin to the work order nearest the user', async () => {
    const d = deps({
      getPosition: jest.fn(async () => TORONTO),
      reverseCountry: jest.fn(async p => (p.latitude === TORONTO.latitude ? 'CA' : 'US')),
    });
    const {url, notes} = await openWoRoute(d);
    const p = params(url);
    // From Toronto, Houston is nearer than Austin.
    expect(p.get('origin')).toBe(point(HOUSTON));
    expect(p.get('destination')).toBe(point(AUSTIN));
    expect(notes).toEqual([{code: ROUTE_NOTES.ABROAD}]);
  });

  it('abroad with a division address: the route starts at the division, stops nearest-first from it', async () => {
    const getDivisionStart = jest.fn(async () => DALLAS);
    const d = deps({
      getPosition: jest.fn(async () => TORONTO),
      reverseCountry: jest.fn(async p => (p.latitude === TORONTO.latitude ? 'CA' : 'US')),
      getDivisionStart,
    });
    const {url, notes} = await openWoRoute(d);
    const p = params(url);
    // From Dallas, Austin is nearer than Houston.
    expect(p.get('origin')).toBe(point(DALLAS));
    expect(p.get('waypoints')).toBe(point(AUSTIN));
    expect(p.get('destination')).toBe(point(HOUSTON));
    expect(notes).toEqual([{code: ROUTE_NOTES.ABROAD_DIVISION}]);
  });

  it('abroad, the division has no location (or its lookup fails): the nearest work order starts it', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    for (const getDivisionStart of [jest.fn(async () => null), jest.fn().mockRejectedValue(new Error('offline'))]) {
      const d = deps({
        getPosition: jest.fn(async () => TORONTO),
        reverseCountry: jest.fn(async p => (p.latitude === TORONTO.latitude ? 'CA' : 'US')),
        getDivisionStart,
      });
      const {url, notes} = await openWoRoute(d);
      expect(params(url).get('origin')).toBe(point(HOUSTON));
      expect(notes).toEqual([{code: ROUTE_NOTES.ABROAD}]);
    }
    console.error.mockRestore();
  });

  it('in the same country: the division is not asked and the route starts where the user is', async () => {
    const getDivisionStart = jest.fn(async () => DALLAS);
    const {url} = await openWoRoute(deps({getDivisionStart}));
    expect(getDivisionStart).not.toHaveBeenCalled();
    expect(params(url).has('origin')).toBe(false);
  });

  it('keeps the device start when a country lookup fails', async () => {
    const d = deps({
      getPosition: jest.fn(async () => TORONTO),
      reverseCountry: jest.fn().mockRejectedValue(new Error('vtapi down')),
    });
    const {url} = await openWoRoute(d);
    expect(params(url).has('origin')).toBe(false);
  });

  it('notes the stop cap and the work orders with no location', async () => {
    const many = Array.from({length: 12}, (_, i) => wo(String(i), {latitude: 30 + i / 10, longitude: -97}));
    const d = deps({loadWorkOrders: jest.fn(async () => [...many, wo('x'), wo('y')])});
    const {notes} = await openWoRoute(d);
    expect(notes).toEqual([
      {code: ROUTE_NOTES.TOO_MANY_STOPS, shown: MAX_ROUTE_STOPS, total: 12},
      {code: ROUTE_NOTES.NO_LOCATION_COUNT, count: 2},
    ]);
  });

  it('reports when Google Maps cannot be opened', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const d = deps({openUrl: jest.fn().mockRejectedValue(new Error('no handler'))});
    const {url, notes} = await openWoRoute(d);
    expect(url).toBeNull();
    expect(notes).toEqual([{code: ROUTE_NOTES.OPEN_FAILED}]);
    console.error.mockRestore();
  });
});
