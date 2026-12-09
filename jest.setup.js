/* eslint-env jest */

// MMKV is a Nitro/TurboModule: importing it outside a running app throws
// before any of our code gets a chance to guard the call. An in-memory stand-in
// keeps the synchronous contract the stores rely on. As on a device, every
// createMMKV call with the same id shares one store.
jest.mock('react-native-mmkv', () => {
  const stores = new Map();
  const storeFor = id => {
    if (!stores.has(id)) stores.set(id, new Map());
    return stores.get(id);
  };
  return {
    createMMKV: ({ id = 'mmkv.default' } = {}) => {
      const store = storeFor(id);
      const remove = key => store.delete(key);
      return {
        set: (key, value) => store.set(key, String(value)),
        getString: key => (store.has(key) ? store.get(key) : undefined),
        remove,
        delete: remove,
        contains: key => store.has(key),
        getAllKeys: () => [...store.keys()],
        clearAll: () => store.clear(),
      };
    },
  };
});

// Native modules App-test touches while importing the app. Each stand-in is
// the smallest shape the importing code reads at module load.
jest.mock('react-native-orientation-locker', () => ({
  lockToPortrait: jest.fn(),
  lockToLandscape: jest.fn(),
  unlockAllOrientations: jest.fn(),
  getOrientation: jest.fn(cb => cb && cb('PORTRAIT')),
  getDeviceOrientation: jest.fn(cb => cb && cb('PORTRAIT')),
  getAutoRotateState: jest.fn(cb => cb && cb(true)),
  addOrientationListener: jest.fn(),
  removeOrientationListener: jest.fn(),
  addDeviceOrientationListener: jest.fn(),
  removeDeviceOrientationListener: jest.fn(),
  addLockListener: jest.fn(),
  removeLockListener: jest.fn(),
  removeAllListeners: jest.fn(),
}));

// The local database opens at import (SqliteMainDb, through
// SqliteStorageCompat). op-sqlite installs JSI bindings at import, so it is
// replaced by a connection whose queries succeed with no rows.
// __tests__/sqlite-storage-compat-test.js swaps in a real SQLite instead.
jest.mock('@op-engineering/op-sqlite', () => ({
  open: jest.fn(() => ({
    execute: jest.fn(() => Promise.resolve({ rows: [], rowsAffected: 0 })),
    close: jest.fn(),
  })),
}));

jest.mock('react-native-device-info', () =>
  require('react-native-device-info/jest/react-native-device-info-mock'),
);

// Many native libraries create a NativeEventEmitter for their native module
// when imported; in Jest there is no native module, which throws. One
// emitter that needs none covers them all.
jest.mock('react-native/Libraries/EventEmitter/NativeEventEmitter', () => {
  class NativeEventEmitter {
    addListener() {
      return { remove: () => {} };
    }
    removeAllListeners() {}
    removeSubscription() {}
    emit() {}
    listenerCount() {
      return 0;
    }
  }
  return { __esModule: true, default: NativeEventEmitter };
});

jest.mock('react-native-blob-util', () => {
  const fs = {
    dirs: { DocumentDir: '/docs', CacheDir: '/cache', DownloadDir: '/downloads' },
    exists: jest.fn(() => Promise.resolve(false)),
    readFile: jest.fn(() => Promise.resolve('')),
    writeFile: jest.fn(() => Promise.resolve()),
    unlink: jest.fn(() => Promise.resolve()),
    mkdir: jest.fn(() => Promise.resolve()),
    ls: jest.fn(() => Promise.resolve([])),
  };
  const api = {
    fs,
    config: jest.fn(() => api),
    fetch: jest.fn(() => Promise.resolve({ info: () => ({ status: 200 }), text: () => '', json: () => ({}) })),
    android: { actionViewIntent: jest.fn() },
    ios: { openDocument: jest.fn() },
    wrap: jest.fn(p => p),
  };
  return { __esModule: true, default: api, ...api };
});

