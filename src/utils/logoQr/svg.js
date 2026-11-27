// Draws a layout as a self-contained SVG string.
import { KIND } from './layout';
import { DOTS_DEFAULTS } from './blend';

const U = 10; // SVG units per module; whole numbers keep the path data short

export const DEFAULT_STYLE = Object.freeze({
  logoMode: 'dots',       // 'dots': logo built from the code's dots (fills the code, soft edge)
                          // 'solid': logo drawn as-is in the middle, dots around it
  ...DOTS_DEFAULTS,
  background: '#ffffff',
  dotColor: '#000000',
  eyeColor: null,         // outer ring of the corner eyes; defaults to dotColor
  eyeInnerColor: null,    // centre of the corner eyes; defaults to eyeColor
  alignmentColor: null,   // small alignment marks; defaults to eyeColor
  dotShape: 'square',     // 'square' | 'round' | 'rounded'
  dotScale: 0.8,          // dot size as a share of one module
  holeScale: 0.5,         // light dot size inside the logo
  innerDotScale: null,    // dark dot size on light parts of the logo; defaults to holeScale
  eyeShape: 'rounded',    // 'square' | 'rounded' | 'circle' (circle = a ring around a dot)
  logoClear: false,       // solid mode: the logo sits on a clear badge, no modules under it
  logoClearShape: 'circle', // 'circle' | 'square'
  logoClearPad: 1,        // modules of clear space around the logo
  quietZone: 4,           // light margin in modules (4 is the QR standard)
});

const num = (v) => {
  const s = (Math.round(v * 100) / 100).toString();
  return s === '-0' ? '0' : s;
};
const rect = (x, y, w, h) => `M${num(x)} ${num(y)}h${num(w)}v${num(h)}h${num(-w)}z`;
const rrect = (x, y, w, h, r) => {
  const rr = Math.min(r, w / 2, h / 2);
  if (rr <= 0) return rect(x, y, w, h);
  const a = (dx, dy) => `a${num(rr)} ${num(rr)} 0 0 1 ${num(dx)} ${num(dy)}`;
  return `M${num(x + rr)} ${num(y)}h${num(w - 2 * rr)}${a(rr, rr)}v${num(h - 2 * rr)}${a(-rr, rr)}`
    + `h${num(-(w - 2 * rr))}${a(-rr, -rr)}v${num(-(h - 2 * rr))}${a(rr, -rr)}z`;
};
const circle = (cx, cy, r) => `M${num(cx - r)} ${num(cy)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0z`;

const dot = (shape, x, y, s) => {
  if (shape === 'round') return circle(x + s / 2, y + s / 2, s / 2);
  if (shape === 'rounded') return rrect(x, y, s, s, s * 0.3);
  return rect(x, y, s, s);
};
const eyeBox = (shape, x, y, s, inner = false) => {
  if (shape === 'circle') return circle(x + s / 2, y + s / 2, s / 2);
  if (shape === 'rounded') return rrect(x, y, s, s, s * (inner ? 0.32 : 0.28));
  return rect(x, y, s, s);
};

const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const hex2 = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
// Snap colours to a 32-level grid so modules group into few paths. Dark tones
// round down and light tones round up, so snapping never hurts contrast.
const snap = (rgb, tone) => {
  const q = (v) => (tone === 'dark' ? Math.floor(v / 8) * 8 : Math.min(255, Math.ceil(v / 8) * 8));
  return `#${hex2(q(rgb[0]))}${hex2(q(rgb[1]))}${hex2(q(rgb[2]))}`;
};

function logoMarkup(logo, box, off, opacity) {
  const { x, y, w, h } = box;
  const bx = num(off + x * U); const by = num(off + y * U); const bw = num(w * U); const bh = num(h * U);
  const op = opacity < 1 ? ` opacity="${num(opacity)}"` : '';
  if (logo.svg) {
    const vb = (logo.viewBox || [0, 0, 100, 100]).join(' ');
    return `<svg x="${bx}" y="${by}" width="${bw}" height="${bh}" viewBox="${vb}" preserveAspectRatio="none"${op}>${logo.svg}</svg>`;
  }
  if (logo.href) {
    return `<image x="${bx}" y="${by}" width="${bw}" height="${bh}" preserveAspectRatio="none"${op} href="${escapeAttr(logo.href)}"/>`;
  }
  return '';
}

/**
 * @param {import('./encode').QrGrid} grid
 * @param {ReturnType<import('./layout').buildLayout>} layout
 * @param {Partial<typeof DEFAULT_STYLE>} [styleIn]
 * @param {{ href?: string, svg?: string, viewBox?: number[] }|null} [logo]
 *   href     image URL/data URL drawn as the logo (keep it a data URL so canvases stay readable)
 *   svg      inner SVG markup for a vector logo, drawn into ``viewBox``
 * @param {{ size?: number, title?: string }} [opts]
 * @returns {string}
 */
