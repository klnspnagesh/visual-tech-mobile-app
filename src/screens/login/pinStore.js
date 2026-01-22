
// pinStore.js
import * as Keychain from 'react-native-keychain';

// Service names isolate records in Keychain/Keystore
const PIN_SERVICE = 'ninepack_pin_v1';

export async function setPassCodePin(pin) {
  // Phase 1: store raw PIN (fast). Phase 2: swap to salted hash (see below).
  await Keychain.setGenericPassword('passcode_pin', pin, {
    service: PIN_SERVICE,
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED,
  });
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

export async function hasPassCodePin() {
  return !!(await getPassCodePin());
}
