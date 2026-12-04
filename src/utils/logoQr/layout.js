// Decides how every module is drawn so the logo shows through the code while
// each module still reads correctly at its centre (the point scanners sample).
import { inFinderZone } from './encode';

/** Module kinds. Finder and alignment modules are drawn separately. */
export const KIND = Object.freeze({
  LIGHT: 0,   // nothing drawn (background shows)
  DOT: 1,     // dark dot
  HOLE: 2,    // light dot punched into a dark part of the logo
  SOLID: 3,   // dark module covered by a dark part of the logo
  PATTERN: 4, // part of a finder eye or alignment mark
  INNER_DOT: 5, // dark module on a light part of the logo: smaller dot so the logo stays readable
});

const SAMPLE_OFFSETS = [[0, 0], [-0.22, 0], [0.22, 0], [0, -0.22], [0, 0.22]];

/**
 * @param {import('./encode').QrGrid} grid
 * @param {import('./sampler').LogoSampler|null} sampler
 * @param {{ logoScale?: number, logoOffset?: [number, number], holeLuma?: number,
 *   clear?: { shape?: 'circle'|'square', pad?: number }|null }} [opts]
 *   clear      draw no modules under the logo (a clear badge) instead of punching holes
 *   logoScale  the logo's longer side as a share of the code's width (0.2-0.95)
 *   logoOffset nudge the logo, as a share of the code's width
 *   holeLuma   light modules sitting on logo pixels darker than this get a light dot
 */
export function buildLayout(grid, sampler, opts = {}) {
  const n = grid.size;
  const kinds = Array.from({ length: n }, () => new Array(n).fill(KIND.LIGHT));
  const holeLuma = opts.holeLuma ?? 200;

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

  const layout = { size: n, kinds, logoBox: null, clear: null, stats: { inLogo: 0, solid: 0, holes: 0, cleared: 0 } };
  if (!sampler) return layout;

  const box = placeLogo(n, sampler.width / sampler.height, opts.logoScale ?? 0.62, opts.logoOffset || [0, 0]);
  layout.logoBox = box;

  // Badge: the logo sits on a clear patch (no modules under or right around it),
  // like a sticker in the middle of the code. Error correction H covers the
  // cleared modules, so keep the patch under about a fifth of the code.
  if (opts.clear) {
    const pad = opts.clear.pad ?? 1;
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const isCircle = opts.clear.shape !== 'square';
    // A circle big enough to hold the whole logo box, plus the padding.
    const radius = Math.max(Math.max(box.w, box.h) / 2 + pad, Math.hypot(box.w, box.h) / 2);
    const inside = (mx, my) => (isCircle
      ? (mx - cx) ** 2 + (my - cy) ** 2 <= radius ** 2
      : Math.abs(mx - cx) <= box.w / 2 + pad && Math.abs(my - cy) <= box.h / 2 + pad);
    for (let r = 0; r < n; r += 1) {
      for (let c = 0; c < n; c += 1) {
        if (kinds[r][c] === KIND.PATTERN || !inside(c + 0.5, r + 0.5)) continue;
        kinds[r][c] = KIND.LIGHT;
        layout.stats.cleared += 1;
      }
    }
    layout.clear = { shape: isCircle ? 'circle' : 'square', cx, cy, radius, pad };
    return layout;
  }

  const lumaOf = (rgb) => 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
  const sample = (mx, my) => sampler.at((mx - box.x) / box.w, (my - box.y) / box.h);
  const inBox = (mx, my) => mx >= box.x && mx < box.x + box.w && my >= box.y && my < box.y + box.h;

  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (kinds[r][c] === KIND.PATTERN) continue;
      const cx = c + 0.5;
      const cy = r + 0.5;
      if (!inBox(cx, cy)) continue;
      const centre = sample(cx, cy);
      if (!centre.inside) continue;
      layout.stats.inLogo += 1;

      if (grid.dark[r][c]) {
        // Let the logo stand in for this dark module only if the whole centre area is dark logo.
        const allDark = SAMPLE_OFFSETS.every(([dx, dy]) => inBox(cx + dx, cy + dy) && sample(cx + dx, cy + dy).dark);
        if (allDark) { kinds[r][c] = KIND.SOLID; layout.stats.solid += 1; }
        else kinds[r][c] = KIND.INNER_DOT;
      } else if (lumaOf(centre.rgb) < holeLuma) {
        kinds[r][c] = KIND.HOLE;
        layout.stats.holes += 1;
      }
    }
  }
  return layout;
}

/**
 * Centre the logo. Unless ``allowFinderOverlap`` is set (dots mode, where the
 * eyes are drawn on top with a light halo), shrink it until it clears them.
 */
export function placeLogo(n, aspect, scale, offset, allowFinderOverlap = false) {
  let s = Math.min(1, Math.max(0.2, scale));
  for (;;) {
    const side = n * s;
    const w = aspect >= 1 ? side : side * aspect;
    const h = aspect >= 1 ? side / aspect : side;
    const x = (n - w) / 2 + offset[0] * n;
    const y = (n - h) / 2 + offset[1] * n;
    if (allowFinderOverlap || !hitsFinders(n, x, y, w, h) || s <= 0.2) return { x, y, w, h, scale: s };
    s -= 0.02;
  }
}

function hitsFinders(n, x, y, w, h) {
  const zones = [[0, 0], [n - 8, 0], [0, n - 8]]; // [x, y] of each 8x8 eye + separator
  return zones.some(([zx, zy]) => x < zx + 8 && x + w > zx && y < zy + 8 && y + h > zy);
}