export function renderSvg(grid, layout, styleIn = {}, logo = null, opts = {}) {
  const st = { ...DEFAULT_STYLE, ...styleIn };
  st.eyeColor = st.eyeColor || st.dotColor;
  st.eyeInnerColor = st.eyeInnerColor || st.eyeColor;
  st.alignmentColor = st.alignmentColor || st.eyeColor;

  const n = grid.size;
  const off = st.quietZone * U;
  const total = (n + 2 * st.quietZone) * U;
  const ds = st.dotScale * U;
  const hs = st.holeScale * U;
  const is = (st.innerDotScale ?? st.holeScale) * U;
  const dots = [];
  const holes = [];
  const parts = [`<rect width="${total}" height="${total}" fill="${escapeAttr(st.background)}"/>`];
  const dotsMode = layout.mode === 'dots';

  if (dotsMode) {
    if (logo && layout.logoBox && st.logoOpacity > 0) parts.push(logoMarkup(logo, layout.logoBox, off, st.logoOpacity));
    const groups = [new Map(), new Map()];
    layout.ops.forEach((o) => {
      const s = o.s * U;
      const key = snap(o.rgb, o.tone);
      const g = groups[o.layer];
      if (!g.has(key)) g.set(key, []);
      // Edge-to-edge tiles (solid logo areas) are always square so they join without gaps.
      g.get(key).push(dot(o.s >= 1 ? 'square' : st.dotShape, off + o.c * U + (U - s) / 2, off + o.r * U + (U - s) / 2, s));
    });
    groups.forEach((g) => g.forEach((d, color) => parts.push(`<path fill="${color}" d="${d.join('')}"/>`)));
  }

  for (let r = 0; r < n && !dotsMode; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const k = layout.kinds[r][c];
      const x0 = off + c * U;
      const y0 = off + r * U;
      if (k === KIND.DOT) dots.push(dot(st.dotShape, x0 + (U - ds) / 2, y0 + (U - ds) / 2, ds));
      else if (k === KIND.INNER_DOT) dots.push(dot(st.dotShape, x0 + (U - is) / 2, y0 + (U - is) / 2, is));
      else if (k === KIND.HOLE) holes.push(dot(st.dotShape, x0 + (U - hs) / 2, y0 + (U - hs) / 2, hs));
    }
  }

  if (!dotsMode && logo && layout.logoBox) parts.push(logoMarkup(logo, layout.logoBox, off, 1));
  if (dots.length) parts.push(`<path fill="${escapeAttr(st.dotColor)}" d="${dots.join('')}"/>`);
  if (holes.length) parts.push(`<path fill="${escapeAttr(st.background)}" d="${holes.join('')}"/>`);

  // Corner eyes: light plate (keeps the separator light), outer ring, centre.
  const plates = []; const rings = []; const centres = [];
  grid.finders.forEach(([fr, fc]) => {
    const x0 = off + fc * U; const y0 = off + fr * U;
    // Dots mode: the logo can run under the eyes, so give them a halo that follows their shape.
    plates.push(dotsMode ? eyeBox(st.eyeShape, x0 - 0.8 * U, y0 - 0.8 * U, 8.6 * U) : rect(x0 - U, y0 - U, 9 * U, 9 * U));
    rings.push(eyeBox(st.eyeShape, x0, y0, 7 * U) + eyeBox(st.eyeShape, x0 + U, y0 + U, 5 * U, true));
    centres.push(eyeBox(st.eyeShape, x0 + 2 * U, y0 + 2 * U, 3 * U, true));
  });
  parts.push(`<path fill="${escapeAttr(st.background)}" d="${plates.join('')}"/>`);
  parts.push(`<path fill="${escapeAttr(st.eyeColor)}" fill-rule="evenodd" d="${rings.join('')}"/>`);
  parts.push(`<path fill="${escapeAttr(st.eyeInnerColor)}" d="${centres.join('')}"/>`);

  // Alignment marks get a light plate so they stay readable on top of the logo.
  if (grid.alignments.length) {
    const aPlates = []; const aRings = [];
    grid.alignments.forEach(([ar, ac]) => {
      const x0 = off + (ac - 2) * U; const y0 = off + (ar - 2) * U;
      aPlates.push(eyeBox(st.eyeShape, x0 - 0.2 * U, y0 - 0.2 * U, 5.4 * U));
      aRings.push(eyeBox(st.eyeShape, x0, y0, 5 * U) + eyeBox(st.eyeShape, x0 + U, y0 + U, 3 * U, true)
        + eyeBox(st.eyeShape, x0 + 2 * U, y0 + 2 * U, U, true));
    });
    parts.push(`<path fill="${escapeAttr(st.background)}" d="${aPlates.join('')}"/>`);
    parts.push(`<path fill="${escapeAttr(st.alignmentColor)}" fill-rule="evenodd" d="${aRings.join('')}"/>`);
  }

  const dim = opts.size ? ` width="${opts.size}" height="${opts.size}"` : '';
  const title = opts.title ? `<title>${escapeAttr(opts.title)}</title>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}"${dim} role="img">${title}${parts.join('')}</svg>`;
}
