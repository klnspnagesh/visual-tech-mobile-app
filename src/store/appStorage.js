/**
 * The app's key/value storage, on MMKV. Replaces AsyncStorage.
 *
 * Two ways in:
 *
 * - `appStorage` (default export) has AsyncStorage's API: getItem, setItem,
 *   removeItem, getAllKeys, multiRemove, clear, all returning promises. Code
 *   that used AsyncStorage only changes its import.
 * - `persistStorage` is for zustand `persist` (`createJSONStorage(() =>
 *   persistStorage)`). Once storage is ready it answers synchronously, so a
 *   persisted store is filled at import, before the first render, instead of a
 *   moment later.
 *
 * Everything lives in its own MMKV instance (`app-storage`), separate from
 * `visual-tech-storage` (session flags, subscribed packages, text size), so
 * logout can clear this one the way it cleared AsyncStorage without resetting
 * those.
 *
 * Moving existing data: the first launch after the update copies every
 * AsyncStorage key into MMKV once, then sets MIGRATED_FLAG. Until the copy has
 * finished, every read and write waits for it, so nothing reads an empty MMKV
 * (APP_MODE would fall back to production) and nothing written early is
 * overwritten by an older copied value. If the copy fails, this launch keeps
 * using AsyncStorage and the copy is retried on the next launch. AsyncStorage
 * itself is left as it was, so a rollback to the previous build still finds its
 * data; logout clears both.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createMMKV } from 'react-native-mmkv';

export const APP_STORAGE_ID = 'app-storage';
export const MIGRATED_FLAG = '__appStorage.migratedFromAsyncStorage';
const APP_MODE_KEY = 'APP_MODE';

let mmkv = null;
try {
  mmkv = createMMKV({ id: APP_STORAGE_ID });
} catch (error) {
  // Never let a storage failure stop the app booting: fall back to
  // AsyncStorage, which is what the app used before.
  console.warn('[appStorage] MMKV unavailable, using AsyncStorage:', error);
}

// react-native-mmkv 4 renamed delete() to remove().
const mmkvRemove = key => (typeof mmkv.remove === 'function' ? mmkv.remove(key) : mmkv.delete(key));

const mmkvGet = key => mmkv.getString(key) ?? null;

// AsyncStorage only stored strings; keep values as strings so readers that
// JSON.parse or compare with 'true' behave as before.
const mmkvSet = (key, value) => mmkv.set(key, typeof value === 'string' ? value : String(value));

// 'mmkv' or 'async' once decided; null while the first-launch copy runs.
let backend = null;
let ready = null;

const copyFromAsyncStorage = async () => {
  const startedAt = Date.now();
  try {
    const keys = await AsyncStorage.getAllKeys();
    const pairs = keys.length > 0 ? await AsyncStorage.multiGet(keys) : [];
    let copied = 0;
    pairs.forEach(([key, value]) => {
      if (value != null && !mmkv.contains(key)) {
        mmkvSet(key, value);
        copied += 1;
      }
    });
    mmkvSet(MIGRATED_FLAG, '1');
    if (__DEV__) {
      console.log(`[appStorage] copied ${copied} of ${keys.length} AsyncStorage keys to MMKV in ${Date.now() - startedAt} ms`);
    }
    return true;
  } catch (error) {
    console.warn('[appStorage] copy from AsyncStorage failed; using AsyncStorage this launch, retrying next launch:', error);
    return false;
  }
};

const start = () => {
  if (!mmkv) {
    backend = 'async';
  } else if (mmkvGet(MIGRATED_FLAG) === '1') {
    backend = 'mmkv';
  } else {
    ready = copyFromAsyncStorage().then(ok => {
      backend = ok ? 'mmkv' : 'async';
    });
  }
};
start();

// Runs fn now when storage is ready (its result is returned as is, so MMKV
// reads stay synchronous), otherwise once the first-launch copy has finished.
// Calls made while waiting run in the order they were made.
const whenReady = fn => (backend ? fn() : ready.then(fn));

/** Which store is answering: 'mmkv', 'async', or null while the first-launch copy runs. */
export const getStorageBackend = () => backend;

/** Resolves once storage is ready. */
export const whenStorageReady = () => (backend ? Promise.resolve() : ready);

/** For zustand persist. Synchronous once ready; a promise during the first-launch copy. */
export const persistStorage = {
  getItem: key => whenReady(() => (backend === 'mmkv' ? mmkvGet(key) : AsyncStorage.getItem(key))),
  setItem: (key, value) => whenReady(() => (backend === 'mmkv' ? mmkvSet(key, value) : AsyncStorage.setItem(key, value))),
  removeItem: key => whenReady(() => (backend === 'mmkv' ? mmkvRemove(key) : AsyncStorage.removeItem(key))),
};

const getAllKeys = () => whenReady(() => (backend === 'mmkv' ? mmkv.getAllKeys().filter(key => key !== MIGRATED_FLAG) : AsyncStorage.getAllKeys()));

const multiRemove = keys =>
  whenReady(() => {
    if (backend === 'mmkv') {
      keys.forEach(mmkvRemove);
      return undefined;
    }
    return AsyncStorage.multiRemove(keys);
  });

/** AsyncStorage's API, on MMKV. */
const appStorage = {
  getItem: async key => persistStorage.getItem(key),
  setItem: async (key, value) => {
    await persistStorage.setItem(key, value);
  },
  removeItem: async key => {
    await persistStorage.removeItem(key);
  },
  getAllKeys: async () => getAllKeys(),
  multiRemove: async keys => {
    await multiRemove(keys);
  },
  clear: async () => {
    await multiRemove(await getAllKeys());
  },
};

/**
 * Logout: removes every key except APP_MODE (the backend environment), as the
 * AsyncStorage version did. Also clears what is left in AsyncStorage from
 * before the update, so a previous user's data doesn't stay on the phone.
 */
export const clearAppStorageExceptMode = async () => {
  const keys = await appStorage.getAllKeys();
  await appStorage.multiRemove(keys.filter(key => key !== APP_MODE_KEY));
  if (backend === 'mmkv') {
    const legacyKeys = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(legacyKeys.filter(key => key !== APP_MODE_KEY));
  }
};

export default appStorage;
