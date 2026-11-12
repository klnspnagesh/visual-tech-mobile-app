
// pinStore.js
import * as Keychain from 'react-native-keychain';
import { useEffect, useState } from 'react';

const PIN_SERVICE = 'ninepack_pin_v1';
const FEATURE_FLAGS_SERVICE = 'ninepack_feature_flags_v1';
const TOKEN_SERVICE = 'ninepack_token_v1';
const LICENSE_SERVICE = 'ninepack_all_licenses_v1';

let licenseCache = null;

export const useFeatureFlags = () => {
  const [features, setFeatures] = useState(null);

  useEffect(() => {
    const load = async () => {
      const data = await getFeatureFlags();
      setFeatures(data);
    };

    load();
  }, []);

  return features;
};
// Service names isolate records in Keychain/Keystore

export async function setPassCodePin(pin) {
  // Phase 1: store raw PIN (fast). Phase 2: swap to salted hash (see below).
  await Keychain.setGenericPassword('passcode_pin', pin, {
    service: PIN_SERVICE,
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED,
  });
}
export async function getFeatureFlags() {
  try {
    const creds = await Keychain.getGenericPassword({
      service: FEATURE_FLAGS_SERVICE,
    });

    return creds ? JSON.parse(creds.password) : null;
  } catch (e) {
    console.error('Failed to read feature flags', e);
    return null;
  }
}

export async function getPassCodePin() {
  try {
    const creds = await Keychain.getGenericPassword({ service: PIN_SERVICE });
    return creds ? creds.password : null;
  } catch {
    return null;
  }
}

export async function removePassCodePin() {
  try {
    await Keychain.resetGenericPassword({ service: PIN_SERVICE });
  } catch {}
}
export async function removeFeatureFlags() {
  try {
    await Keychain.resetGenericPassword({
      service: FEATURE_FLAGS_SERVICE,
    });
    return true; 
  } catch {}
}
export async function hasPassCodePin() {
  return !!(await getPassCodePin());
}


// Store the API Token 
export async function setAuthToken(token) {
  try {
    await Keychain.setGenericPassword('auth_token', token, {
      service: TOKEN_SERVICE,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED, // only accessible when device is unlocked
    });
    return true;
  } catch (e) {
    console.error('Failed to store token', e);
    return false;
  }
}

export async function getAuthToken() {
  try {
    const creds = await Keychain.getGenericPassword({ service: TOKEN_SERVICE });
    return creds ? creds.password : null;
  } catch (e) {
    console.error('Failed to get token', e);
    return null;
  }
}

export async function removeAuthToken() {
  try {
    await Keychain.resetGenericPassword({ service: TOKEN_SERVICE });
    return true;
  } catch (e) {
    console.error('Failed to remove token', e);
    return false;
  }
}

// Save all keys (Keychain + memory)
export const setAllLicenseKeys = async (keys) => {
  await Keychain.setGenericPassword('licenses', JSON.stringify(keys), {
    service: LICENSE_SERVICE,
  });

  licenseCache = keys; // keep in memory
};

// Load from Keychain (used on app restart)
export const initLicenseCache = async () => {
  if (!licenseCache) {
    const creds = await Keychain.getGenericPassword({
      service: LICENSE_SERVICE,
    });

    licenseCache = creds ? JSON.parse(creds.password) : null;
  }

  return licenseCache;
};

// Get single key (MAIN METHOD)
export const getLicense = (key) => {
  return licenseCache?.[key] || null;
};

export const getSharePin = () => {
  const pin = getLicense('pdF_SECRET_PIN');
  return pin == null ? "1234" : String(pin);
};

// Clear cache (logout)
export const clearLicenseCache = () => {
  licenseCache = null;
};

// Optional: remove from Keychain
export const removeAllLicenseKeys = async () => {
  await Keychain.resetGenericPassword({
    service: LICENSE_SERVICE,
  });

  licenseCache = null;
};
