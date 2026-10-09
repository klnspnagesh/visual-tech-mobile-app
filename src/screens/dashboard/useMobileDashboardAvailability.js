import {useEffect, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {middlewareApi} from '../../services/ApiClient';
import Environment from '../../config/Environment';

// Whether this user has at least one Mobile View dashboard - the boards
// admins set up in web Settings > Dashboard > Mobile Views and grant to them.
// The Dashboard tab is only offered when there is one: dashboard.view alone
// would otherwise land people on "No mobile dashboard has been set up".
//
// Same list the dashboard itself loads (the middleware's per-user grants).
// The answer is cached per environment and returned at once when present,
// then refreshed from the network; logout clears AsyncStorage, so the cache
// with it.

const CHECK_TIMEOUT_MS = 3000;
const cacheKey = () => `dashboard_has_mobile_boards_${Environment.mode}`;

const withTimeout = promise =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), CHECK_TIMEOUT_MS)),
  ]);

/**
 * @param {boolean} enabled  dashboard.view - nothing to check without it
 * @param {boolean|null} online  null while connectivity is still unknown
 * @returns {boolean|null} null while checking
 */
export const useMobileDashboardAvailability = (enabled, online) => {
  const [hasBoards, setHasBoards] = useState(enabled ? null : false);

  useEffect(() => {
    if (!enabled) {
      setHasBoards(false);
      return undefined;
    }
    // Permission just arrived (or connectivity changed): "checking" again,
    // not a stale "no", so the landing logic waits for the real answer.
    setHasBoards(current => (current === false ? null : current));
    if (online === null) {
      return undefined;
    }
    let cancelled = false;
    const finish = value => {
      if (!cancelled) {
        setHasBoards(value);
      }
    };

    (async () => {
      const cached = await AsyncStorage.getItem(cacheKey()).catch(() => null);
      const cachedValue = cached === 'true';
      if (!online) {
        finish(cachedValue);
        return;
      }
      // A cached answer (any start after the first login, e.g. PIN unlock)
      // is used straight away so the tabs don't wait on the network; the
      // request below still refreshes it, adding or removing the tab if the
      // grants changed since.
      if (cached !== null) {
        finish(cachedValue);
      }
      try {
        const res = await withTimeout(middlewareApi.get('/Dashboard/list/mobile'));
        const rows = res?.data?.data;
        const has = res?.data?.success !== false && Array.isArray(rows) && rows.length > 0;
        AsyncStorage.setItem(cacheKey(), String(has)).catch(() => {});
        finish(has);
      } catch {
        finish(cachedValue);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled, online]);

  return hasBoards;
};
