import React, {createContext, useContext, useMemo} from 'react';
import {
  canDecreaseStep,
  canIncreaseStep,
  useAppScaleStore,
} from '../theme/scaleStore';

/**
 * =========================================================
 * FONT / ICON SIZE CONTEXT
 * =========================================================
 *
 * The user-facing size setting. The numbers themselves live in
 * src/theme/scaleStore.js (persisted synchronously to MMKV); this context is
 * the bridge that makes the ~190 screens already calling useFontSize()
 * re-render when the setting changes.
 *
 * Note what this does NOT do any more: it no longer feeds a pixel delta to
 * call sites. Text and icons are scaled globally at the leaf - see
 * src/theme/installScaling.js - which is what lets the setting reach the half
 * of the app whose sizes sit in module-level StyleSheet.create blocks. What a
 * re-render here is still needed for is scaleIconBox(), which sizes the
 * containers around icons.
 *
 * `fontSize` and `iconSize` are kept on the value under their old names, and
 * now carry the step (-1 .. 3) rather than a pixel delta. Nothing reads them
 * as a size - they are threaded into style factories, `styles.row(iconSize)`,
 * and handed down as props. That threading is load-bearing: the step value
 * CHANGES whenever the setting does, which is what re-invokes those factories
 * so scaleIconBox() inside them picks up the new scale. Do not "simplify" it
 * away.
 */

const FontSizeContext = createContext();

export const useFontSize = () => useContext(FontSizeContext);

export const FontSizeProvider = ({children}) => {
  const fontStep = useAppScaleStore(state => state.fontStep);
  const iconStep = useAppScaleStore(state => state.iconStep);
  const fontPx = useAppScaleStore(state => state.fontPx);
  const iconPx = useAppScaleStore(state => state.iconPx);
  const setFontStep = useAppScaleStore(state => state.setFontStep);
  const setIconStep = useAppScaleStore(state => state.setIconStep);
  const setSteps = useAppScaleStore(state => state.setSteps);
  const reset = useAppScaleStore(state => state.reset);

  const value = useMemo(
    () => ({
      // Current setting.
      fontStep,
      iconStep,
      /** Reference sizes the steps resolve to, for display in the UI. */
      fontPx,
      iconPx,

      // Controls.
      increaseFont: () => setFontStep(fontStep + 1),
      decreaseFont: () => setFontStep(fontStep - 1),
      increaseIcon: () => setIconStep(iconStep + 1),
      decreaseIcon: () => setIconStep(iconStep - 1),
      canIncreaseFont: canIncreaseStep(fontStep),
      canDecreaseFont: canDecreaseStep(fontStep),
      canIncreaseIcon: canIncreaseStep(iconStep),
      canDecreaseIcon: canDecreaseStep(iconStep),
      setSteps,
      resetSizes: reset,

      // Legacy names, still destructured by ~190 screens.
      fontSize: fontStep,
      iconSize: iconStep,
      /** @deprecated use increaseFont / decreaseFont */
      updateFontSize: setFontStep,
      /** @deprecated use increaseIcon / decreaseIcon */
      updateIconSize: setIconStep,
      /** @deprecated the setting is persisted the moment it changes */
      fontChnageSaveFun: () => {},
    }),
    [fontStep, iconStep, fontPx, iconPx, setFontStep, setIconStep, setSteps, reset],
  );

  return (
    <FontSizeContext.Provider value={value}>
      {children}
    </FontSizeContext.Provider>
  );
};
