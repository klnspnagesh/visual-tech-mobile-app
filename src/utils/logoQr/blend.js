// "Dots" logo mode: the logo is built out of the QR's own modules, the way
// branded codes (UPS, KFC, Starbucks) do it. Every module inside the logo takes
// its colour from the logo at that spot, nudged just dark or light enough to
// scan. Near the logo's edge, colours blend into the surrounding dots, so the
// logo fades in instead of ending at a hard line.
import { inFinderZone } from './encode';
import { KIND, placeLogo } from './layout';

/** Dots-mode settings (all optional; they live in `style`). */
export const DOTS_DEFAULTS = Object.freeze({
  logoFade: 0.35,        // 0-1: how far the logo's colours bleed out into the surrounding dots (logo shapes stay crisp)
  logoHalo: 1,           // modules: background dots this close to the logo shrink, so the logo stands out
  haloDotScale: 0.45,    // size of those background dots near (and in the gaps of) the logo
  logoOpacity: 0,        // 0-1: faint copy of the full logo drawn behind the dots
  fillColor: null,       // recolour the logo's dark/mid areas (null = keep the logo's own colours)
  fillLightColor: null,  // recolour the logo's light areas (null = keep; e.g. '#ffffff')
  lightDotColor: null,   // faint dots in the background's light modules (null = leave blank)
  lightDotScale: 0.8,
  fillScale: 0.92,       // module size inside the logo (1 = solid fill, smaller = visible dot texture)
  innerDotColor: null,   // dark dots on light logo areas (e.g. white lettering); null = logo's main dark colour
  holeScale: 0.38,       // light dots punched into dark logo areas
  solidFill: true,       // draw dark logo areas edge to edge so shapes and lettering read solid
  holeColor: null,       // light dots on dark logo areas; null = background
  contrast: 0.5,         // 0-1: how far colours are pushed toward dark/light (higher = easier to scan)
});

