/* eslint-env jest */
// src/store/appStorage.js: AsyncStorage's API on MMKV, with a one-time copy of
// the existing AsyncStorage data on the first launch after the update.
//
// Each test is one app launch: a fresh module registry, so appStorage runs its
// startup again against the MMKV and AsyncStorage contents the test sets up.

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

const APP_STORAGE_ID = 'app-storage';
const MIGRATED_FLAG = '__appStorage.migratedFromAsyncStorage';

// atStart runs synchronously right after appStorage loads, before the
// first-launch copy (if any) has had a chance to finish; its return value is
// handed back as env.started.
const launch = async ({ legacy = {}, mmkv = {}, otherMmkv = {}, failCopy = false, atStart } = {}) => {
  let env;
  await jest.isolateModulesAsync(async () => {
    const asyncModule = require('@react-native-async-storage/async-storage');
    const AsyncStorage = asyncModule.default || asyncModule;
    await AsyncStorage.clear();
    const entries = Object.entries(legacy);
    if (entries.length > 0) {
      await AsyncStorage.multiSet(entries);
    }
    const { createMMKV } = require('react-native-mmkv');
    const appMmkv = createMMKV({ id: APP_STORAGE_ID });
    Object.entries(mmkv).forEach(([key, value]) => appMmkv.set(key, value));
    const visualTech = createMMKV({ id: 'visual-tech-storage' });
    Object.entries(otherMmkv).forEach(([key, value]) => visualTech.set(key, value));
    // Only calls appStorage makes from here on count.
    jest.clearAllMocks();
    if (failCopy) {
      AsyncStorage.getAllKeys.mockRejectedValueOnce(new Error('disk I/O error'));
    }
    const storage = require('../src/store/appStorage');
    env = { AsyncStorage, appMmkv, visualTech, storage, appStorage: storage.default };
    env.started = atStart ? atStart(env) : undefined;
  });
  return env;
};

describe('appStorage', () => {
  test('first launch after the update copies every AsyncStorage key into MMKV', async () => {
    const { storage, appStorage, appMmkv, started } = await launch({
      legacy: {
        APP_MODE: 'staging',
        'login-details-storage': '{"state":{"user_id":7},"version":0}',
        'appliedEdits:wo': '{"91":"2026-11-20"}',
      },
      atStart: ({ storage: s }) => s.getStorageBackend(),
    });

    expect(started).toBeNull();
    await storage.whenStorageReady();

    expect(storage.getStorageBackend()).toBe('mmkv');
    expect(appMmkv.getString('APP_MODE')).toBe('staging');
    expect(appMmkv.getString('appliedEdits:wo')).toBe('{"91":"2026-11-20"}');
    expect(appMmkv.getString(MIGRATED_FLAG)).toBe('1');
    expect(await appStorage.getItem('login-details-storage')).toBe('{"state":{"user_id":7},"version":0}');
  });

  test('reads and writes made during the copy wait for it, and a write is never overwritten by the copy', async () => {
    const { storage, appMmkv, started } = await launch({
      legacy: { APP_MODE: 'staging', theme: 'old' },
      atStart: ({ storage: s, appStorage: a }) => ({
        backend: s.getStorageBackend(),
        syncRead: s.persistStorage.getItem('APP_MODE'),
        modeRead: a.getItem('APP_MODE'),
        themeWrite: a.setItem('theme', 'new'),
      }),
    });

    // Issued while the copy was still running: nothing answered from an empty MMKV.
    expect(started.backend).toBeNull();
    expect(started.syncRead).toBeInstanceOf(Promise);
    expect(await started.syncRead).toBe('staging');
    expect(await started.modeRead).toBe('staging');
    await started.themeWrite;
    await storage.whenStorageReady();
    expect(appMmkv.getString('theme')).toBe('new');
  });

  test('a value already in MMKV is kept rather than replaced by the AsyncStorage copy', async () => {
    const { storage, appMmkv } = await launch({ legacy: { APP_MODE: 'staging' }, mmkv: { APP_MODE: 'dev' } });

    await storage.whenStorageReady();

    expect(appMmkv.getString('APP_MODE')).toBe('dev');
  });

  test('later launches read MMKV synchronously and never touch AsyncStorage', async () => {
    const { storage, AsyncStorage } = await launch({
      legacy: { APP_MODE: 'staging' },
      mmkv: { [MIGRATED_FLAG]: '1', APP_MODE: 'dev' },
    });

    expect(storage.getStorageBackend()).toBe('mmkv');
    expect(storage.persistStorage.getItem('APP_MODE')).toBe('dev');
    expect(AsyncStorage.getAllKeys).not.toHaveBeenCalled();
    expect(AsyncStorage.getItem).not.toHaveBeenCalled();
  });

  test('a persisted zustand store is filled at creation on later launches', async () => {
    const { storage } = await launch({
      mmkv: {
        [MIGRATED_FLAG]: '1',
        'theme-colors-storage': '{"state":{"sources":{"user":"#123456"}},"version":0}',
      },
    });

    const useStore = create(
      persist(() => ({ sources: {} }), {
        name: 'theme-colors-storage',
        storage: createJSONStorage(() => storage.persistStorage),
      }),
    );

    expect(useStore.persist.hasHydrated()).toBe(true);
    expect(useStore.getState().sources).toEqual({ user: '#123456' });
  });

  test('if the copy fails, this launch uses AsyncStorage and the copy is retried next launch', async () => {
    const { storage, appStorage, appMmkv } = await launch({ legacy: { APP_MODE: 'staging' }, failCopy: true });

    await storage.whenStorageReady();

    expect(storage.getStorageBackend()).toBe('async');
    expect(await appStorage.getItem('APP_MODE')).toBe('staging');
    expect(appMmkv.contains(MIGRATED_FLAG)).toBe(false);
  });

  test('logout keeps APP_MODE, clears everything else in both stores, and leaves visual-tech-storage alone', async () => {
    const { storage, appStorage, appMmkv, AsyncStorage, visualTech } = await launch({
      legacy: { APP_MODE: 'staging', 'login-details-storage': '{"state":{}}' },
      otherMmkv: { 'appScale.fontStep': '2' },
    });
    await storage.whenStorageReady();
    await appStorage.setItem('summaryPdf:work_order_id:1', 'wo_1.pdf');

    await storage.clearAppStorageExceptMode();

    expect(await appStorage.getAllKeys()).toEqual(['APP_MODE']);
    expect(appMmkv.getString(MIGRATED_FLAG)).toBe('1');
    expect(await AsyncStorage.getAllKeys()).toEqual(['APP_MODE']);
    expect(visualTech.getString('appScale.fontStep')).toBe('2');
  });

  test('values are stored as strings, as AsyncStorage stored them', async () => {
    const { appStorage } = await launch({ mmkv: { [MIGRATED_FLAG]: '1' } });

    await appStorage.setItem('API_LOGS_ENABLED', true);

    expect(await appStorage.getItem('API_LOGS_ENABLED')).toBe('true');
    expect(await appStorage.getItem('missing')).toBeNull();
  });
});