jest.mock('react-native-fs', () => ({
  DocumentDirectoryPath: '/docs',
  CachesDirectoryPath: '/cache',
  DownloadDirectoryPath: '/downloads',
  ExternalDirectoryPath: '/external',
  TemporaryDirectoryPath: '/tmp',
  exists: jest.fn(() => Promise.resolve(false)),
  readFile: jest.fn(() => Promise.resolve('')),
  read: jest.fn(() => Promise.resolve('')),
  writeFile: jest.fn(() => Promise.resolve()),
  unlink: jest.fn(() => Promise.resolve()),
  mkdir: jest.fn(() => Promise.resolve()),
  copyFile: jest.fn(() => Promise.resolve()),
  moveFile: jest.fn(() => Promise.resolve()),
  stat: jest.fn(() => Promise.resolve({ size: 0, isFile: () => true })),
  readDir: jest.fn(() => Promise.resolve([])),
  downloadFile: jest.fn(() => ({ jobId: 1, promise: Promise.resolve({ statusCode: 200 }) })),
  stopDownload: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock'),
);

// TurboModules (new-architecture native modules) are looked up with
// getEnforcing at import and throw when the native binary is absent. Any
// module Jest has no stand-in for gets one whose methods are no-op mocks and
// whose constants are empty.
jest.mock('react-native/Libraries/TurboModule/TurboModuleRegistry', () => {
  const actual = jest.requireActual('react-native/Libraries/TurboModule/TurboModuleRegistry');
  const stand = name =>
    new Proxy(
      {},
      {
        get: (target, prop) => {
          if (prop === 'getConstants') return () => ({});
          if (prop === '__esModule' || prop === 'then') return undefined;
          if (!(prop in target)) target[prop] = jest.fn(() => Promise.resolve(null));
          return target[prop];
        },
      },
    );
  return {
    ...actual,
    get: name => actual.get(name) ?? stand(name),
    getEnforcing: name => actual.get(name) ?? stand(name),
  };
});

// Skia needs its JSI bindings at import. Every export a no-op (components
// render nothing).
jest.mock('@shopify/react-native-skia', () =>
  new Proxy(
    { __esModule: true },
    {
      get: (target, prop) => {
        if (prop in target) return target[prop];
        target[prop] = jest.fn(() => null);
        return target[prop];
      },
    },
  ),
);

// Reanimated 4 runs worklets through react-native-worklets, whose native
// module throws at import outside a device. Its shipped mock keeps the JS API.
jest.mock('react-native-worklets', () =>
  require('react-native-worklets/src/mock'),
);

// Hardware and SDK libraries the app imports at load: in Jest there is no
// camera, PDF engine, downloader or notifier. Each becomes a module whose
// every export is a no-op (components render nothing), which is all an
// import-and-render smoke test needs.
const noOpModule = () =>
  new Proxy(
    { __esModule: true },
    {
      get: (target, prop) => {
        if (prop in target) return target[prop];
        target[prop] = jest.fn(() => null);
        return target[prop];
      },
    },
  );
[
  'react-native-vision-camera',
  '@compdfkit_pdf_sdk/react_native',
  '@kesha-antonov/react-native-background-downloader',
  '@react-native-camera-roll/camera-roll',
  '@react-native-ml-kit/barcode-scanning',
  '@react-native-documents/picker',
  'rn-qr-generator',
  'react-native-compressor',
  'react-native-document-scanner-plugin',
  'react-native-exif',
  'react-native-file-viewer',
  'react-native-geolocation-service',
  'react-native-html-to-pdf',
  'react-native-image-crop-picker',
  'react-native-image-picker',
  'react-native-image-resizer',
  'react-native-keychain',
  'react-native-maps',
  'react-native-shake',
  'react-native-signature-canvas',
  'react-native-video',
  'react-native-webview',
  'react-native-email-link',
].forEach(name => jest.mock(name, noOpModule));

jest.mock('@d11/react-native-fast-image', () => {
  const FastImage = jest.fn(() => null);
  FastImage.resizeMode = { contain: 'contain', cover: 'cover', stretch: 'stretch', center: 'center' };
  FastImage.priority = { low: 'low', normal: 'normal', high: 'high' };
  FastImage.cacheControl = { immutable: 'immutable', web: 'web', cacheOnly: 'cacheOnly' };
  FastImage.preload = jest.fn();
  FastImage.clearMemoryCache = jest.fn(() => Promise.resolve());
  FastImage.clearDiskCache = jest.fn(() => Promise.resolve());
  return { __esModule: true, default: FastImage };
});
