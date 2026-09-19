/* eslint-env jest */

// MMKV is a Nitro/TurboModule: importing it outside a running app throws
// before any of our code gets a chance to guard the call. An in-memory stand-in
// keeps the synchronous get/set contract the scale store relies on.
jest.mock('react-native-mmkv', () => {
  const store = new Map();
  return {
    createMMKV: () => ({
      set: (key, value) => store.set(key, String(value)),
      getString: key => (store.has(key) ? store.get(key) : undefined),
      delete: key => store.delete(key),
      contains: key => store.has(key),
      clearAll: () => store.clear(),
    }),
  };
});
