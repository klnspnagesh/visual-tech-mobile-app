import { useMemo } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_THEME_PALETTE,
  buildThemePalette,
  loginHasUserSetting,
  pickThemeColors,
  resolveThemeColors,
  themeSourcesFromLogin,
} from '../theme/themeColors';

// Tenant coloration (see src/theme/themeColors.js). Only the login's three
// colour sources are persisted, so an offline relaunch keeps the tenant's
// colours; the palette is always recomputed from them, never replayed - the
// same self-healing web does in restoreSavedTheme.
const paletteFor = sources => buildThemePalette(resolveThemeColors(sources));

export const useThemeColorStore = create(
  persist(
    set => ({
      sources: {},
      palette: DEFAULT_THEME_PALETTE,

      setThemeSources: sources =>
        set(() => ({
          sources: sources ?? {},
          palette: paletteFor(sources),
        })),

      clearThemeColors: () =>
        set(() => ({
          sources: {},
          palette: DEFAULT_THEME_PALETTE,
        })),
    }),
    {
      name: 'theme-colors-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({ sources: state.sources }),
      onRehydrateStorage: () => state => {
        useThemeColorStore.setState({ palette: paletteFor(state?.sources) });
      },
    },
  ),
);

/**
 * Applies the colours on a /auth/login response: User -> Division -> Sponsor.
 * A response without user_setting leaves the user's colours as they were, as
 * web's setSessionUserColorsFromLogin does.
 */
export const setThemeColorsFromLogin = loginData => {
  const sources = themeSourcesFromLogin(loginData);
  if (!loginHasUserSetting(loginData)) {
    sources.user = useThemeColorStore.getState().sources?.user ?? sources.user;
  }
  useThemeColorStore.getState().setThemeSources(sources);
};

/**
 * The user's own colours after a User Profile save: the app re-themes at once,
 * as web's setSessionUserColors does. Division and sponsor stay as they were.
 */
export const setUserThemeColors = colors => {
  const { sources, setThemeSources } = useThemeColorStore.getState();
  setThemeSources({ ...sources, user: pickThemeColors(colors) });
};

/** What applies without the user's colours: Division -> Sponsor -> default (web's userColorDefaults). */
export const useUserColorDefaults = () => {
  const sources = useThemeColorStore(state => state.sources);
  return useMemo(() => resolveThemeColors({ ...sources, user: null }), [sources]);
};

export const clearThemeColors = () => {
  useThemeColorStore.getState().clearThemeColors();
};

/** The resolved palette (body/header/tertiary and their text colours). */
export const useThemeColors = () => useThemeColorStore(state => state.palette);

export const getThemeColors = () => useThemeColorStore.getState().palette;
