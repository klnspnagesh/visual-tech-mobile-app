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
// softBody / softLayers: the Colors "Soft primary" and "Soft layers" switches
// (see softenBodyColor, softLayers). Stored on this device only, like the
// sources; they aren't part of the user's saved colours.
const paletteFor = (sources, softBody = false, softLayers = false) =>
  buildThemePalette(resolveThemeColors(sources), {softBody, softLayers});

export const useThemeColorStore = create(
  persist(
    set => ({
      sources: {},
      softBody: false,
      softLayers: false,
      palette: DEFAULT_THEME_PALETTE,

      setThemeSources: sources =>
        set(state => ({
          sources: sources ?? {},
          palette: paletteFor(sources, state.softBody, state.softLayers),
        })),

      setSoftBody: softBody =>
        set(state => ({
          softBody: !!softBody,
          palette: paletteFor(state.sources, !!softBody, state.softLayers),
        })),

      // Kept as chosen while Soft primary is off; the palette only uses it on
      // top of Soft primary.
      setSoftLayers: softLayers =>
        set(state => ({
          softLayers: !!softLayers,
          palette: paletteFor(state.sources, state.softBody, !!softLayers),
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
      partialize: state => ({
        sources: state.sources,
        softBody: state.softBody,
        softLayers: state.softLayers,
      }),
      onRehydrateStorage: () => state => {
        useThemeColorStore.setState({
          palette: paletteFor(state?.sources, state?.softBody, state?.softLayers),
        });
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
  const user = pickThemeColors(colors);
  // Unchanged colours keep the palette, so its subscribers don't all re-render.
  if (JSON.stringify(user) === JSON.stringify(pickThemeColors(sources?.user))) return;
  setThemeSources({ ...sources, user });
};

/** What applies without the user's colours: Division -> Sponsor -> default (web's userColorDefaults). */
export const useUserColorDefaults = () => {
  const sources = useThemeColorStore(state => state.sources);
  return useMemo(() => resolveThemeColors({ ...sources, user: null }), [sources]);
};

// Bumped on every clear (logout), so a colour fetch started before it can tell
// its answer belongs to the session that ended.
let clearCount = 0;
export const themeColorsClearCount = () => clearCount;

export const clearThemeColors = () => {
  clearCount += 1;
  useThemeColorStore.getState().clearThemeColors();
};

/** The resolved palette (body/header/tertiary and their text colours). */
export const useThemeColors = () => useThemeColorStore(state => state.palette);

export const getThemeColors = () => useThemeColorStore.getState().palette;

/** The Colors "Soft primary" switch: [on, setOn]. */
export const useSoftBody = () => [
  useThemeColorStore(state => state.softBody),
  useThemeColorStore(state => state.setSoftBody),
];

/** The Colors "Soft layers" switch: [chosen, setChosen] (applies with Soft primary). */
export const useSoftLayers = () => [
  useThemeColorStore(state => state.softLayers),
  useThemeColorStore(state => state.setSoftLayers),
];
