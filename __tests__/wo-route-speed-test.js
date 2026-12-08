/* eslint-env jest */
// The Work Orders list's car button opens Maps quickly: the device position
// is a quick, recent fix (not a fresh high-accuracy GPS one), and the button
// shows a spinner while the route loads.
import React from 'react';
import {ActivityIndicator, PermissionsAndroid} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import Geolocation from 'react-native-geolocation-service';
import {getDevicePosition} from '../src/services/GeoService';
import WoListSearchHeader from '../src/screens/workorder/workorder/WoListSearchHeader';
import {work_order_test_ids as ids} from '../src/utils/AutomationTestId';

jest.mock('../src/services/ApiClient', () => ({ninePackApi: {get: jest.fn(), post: jest.fn()}}));
jest.mock('react-native-geolocation-service', () => ({
  getCurrentPosition: jest.fn(),
  requestAuthorization: jest.fn(async () => 'granted'),
}));

const DUMMY_POINT = {latitude: 30.2672, longitude: -97.7431};

afterEach(() => jest.useRealTimers());

beforeEach(() => {
  jest.clearAllMocks();
  jest
    .spyOn(PermissionsAndroid, 'requestMultiple')
    .mockResolvedValue({'android.permission.ACCESS_FINE_LOCATION': 'granted'});
});

it('asks for a quick, recent position: not high accuracy, a cached fix up to 10 minutes old, 3 s at most', async () => {
  Geolocation.getCurrentPosition.mockImplementation(ok => ok({coords: DUMMY_POINT}));
  await expect(getDevicePosition()).resolves.toEqual(DUMMY_POINT);
  const options = Geolocation.getCurrentPosition.mock.calls[0][2];
  expect(options).toEqual({enableHighAccuracy: false, timeout: 3000, maximumAge: 600000});
});

it('failure: no position in time gives null, and never waits much past 3 s', async () => {
  jest.useFakeTimers();
  Geolocation.getCurrentPosition.mockImplementation(() => {});
  const pending = getDevicePosition();
  // The permission check answers first; then the wait starts.
  for (let i = 0; i < 5 && !Geolocation.getCurrentPosition.mock.calls.length; i += 1) {
    await Promise.resolve();
  }
  expect(Geolocation.getCurrentPosition).toHaveBeenCalled();
  jest.advanceTimersByTime(4000);
  await expect(pending).resolves.toBeNull();
});

it('failure: location denied gives null without asking for a position', async () => {
  // Denied on either platform (Jest runs as iOS).
  PermissionsAndroid.requestMultiple.mockResolvedValue({});
  Geolocation.requestAuthorization.mockResolvedValueOnce('denied');
  await expect(getDevicePosition()).resolves.toBeNull();
  expect(Geolocation.getCurrentPosition).not.toHaveBeenCalled();
});

describe('the car button', () => {
  const render = routeLoading => {
    let tree;
    act(() => {
      tree = renderer.create(
        <WoListSearchHeader
          search=""
          onSearchChange={() => {}}
          onCalendarPress={() => {}}
          onVehiclePress={() => {}}
          showRouteButton={true}
          routeLoading={routeLoading}
          onFilterPress={() => {}}
          isOnline={true}
        />,
      );
    });
    return tree;
  };

  it('shows a spinner in place of the car while the route loads', () => {
    const tree = render(true);
    expect(tree.root.findAllByType(ActivityIndicator)).toHaveLength(1);
    expect(tree.root.findAll(n => n.props?.testID === ids.wo_route_loading).length).toBeGreaterThan(0);
    act(() => tree.unmount());
  });

  it('shows the car, no spinner, when nothing is loading', () => {
    const tree = render(false);
    expect(tree.root.findAllByType(ActivityIndicator)).toHaveLength(0);
    act(() => tree.unmount());
  });
});
