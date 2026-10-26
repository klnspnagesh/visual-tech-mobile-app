import { create } from 'zustand';
import {
  AccessibilityInfo,
  Dimensions,
  PixelRatio,
  Platform,
} from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import {
  clampStep,
  fontPxForStep,
  fontScaleForStep,
  iconPxForStep,
  iconScaleForStep,
  MAX_STEP,
  MIN_STEP,
  combinedIconScale,
  osIconScaleFor,
  osTextScaleFor,
} from './scaleConfig';

/**
 * =========================================================
 * APP-WIDE TEXT / ICON SCALING - STATE
 * =========================================================
 *
 * Deliberately backed by MMKV rather than AsyncStorage: MMKV reads are
 * synchronous, so the saved size is known before the first frame paints and
 * the app never flashes at the default size and then jump-resizes. The value
 * lives in the same MMKV instance as the rest of the app's persisted state,
 * so it survives app restarts and updates, and is cleared only by an uninstall.
 */

const STORAGE_ID = 'visual-tech-storage';
const FONT_STEP_KEY = 'appScale.fontStep';
const ICON_STEP_KEY = 'appScale.iconStep';

let storage = null;
try {
  storage = createMMKV({ id: STORAGE_ID });
} catch (error) {
  // Never let a storage failure stop the app booting - the user just starts at
  // the default size for this session.
  console.warn(
    '[scaleStore] MMKV unavailable, scaling will not persist:',
    error,
  );
}

const readStep = key => {
  try {
    const raw = storage?.getString(key);
    return raw == null ? 0 : clampStep(JSON.parse(raw));
  } catch (error) {
    return 0;
  }
};

const writeStep = (key, step) => {
  try {
    storage?.set(key, JSON.stringify(step));
  } catch (error) {
    console.warn('[scaleStore] could not persist', key, error);
  }
};

/**
 * iconScale is the in-app icon step times the device font size (capped, see
 * scaleConfig.osIconScaleFor). Every icon path reads it - vector icon glyphs
 * (ScaledText), .svg icons (ScaledSvg) and the boxes around them
 * (scaleIconBox) - so they all follow the device setting together.
 * Text keeps the two apart (fontScale x osTextScale, applied per element) so
 * a call site can opt out of the device part; icons have no such need.
 */
const stateForSteps = (fontStep, iconStep, osIconScale) => ({
  fontStep,
  iconStep,
  osIconScale,
  fontScale: fontScaleForStep(fontStep),
  iconScale: combinedIconScale(iconScaleForStep(iconStep), osIconScale),
  fontPx: fontPxForStep(fontStep),
  iconPx: iconPxForStep(iconStep),
});

export const useAppScaleStore = create((set, get) => ({
  ...stateForSteps(
    readStep(FONT_STEP_KEY),
    readStep(ICON_STEP_KEY),
    osIconScaleFor(PixelRatio.getFontScale()),
  ),

  // iOS Settings > Accessibility > Bold Text; see ScaledText.unboldSystemWeight.
  iosBoldText: false,

  // The device font size; see scaleConfig.osTextScaleFor.
  osTextScale: osTextScaleFor(PixelRatio.getFontScale()),

  setFontStep: step => {
    const next = clampStep(step);
    if (next === get().fontStep) {
      return;
    }
    writeStep(FONT_STEP_KEY, next);
    set(stateForSteps(next, get().iconStep, get().osIconScale));
  },

  setIconStep: step => {
    const next = clampStep(step);
    if (next === get().iconStep) {
      return;
    }
    writeStep(ICON_STEP_KEY, next);
    set(stateForSteps(get().fontStep, next, get().osIconScale));
  },

  /** Apply both at once, used when the settings modal is cancelled. */
  setSteps: (fontStep, iconStep) => {
    const nextFont = clampStep(fontStep);
    const nextIcon = clampStep(iconStep);
    writeStep(FONT_STEP_KEY, nextFont);
    writeStep(ICON_STEP_KEY, nextIcon);
    set(stateForSteps(nextFont, nextIcon, get().osIconScale));
  },

  reset: () => get().setSteps(0, 0),
}));

// The device font size can change while the app is backgrounded; Dimensions
// emits the new window.fontScale when it does, and every <Text> re-renders.
Dimensions.addEventListener('change', ({ window }) => {
  const state = useAppScaleStore.getState();
  const nextText = osTextScaleFor(window?.fontScale);
  if (nextText !== state.osTextScale) {
    useAppScaleStore.setState({ osTextScale: nextText });
  }
  const nextIcon = osIconScaleFor(window?.fontScale);
  if (nextIcon !== state.osIconScale) {
    useAppScaleStore.setState(
      stateForSteps(state.fontStep, state.iconStep, nextIcon),
    );
  }
});

// iOS Bold Text can also be toggled while the app is open.
if (Platform.OS === 'ios') {
  const setBold = on => {
    if (!!on !== useAppScaleStore.getState().iosBoldText) {
      useAppScaleStore.setState({ iosBoldText: !!on });
    }
  };
  try {
    AccessibilityInfo.isBoldTextEnabled?.().then(setBold, () => {});
    AccessibilityInfo.addEventListener?.('boldTextChanged', setBold);
  } catch (error) {
    // Not fatal: text is just drawn as iOS chooses.
  }
}

/** Selectors - defined once so they keep a stable identity across renders. */
export const selectFontScale = state => state.fontScale;
export const selectIconScale = state => state.iconScale;
export const selectOsTextScale = state => state.osTextScale;
export const selectIosBoldText = state => state.iosBoldText;

/**
 * Imperative reads, for the handful of places that need a scaled number
 * outside a React render (StyleSheet helpers in utils/Values.js).
 */
export const getFontScale = () => useAppScaleStore.getState().fontScale;
export const getIconScale = () => useAppScaleStore.getState().iconScale;

export const canIncreaseStep = step => step < MAX_STEP;
export const canDecreaseStep = step => step > MIN_STEP;