const luma = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
const mix = (a, b, t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** Darken (keeping hue) until luma <= max. */
export function toDark(c, max) {
  const l = luma(c);
  return l <= max ? c : c.map((v) => (v * max) / Math.max(1, l));
}
/** Lighten toward white until luma >= min. */
export function toLight(c, min) {
  const l = luma(c);
  if (l >= min) return c;
  const t = (min - l) / Math.max(1, 255 - l);
  return mix(c, [255, 255, 255], t);
}

export function parseColor(hex, fallback = [0, 0, 0]) {
  if (Array.isArray(hex)) return hex;
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return fallback;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

/** Contrast setting -> luma limits for dark and light modules (0-255). */
export function contrastLimits(contrast) {
  const c = clamp01(contrast ?? 0.5);
  return { darkMax: 125 - 50 * c, lightMin: 165 + 50 * c };
}

/**
 * @param {import('./encode').QrGrid} grid
 * @param {import('./sampler').LogoSampler} sampler
 * @param {object} style  resolved style (DEFAULT_STYLE + DOTS_DEFAULTS + caller's)
 * @param {{ logoScale?: number, logoOffset?: [number, number] }} [opts]
 */
export function buildBlendLayout(grid, sampler, style, opts = {}) {
  const n = grid.size;
  const { darkMax, lightMin } = contrastLimits(style.contrast);
  const bg = parseColor(style.background, [255, 255, 255]);
  const dotC = toDark(parseColor(style.dotColor), darkMax);
  const innerDotC = toDark(parseColor(style.innerDotColor || sampler.dominantColor), darkMax);
  const holeC = toLight(parseColor(style.holeColor || style.background, [255, 255, 255]), lightMin);
  const lightDotC = style.lightDotColor ? toLight(parseColor(style.lightDotColor), lightMin) : null;
  const fillC = style.fillColor ? parseColor(style.fillColor) : null;
  const fillLightC = style.fillLightColor ? parseColor(style.fillLightColor) : null;

  const kinds = Array.from({ length: n }, () => new Array(n).fill(KIND.LIGHT));
  const alignmentCells = new Set();
  grid.alignments.forEach(([ar, ac]) => {
    for (let r = ar - 2; r <= ar + 2; r += 1) for (let c = ac - 2; c <= ac + 2; c += 1) alignmentCells.add(r * n + c);
  });
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (inFinderZone(n, r, c) || alignmentCells.has(r * n + c)) kinds[r][c] = KIND.PATTERN;
      else kinds[r][c] = grid.dark[r][c] ? KIND.DOT : KIND.LIGHT;
    }
  }

  const box = placeLogo(n, sampler.width / sampler.height, opts.logoScale ?? 0.94, opts.logoOffset || [0, 0], true);
  const inBox = (mx, my) => mx >= box.x && mx < box.x + box.w && my >= box.y && my < box.y + box.h;
  const sample = (mx, my) => (inBox(mx, my) ? sampler.at((mx - box.x) / box.w, (my - box.y) / box.h) : null);

  // Is the logo at this module's centre? (small 5-point probe, majority vote)
  const probe = [[0, 0], [-0.25, 0], [0.25, 0], [0, -0.25], [0, 0.25]];
  const ink = Array.from({ length: n }, () => new Array(n).fill(null));
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      let hits = 0; let rgb = [0, 0, 0];
      probe.forEach(([dx, dy]) => {
        const s = sample(c + 0.5 + dx, r + 0.5 + dy);
        if (s && s.inside) { hits += 1; rgb = rgb.map((v, i) => v + s.rgb[i]); }
      });
      if (hits >= 3) ink[r][c] = rgb.map((v) => v / hits);
    }
  }

  // Distance (in modules) to the nearest logo module, and the colour found there.
  const reach = Math.ceil(Math.max(style.logoHalo ?? 1, 0.5 + clamp01(style.logoFade) * 3));
  const nearest = (r, c) => {
    let best = null;
    for (let dr = -reach; dr <= reach; dr += 1) {
      for (let dc = -reach; dc <= reach; dc += 1) {
        const rr = r + dr; const cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= n || cc >= n || !ink[rr][cc]) continue;
        const d = Math.hypot(dr, dc);
        if (!best || d < best.d) best = { d, rgb: ink[rr][cc] };
      }
    }
    return best;
  };

  const ops = [];        // { r, c, s, rgb, tone: 'dark'|'light', layer: 0|1 }
  const centreLuma = Array.from({ length: n }, () => new Array(n).fill(luma(bg)));
  const stats = { inLogo: 0, halo: 0, faded: 0 };
  const push = (r, c, s, rgb, tone, layer) => {
    if (s <= 0.02) return;
    ops.push({ r, c, s, rgb, tone, layer });
    if (layer === 1 || s >= 0.3) centreLuma[r][c] = luma(rgb); // the op covers the centre
  };

  const dotScale = style.dotScale ?? 0.8;
  const fillScale = style.fillScale ?? 0.92;
  const innerScale = style.innerDotScale ?? style.haloDotScale ?? 0.45;
  const holeScale = style.holeScale ?? 0.38;
  // 1.04 overlaps neighbours slightly so solid areas have no hairline seams.
  const solidScale = style.solidFill === false ? fillScale : 1.04;
  const haloScale = style.haloDotScale ?? 0.45;
  const halo = style.logoHalo ?? 1;
  const fadeReach = 0.5 + clamp01(style.logoFade) * 3; // modules the colour bleeds out
  const fadeStrength = clamp01(style.logoFade) * 0.85;

  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (kinds[r][c] === KIND.PATTERN) continue;
      const dark = grid.dark[r][c];
      const here = ink[r][c];

      if (here) { // ---- the logo itself: crisp shape, its own colours
        stats.inLogo += 1;
        let logoC = here;
        const lc = luma(logoC);
        const lightArea = lc >= lightMin - 25;
        const darkArea = lc <= darkMax + 25;
        if (fillC && !lightArea) logoC = fillC;
        if (fillLightC && lightArea) logoC = fillLightC;

        if (dark) {
          if (lightArea) { // e.g. white lettering: light fill, small dark dot
            push(r, c, fillScale, toLight(logoC, lightMin), 'light', 0);
            push(r, c, innerScale, innerDotC, 'dark', 1);
          } else {
            push(r, c, darkArea ? solidScale : fillScale, toDark(logoC, darkMax), 'dark', 0);
          }
        } else if (darkArea) { // solid dark area: fill it, punch a small light dot
          push(r, c, solidScale, toDark(logoC, darkMax), 'dark', 0);
          push(r, c, holeScale, holeC, 'light', 1);
        } else {
          push(r, c, fillScale, toLight(logoC, lightMin), 'light', 0);
        }
        continue;
      }

      // ---- background: halo and colour fade near the logo
      const near = nearest(r, c);
      const inHalo = near && near.d <= halo + 1e-9;
      const t = near && near.d <= fadeReach ? fadeStrength * (1 - (near.d - 1) / Math.max(1, fadeReach)) : 0;
      if (inHalo) stats.halo += 1;
      if (t > 0) stats.faded += 1;

      if (dark) {
        const col = t > 0 ? toDark(mix(dotC, near.rgb, clamp01(t)), darkMax) : dotC;
        push(r, c, inHalo ? haloScale : dotScale, col, 'dark', 0);
      } else if (t > 0.05 && !inHalo) {
        // faint tint of the logo colour on light modules just outside it
        const col = toLight(mix(bg, near.rgb, clamp01(t) * 0.5), lightMin);
        if (Math.abs(luma(col) - luma(bg)) > 2) push(r, c, fillScale * 0.85, col, 'light', 0);
      } else if (lightDotC && !inHalo) {
        push(r, c, style.lightDotScale ?? 0.8, lightDotC, 'light', 0);
      }
    }
  }

  return { mode: 'dots', size: n, kinds, ops, centreLuma, limits: { darkMax, lightMin }, logoBox: box, stats };
}
