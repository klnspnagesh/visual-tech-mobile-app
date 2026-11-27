// High-level entry points: build a logo QR, check it scans, and fall back to
// safer settings when it doesn't.
import { encodeQr } from './encode';
import { buildLayout } from './layout';
import { buildBlendLayout } from './blend';
import { renderSvg, DEFAULT_STYLE } from './svg';

/**
 * Synchronous build with fixed settings. No scan check.
 *
 * @param {string} text
 * @param {{
 *   sampler?: import('./sampler').LogoSampler|null,
 *   logo?: { href?: string, svg?: string, viewBox?: number[] }|null,
 *   style?: Partial<typeof DEFAULT_STYLE>,   // includes logoMode: 'dots' (default) | 'solid'
 *   logoScale?: number,
 *   logoOffset?: [number, number],
 *   errorLevel?: 'L'|'M'|'Q'|'H',
 *   minVersion?: number,   // smallest QR version (default 7 in dots mode, 6 in solid mode)
 *   size?: number,
 *   title?: string,
 * }} [opts]
 */
export function createLogoQr(text, opts = {}) {
  const style = { ...DEFAULT_STYLE, ...(opts.style || {}) };
  const hasLogo = Boolean(opts.sampler);
  const dots = hasLogo && style.logoMode !== 'solid';

  // 'logo' (or 'auto') for any colour = the logo's main dark colour.
  const logoColor = hasLogo ? opts.sampler.dominantColor : '#000000';
  ['dotColor', 'eyeColor', 'eyeInnerColor', 'alignmentColor', 'innerDotColor', 'fillColor'].forEach((key) => {
    if (style[key] === 'logo' || style[key] === 'auto') style[key] = logoColor;
  });
  if (!style.dotColor) style.dotColor = logoColor;

  // Short links make very small codes, and a logo drawn with only ~25 modules
  // across looks blocky. With a logo, use a denser code so it keeps its detail.
  const minVersion = opts.minVersion ?? (dots ? 7 : hasLogo ? 6 : undefined);
  const grid = encodeQr(text, { errorLevel: opts.errorLevel || 'H', minVersion });

  const layout = dots
    ? buildBlendLayout(grid, opts.sampler, style, { logoScale: opts.logoScale, logoOffset: opts.logoOffset })
    : buildLayout(grid, opts.sampler || null, {
      logoScale: opts.logoScale,
      logoOffset: opts.logoOffset,
      clear: style.logoClear ? { shape: style.logoClearShape, pad: style.logoClearPad } : null,
    });

  const svg = renderSvg(grid, layout, style, hasLogo ? opts.logo : null, { size: opts.size, title: opts.title });
  return {
    svg, grid, layout, style,
    settings: { mode: dots ? 'dots' : 'solid', logoScale: layout.logoBox?.scale ?? null, contrast: style.contrast, version: grid.version },
  };
}

/**
 * Settings tried in order until one scans (solid mode). Earlier entries show
 * more logo; later ones trade logo size and detail for easier scanning. The
 * last two also drop back to the smallest QR version.
 */
export const FALLBACKS = [
  { logoScale: 0.62, dotScale: 0.8, holeScale: 0.5 },
  { logoScale: 0.56, dotScale: 0.84, holeScale: 0.56 },
  { logoScale: 0.5, dotScale: 0.88, holeScale: 0.62 },
  { logoScale: 0.42, dotScale: 0.92, holeScale: 0.68, minVersion: 1 },
  { logoScale: 0.34, dotScale: 1, holeScale: 0.75, minVersion: 1 },
];

/**
 * Dots-mode ladder: first raise contrast (keeps the logo big, colours get a
 * little less true), then shrink the logo and sharpen its edge.
 */
export const DOTS_FALLBACKS = [
  { logoScale: 0.94, contrast: 0.5 },
  { logoScale: 0.94, contrast: 0.7 },
  { logoScale: 0.9, contrast: 0.85, holeScale: 0.56 },
  { logoScale: 0.8, contrast: 0.95, holeScale: 0.62, logoFade: 0.2 },
  { logoScale: 0.68, contrast: 1, holeScale: 0.68, logoFade: 0.1 },
];

// For each setting: which direction is "easier to scan".
const SAFER = { logoScale: 'min', dotScale: 'max', holeScale: 'max', contrast: 'max', logoFade: 'min' };

/**
 * Build a logo QR and confirm it decodes, stepping through the fallbacks if needed.
 *
 * @param {string} text
 * @param {Parameters<typeof createLogoQr>[1] & {
 *   verify: (svg: string, expected: string) => Promise<boolean>,
 *   fallbacks?: object[],
 * }} opts
 * @returns {Promise<ReturnType<typeof createLogoQr> & { verified: boolean, attempt: number }>}
 */
export async function generateLogoQr(text, opts) {
  if (typeof opts?.verify !== 'function') throw new Error('generateLogoQr: opts.verify is required');
  const dots = Boolean(opts.sampler) && (opts.style?.logoMode ?? DEFAULT_STYLE.logoMode) !== 'solid';
  const steps = opts.fallbacks || (dots ? DOTS_FALLBACKS : FALLBACKS);
  const user = { logoScale: opts.logoScale, ...(opts.style || {}) };
  let last = null;

  for (let i = 0; i < steps.length; i += 1) {
    const step = steps[i];
    // The caller's own settings are used on the first try. Later tries never make
    // things harder to read than the caller asked for.
    const pick = (key) => {
      if (step[key] == null) return user[key];
      if (user[key] == null) return step[key];
      if (i === 0) return user[key];
      return SAFER[key] === 'max' ? Math.max(user[key], step[key]) : Math.min(user[key], step[key]);
    };
    const style = { ...(opts.style || {}) };
    ['dotScale', 'holeScale', 'contrast', 'logoFade'].forEach((key) => {
      const v = pick(key);
      if (v != null) style[key] = v;
    });
    const result = createLogoQr(text, {
      ...opts,
      logoScale: pick('logoScale'),
      minVersion: opts.minVersion ?? step.minVersion,
      style,
    });
    last = result;
    // eslint-disable-next-line no-await-in-loop
    if (await opts.verify(result.svg, text)) return { ...result, verified: true, attempt: i + 1 };
  }

  // Nothing passed: return a plain code (no logo), which always scans.
  const plain = createLogoQr(text, { ...opts, sampler: null, logo: null });
  const ok = await opts.verify(plain.svg, text);
  return { ...(ok ? plain : last), verified: ok, attempt: steps.length + 1 };
}
