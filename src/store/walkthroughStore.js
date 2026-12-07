import {create} from 'zustand';
import {createMMKV} from 'react-native-mmkv';
import {fetchUserSettings, updateUserSettingsSection} from '../services/UserSettingsService';
import {useLoginDetailsStore} from './globalStore';
import Strings from '../utils/Strings';

/**
 * =========================================================
 * PAGE TUTORIALS (WALKTHROUGHS) - STATE
 * =========================================================
 *
 * The user's choices live in their settings document on the API
 * (setting_data.tutorials, see UserSettingsService.js), the same one the web
 * uses, so "Page Tutorials Off" follows the user between web and mobile:
 *
 *   enabled    false turns every tour off (default: on)
 *   dismissed  tour ids the user ticked "Don't show this again" on. Mobile
 *              tours have their own ids (mobile_*), as their screens and copy
 *              differ from the web's.
 *
 * MMKV keeps a per-user copy so the choice holds offline and is known before
 * the API answers. A change made while the API can't be reached is marked
 * pending and pushed (over the server's copy) the next time it loads.
 */

const STORAGE_ID = 'visual-tech-storage';
const SECTION = 'tutorials';
const cacheKey = userId => `walkthrough.${userId}`;

let storage = null;
try {
  storage = createMMKV({id: STORAGE_ID});
} catch (error) {
  console.warn('[walkthroughStore] MMKV unavailable, tour choices will not persist offline:', error);
}

const currentUserId = () => useLoginDetailsStore.getState()?.[Strings.USER_ID] ?? null;

const cleanList = list =>
  Array.isArray(list) ? [...new Set(list.filter(id => typeof id === 'string'))] : null;

const readCache = userId => {
  try {
    const raw = userId != null ? storage?.getString(cacheKey(userId)) : null;
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      enabled: parsed.enabled !== false,
      dismissed: cleanList(parsed.dismissed) || [],
      pending: !!parsed.pending,
    };
  } catch {
    return {enabled: true, dismissed: [], pending: false};
  }
};

const writeCache = (userId, value) => {
  try {
    if (userId != null) storage?.set(cacheKey(userId), JSON.stringify(value));
  } catch {
    // Cache only: the server copy still holds the choice.
  }
};

export const useWalkthroughStore = create((set, get) => ({
  userId: null,
  enabled: true,
  dismissed: [],
  // True once the server copy (or, if it can't be reached, the cached copy)
  // has been read for this user. Tours wait for it, so a tour the user opted
  // out of on another device doesn't flash open first.
  resolved: false,
  // True once the server copy was read. Until then each ensureLoaded (a tour
  // mounting, the drawer opening) tries again, e.g. after coming back online.
  fromServer: false,
  loading: false,
  // The settings drawer is open (set by SettingsDrawerContent). Tours wait
  // for it to close, so switching Page Tutorials on doesn't open a tour on
  // top of the drawer.
  drawerOpen: false,
  setDrawerOpen: open => set({drawerOpen: !!open}),
  // Whether the drawer shows Clock In / Clock Out (it does once the server
  // returned the clock text). null until the drawer has fetched it; the
  // "Your menu" step then goes by the connection, as that fetch needs one.
  drawerClockShown: null,
  setDrawerClockShown: shown => set({drawerClockShown: shown == null ? null : !!shown}),
  // Bumped by "Tutorials" in a screen's menu: the tour of the screen on show
  // runs now, even if tutorials are off or it was dismissed (Walkthrough.jsx).
  tourRequest: 0,
  requestTour: () => set(state => ({tourRequest: state.tourRequest + 1})),

  ensureLoaded: async () => {
    const userId = currentUserId();
    const state = get();
    const sameUser = state.userId === userId;
    if (sameUser && (state.fromServer || state.loading)) return;

    const cached = readCache(userId);
    if (sameUser && state.resolved) {
      set({loading: true});
    } else {
      set({
        userId,
        enabled: cached.enabled,
        dismissed: cached.dismissed,
        resolved: false,
        fromServer: false,
        loading: true,
      });
    }

    const doc = await fetchUserSettings();
    if (get().userId !== userId) return; // logged out / switched user meanwhile
    if (!doc) {
      set({resolved: true, loading: false});
      return;
    }

    const server = doc[SECTION] || {};
    const serverDismissed = cleanList(server.dismissed);
    let next;
    if (cached.pending) {
      next = {enabled: cached.enabled, dismissed: cached.dismissed};
    } else {
      next = {
        enabled: server.enabled !== false,
        // No list on the server yet: keep what this device has.
        dismissed: serverDismissed ?? cached.dismissed,
      };
    }
    set({...next, resolved: true, fromServer: true, loading: false});
    writeCache(userId, {...next, pending: cached.pending});

    const needsPush = cached.pending || (serverDismissed === null && next.dismissed.length > 0);
    if (needsPush) get().pushToServer();
  },

  pushToServer: async () => {
    const {userId, enabled, dismissed} = get();
    const ok = await updateUserSettingsSection(SECTION, {enabled, dismissed});
    if (get().userId !== userId) return;
    // Only clear pending if nothing changed while the save was in flight.
    const now = get();
    const unchanged = now.enabled === enabled && now.dismissed === dismissed;
    writeCache(userId, {enabled: now.enabled, dismissed: now.dismissed, pending: !ok || !unchanged});
  },

  saveChoice: patch => {
    const userId = get().userId ?? currentUserId();
    set({...patch, userId});
    const {enabled, dismissed} = get();
    writeCache(userId, {enabled, dismissed, pending: true});
    get().pushToServer();
  },

  setEnabled: enabled => get().saveChoice({enabled: !!enabled}),

  setDismissed: (tourId, dismissed) => {
    const ids = get().dismissed.filter(id => id !== tourId);
    if (dismissed) ids.push(tourId);
    get().saveChoice({dismissed: ids});
  },

  /** "Show all tutorials again": clears every "Don't show this again". */
  resetDismissed: () => get().saveChoice({dismissed: []}),
}));
