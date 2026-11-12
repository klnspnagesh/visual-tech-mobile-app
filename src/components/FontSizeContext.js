import React, {createContext, useContext, useMemo} from 'react';
import {
  canDecreaseStep,
  canIncreaseStep,
  useAppScaleStore,
} from '../theme/scaleStore';
import {
  combinedIconScale,
  combinedTextScale,
  fontScaleForStep,
  iconScaleForStep,
  MAX_ICON_SCALE,
  MAX_STEP,
  MAX_TEXT_SCALE,
  MIN_STEP,
} from '../theme/scaleConfig';

const toPercent = scale => Math.round(scale * 100);
// Float headroom: a scale that rounds to the ceiling counts as at it.
const atCeiling = (scale, ceiling) => scale >= ceiling - 0.005;

/**
 * The step "Smaller" moves to: one down, then on past any step that would
 * still draw at the ceiling. With a large device size several steps can all
 * land on the ceiling, and stepping through them one by one looked like the
 * button did nothing.
 */
const stepDownFrom = (step, scaleForStep, osScale, combine, ceiling) => {
  let next = Math.min(step, MAX_STEP) - 1;
  while (
    next > MIN_STEP &&
    atCeiling(combine(scaleForStep(next), osScale), ceiling)
  ) {
    next -= 1;
  }
  return Math.max(MIN_STEP, next);
};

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
  // The device font size moves the icon scale without changing a step, so it
  // has to change this value too - that is what re-runs the scaleIconBox()
  // style factories downstream.
  const osIconScale = useAppScaleStore(state => state.osIconScale);
  const osTextScale = useAppScaleStore(state => state.osTextScale);
  const fontScale = useAppScaleStore(state => state.fontScale);
  const iconScale = useAppScaleStore(state => state.iconScale);
  const setFontStep = useAppScaleStore(state => state.setFontStep);
  const setIconStep = useAppScaleStore(state => state.setIconStep);
  const setSteps = useAppScaleStore(state => state.setSteps);
  const reset = useAppScaleStore(state => state.reset);

  // What is actually drawn: the in-app step on top of the device size,
  // capped (scaleConfig MAX_TEXT_SCALE / MAX_ICON_SCALE). The settings modal
  // shows these, and stops offering "Larger" at the ceiling.
  const textScale = combinedTextScale(fontScale, osTextScale);
  const textAtMax = atCeiling(textScale, MAX_TEXT_SCALE);
  const iconAtMax = atCeiling(iconScale, MAX_ICON_SCALE);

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
      decreaseFont: () =>
        setFontStep(
          stepDownFrom(
            fontStep,
            fontScaleForStep,
            osTextScale,
            combinedTextScale,
            MAX_TEXT_SCALE,
          ),
        ),
      increaseIcon: () => setIconStep(iconStep + 1),
      decreaseIcon: () =>
        setIconStep(
          stepDownFrom(
            iconStep,
            iconScaleForStep,
            osIconScale,
            combinedIconScale,
            MAX_ICON_SCALE,
          ),
        ),
      canIncreaseFont: canIncreaseStep(fontStep) && !textAtMax,
      canDecreaseFont: canDecreaseStep(fontStep),
      canIncreaseIcon: canIncreaseStep(iconStep) && !iconAtMax,
      canDecreaseIcon: canDecreaseStep(iconStep),
      setSteps,
      resetSizes: reset,

      /** Device font size factor applied to icons (1 .. MAX_OS_ICON_SCALE). */
      osIconScale,

      /** Sizes actually drawn, as a percentage of the default (100). */
      textPercent: toPercent(textScale),
      iconPercent: toPercent(iconScale),
      /** The device's own text size, as a percentage (100 = default). */
      deviceTextPercent: toPercent(osTextScale),
      /** What the device's text size does to icons (capped lower), as a percentage. */
      deviceIconPercent: toPercent(osIconScale),
      /** At the ceiling: "Larger" no longer does anything. */
      textAtMax,
      iconAtMax,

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
    [
      fontStep,
      iconStep,
      fontPx,
      iconPx,
      osIconScale,
      osTextScale,
      textScale,
      iconScale,
      textAtMax,
      iconAtMax,
      setFontStep,
      setIconStep,
      setSteps,
      reset,
    ],
  );

  return (
    <FontSizeContext.Provider value={value}>
      {children}
    </FontSizeContext.Provider>
  );
};
