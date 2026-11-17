import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { createMMKV } from 'react-native-mmkv';
import { mergeScreenPreferences, screenLabel, screenVisible, screenOrder } from '../utils/screenPreferences';

// Its own MMKV file rather than globalStore's: AuthService imports this store, and globalStore pulls in
// half the app, so sharing it would make an import cycle.
const mmkv = createMMKV({ id: 'visual-tech-screen-preferences' });
const mmkvStorage = {
  setItem: (name, value) => mmkv.set(name, value),
  getItem: (name) => mmkv.getString(name) ?? null,
  removeItem: (name) => mmkv.delete(name),
};

// The session's screen preferences (src/utils/screenPreferences.js). The five levels arrive from two
// calls -- the sponsor's (integration, sponsor, division: ScreenPreferenceService) and the user's
// permissions (role, user: AuthService.fetchRolePermissionsAsync) -- in either order; each call stores
// its levels and the merged result is recomputed. Persisted, so the names are right offline and after a
// restart; cleared with the rest of the session on logout.
export const useScreenPreferencesStore = create(
  persist(
    (set, get) => ({
      levels: {},
      prefs: {},
      // Only the levels passed are replaced (undefined = leave that level as it is).
      updateLevels: (levels) => {
        const next = { ...get().levels };
        Object.entries(levels || {}).forEach(([level, value]) => {
          if (value !== undefined) next[level] = value;
        });
        set({ levels: next, prefs: mergeScreenPreferences(next) });
      },
      reset: () => set({ levels: {}, prefs: {} }),
    }),
    {
      name: 'screen-preferences',
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state) => ({ levels: state.levels, prefs: state.prefs }),
    },
  ),
);

export const updateScreenPreferenceLevels = (levels) =>
  useScreenPreferencesStore.getState().updateLevels(levels);

// For components: re-renders when the preferences change.
export const useScreenPreferences = () => {
  const prefs = useScreenPreferencesStore((s) => s.prefs);
  return {
    prefs,
    label: (key) => screenLabel(key, prefs),
    visible: (key) => screenVisible(key, prefs),
    order: (key, fallback) => screenOrder(key, prefs, fallback),
  };
};
