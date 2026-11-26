// Encodes text into a QR module grid and locates the structural patterns
// (corner "eyes" and alignment marks) that must stay intact when a logo is
// drawn into the code.
// The encoder core only: the package's main entry pulls in Node/DOM
// renderers that React Native does not have.
import { create } from 'qrcode/lib/core/qrcode';

/**
 * @typedef {Object} QrGrid
 * @property {number} size              modules per side
 * @property {number} version           QR version (1-40)
 * @property {string} errorLevel        'L' | 'M' | 'Q' | 'H'
 * @property {boolean[][]} dark         dark[row][col] = true when the module is dark
 * @property {boolean[][]} reserved     reserved[row][col] = true for function patterns
 * @property {Array<[number, number]>} finders     top-left [row, col] of each 7x7 eye
 * @property {Array<[number, number]>} alignments  centre [row, col] of each alignment mark
 */

/**
 * @param {string} text
 * @param {{ errorLevel?: 'L'|'M'|'Q'|'H', minVersion?: number }} [opts]
 * @returns {QrGrid}
 */
export function encodeQr(text, opts = {}) {
  if (typeof text !== 'string' || text.length === 0) {
    throw new Error('encodeQr: text must be a non-empty string');
  }
  const errorLevel = opts.errorLevel || 'H';
  // qrcode's `version` is exact and throws if the text doesn't fit, so treat
  // minVersion as a floor: only raise the version, never lower it.
  let qr = create(text, { errorCorrectionLevel: errorLevel });
  if (opts.minVersion && qr.version < opts.minVersion) {
    qr = create(text, { errorCorrectionLevel: errorLevel, version: Math.min(40, opts.minVersion) });
  }
  const { size, data, reservedBit } = qr.modules;

  const dark = [];
  const reserved = [];
  for (let r = 0; r < size; r += 1) {
    const dRow = new Array(size);
    const rRow = new Array(size);
    for (let c = 0; c < size; c += 1) {
      dRow[c] = Boolean(data[r * size + c]);
      rRow[c] = Boolean(reservedBit[r * size + c]);
    }
    dark.push(dRow);
    reserved.push(rRow);
  }

  return {
    size,
    version: qr.version,
    errorLevel,
    dark,
    reserved,
    finders: [[0, 0], [0, size - 7], [size - 7, 0]],
    alignments: alignmentCentres(qr.version),
  };
}

/** Centre positions of alignment patterns for a QR version (ISO 18004 Annex E). */
export function alignmentCentres(version) {
  if (version < 2) return [];
  const size = version * 4 + 17;
  const count = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 : Math.ceil((size - 13) / (count * 2 - 2)) * 2;
  const coords = [6];
  for (let p = size - 7; coords.length < count; p -= step) coords.splice(1, 0, p);

  const out = [];
  coords.forEach((r, i) => {
    coords.forEach((c, j) => {
      const last = coords.length - 1;
      const onFinder = (i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0);
      if (!onFinder) out.push([r, c]);
    });
  });
  return out;
}

/** True when [row, col] is inside a finder eye or its light separator ring. */
export function inFinderZone(size, row, col) {
  const near = (v) => v <= 7;
  const far = (v) => v >= size - 8;
  return (near(row) && near(col)) || (near(row) && far(col)) || (far(row) && near(col));
}
