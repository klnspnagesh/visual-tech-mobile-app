import NetInfo from '@react-native-community/netinfo';
import { Platform } from 'react-native';

const OFFLINE_STATE = {
  isConnected: false,
  isInternetReachable: false,
  type: 'none',
  details: null,
};

let _originalFetch = null;
let _originalAddEventListener = null;
const _listeners = new Set();

export function setupDevOfflineMode() {
  if (!__DEV__ || Platform.OS !== 'ios') return;

  _originalFetch = NetInfo.fetch.bind(NetInfo);
  _originalAddEventListener = NetInfo.addEventListener.bind(NetInfo);

  // Wrap addEventListener so we can track every active listener
  NetInfo.addEventListener = (listener) => {
    _listeners.add(listener);
    const unsubscribe = _originalAddEventListener(listener);
    return () => {
      _listeners.delete(listener);
      unsubscribe();
    };
  };
}

export function setForceOffline(enabled) {
  if (!__DEV__ || Platform.OS !== 'ios' || !_originalFetch) return;

  global.__FORCE_OFFLINE__ = enabled;

  if (enabled) {
    NetInfo.fetch = () => Promise.resolve(OFFLINE_STATE);
    // Notify all active addEventListener listeners immediately
    _listeners.forEach(listener => listener(OFFLINE_STATE));
  } else {
    NetInfo.fetch = _originalFetch;
    // Restore real state to all listeners
    _originalFetch().then(state => {
      _listeners.forEach(listener => listener(state));
    });
  }
}

export function isForceOffline() {
  return !!global.__FORCE_OFFLINE__;
}
