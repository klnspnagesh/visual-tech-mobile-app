// Turns raw logo pixels (RGBA) into a sampler the layout step can query.
// Pure JavaScript: works in the browser (from canvas ImageData) and in Node.

/**
 * @typedef {Object} LogoSampler
 * @property {number} width
 * @property {number} height
 * @property {(u: number, v: number) => {inside: boolean, dark: boolean, rgb: number[]}} at
 *   Query a point in normalised logo space (0..1 on each axis).
 * @property {string} dominantColor  hex colour of the logo's darkest common tone
 */

/**
 * @param {Uint8ClampedArray|Uint8Array} rgba  width*height*4 bytes
 * @param {number} width
 * @param {number} height
 * @param {{ alphaThreshold?: number, backgroundThreshold?: number, darkThreshold?: number }} [opts]
 *   alphaThreshold       pixels at or above this alpha are part of the logo (transparent logos)
 *   backgroundThreshold  for logos without transparency, pixels lighter than this are background
 *   darkThreshold        logo pixels darker than this (0-255 luma) can stand in for dark modules
 * @returns {LogoSampler}
 */
export function samplerFromRGBA(rgba, width, height, opts = {}) {
  const alphaThreshold = opts.alphaThreshold ?? 128;
  const backgroundThreshold = opts.backgroundThreshold ?? 235;
  const darkThreshold = opts.darkThreshold ?? 120;

  let hasTransparency = false;
  for (let i = 3; i < rgba.length; i += 4) {
    if (rgba[i] < 250) { hasTransparency = true; break; }
  }

  const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

  const at = (u, v) => {
    const x = Math.min(width - 1, Math.max(0, Math.floor(u * width)));
    const y = Math.min(height - 1, Math.max(0, Math.floor(v * height)));
    const i = (y * width + x) * 4;
    const a = rgba[i + 3];
    // Composite onto white so semi-transparent edges read correctly.
    const k = a / 255;
    const r = rgba[i] * k + 255 * (1 - k);
    const g = rgba[i + 1] * k + 255 * (1 - k);
    const b = rgba[i + 2] * k + 255 * (1 - k);
    const l = luma(r, g, b);
    const inside = hasTransparency ? a >= alphaThreshold : l < backgroundThreshold;
    return { inside, dark: inside && l < darkThreshold, rgb: [r, g, b] };
  };

  return { width, height, at, dominantColor: dominantDarkColor(rgba, darkThreshold, alphaThreshold, hasTransparency) };
}

/**
 * The logo's most common dark colour (darkened if needed so it scans).
 * Picks the biggest colour group rather than averaging, so a red-and-black
 * logo gives red or black, never a muddy brown.
 */
function dominantDarkColor(rgba, darkThreshold, alphaThreshold, hasTransparency) {
  const dark = new Map();
  const any = new Map();
  const add = (map, r, g, b) => {
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4); // 16 levels per channel
    const e = map.get(key) || [0, 0, 0, 0];
    e[0] += r; e[1] += g; e[2] += b; e[3] += 1;
    map.set(key, e);
  };
  for (let i = 0; i < rgba.length; i += 4) {
    const a = rgba[i + 3];
    if (hasTransparency && a < alphaThreshold) continue;
    const r = rgba[i]; const g = rgba[i + 1]; const b = rgba[i + 2];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    if (!hasTransparency && l >= 235) continue;
    add(any, r, g, b);
    if (l < darkThreshold) add(dark, r, g, b);
  }
  const top = (map) => {
    let best = null;
    map.forEach((e) => { if (!best || e[3] > best[3]) best = e; });
    return best && [best[0] / best[3], best[1] / best[3], best[2] / best[3]];
  };
  const rgb = top(dark) || top(any) || [0, 0, 0];
  return toHex(ensureDark(rgb, 110));
}

/** Scale a colour down until its luma is below ``maxLuma`` (keeps the hue). */
export function ensureDark(rgb, maxLuma = 110) {
  const l = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
  if (l <= maxLuma) return rgb;
  const k = maxLuma / l;
  return rgb.map((v) => v * k);
}

export function toHex(rgb) {
  return `#${rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
}
