import { useEffect, useMemo, useState } from 'react';
import { createLogoQr, needsStyledPlain, presetForMode, presetForSettings } from '../utils/logoQr';
import { loadDivisionLogo } from '../utils/logoQr/nativeLogo';
import { useLoginDetailsStore } from '../store/globalStore';
import { DIVISION_QR_KEY, normalizeQrDesign } from '../services/QrSettingsService';

/** Colors for the plain code (rn-qr-generator) in the division's colors. */
export const plainQrColors = (design) => {
  const { style } = normalizeQrDesign(design);
  return { color: style.dot_color || '#000000', backgroundColor: style.background || '#ffffff' };
};

const build = (value, preset, loaded) =>
  createLogoQr(String(value), {
    sampler: loaded?.sampler || null,
    logo: loaded?.logo || null,
    errorLevel: preset.errorLevel,
    logoScale: loaded ? preset.logoScale : undefined,
    minVersion: preset.minVersion,
    style: preset.qrStyle,
  }).svg;

/**
 * Pure part, for tests. -> { svg, withLogo }
 *   svg null: draw the plain code (rn-qr-generator, in plainQrColors).
 *   withLogo: the svg carries the division logo (look "center" or "artistic").
 * A logo look without a logo (none stored, unreadable, build error) falls back
 * to the plain code, styled if the division's shapes need it.
 */
export const buildDivisionQrSvg = (value, design, loaded) => {
  const none = { svg: null, withLogo: false };
  if (!value) return none;
  const { mode, style } = normalizeQrDesign(design);
  if (presetForMode(mode) && loaded?.sampler && loaded?.logo) {
    try {
      return { svg: build(value, presetForSettings(mode, style), loaded), withLogo: true };
    } catch (error) {
      console.warn('Logo QR build failed:', error?.message);
    }
  }
  if (!needsStyledPlain(style)) return none;
  try {
    return { svg: build(value, presetForSettings('off', style), null), withLogo: false };
  } catch (error) {
    console.warn('Styled QR build failed:', error?.message);
    return none;
  }
};

/**
 * The share QR code for `value`, following the division's QR design from the
 * login response. -> { svg, withLogo, colors }; svg null means "draw the plain
 * code in `colors`" (also while the logo loads, and when it is missing).
 */
export default function useDivisionLogoQr(value) {
  const stored = useLoginDetailsStore((state) => state?.[DIVISION_QR_KEY]);
  const design = useMemo(() => normalizeQrDesign(stored), [stored]);
  const [result, setResult] = useState({ svg: null, withLogo: false });
  const designKey = JSON.stringify(design);

  useEffect(() => {
    let alive = true;
    setResult({ svg: null, withLogo: false });
    if (!value) return undefined;
    (async () => {
      // The logo file is read only for a look that uses it.
      const loaded = presetForMode(design.mode) ? await loadDivisionLogo() : null;
      const out = buildDivisionQrSvg(value, design, loaded);
      if (alive) setResult(out);
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, designKey]);

  return { ...result, colors: plainQrColors(design) };
}
