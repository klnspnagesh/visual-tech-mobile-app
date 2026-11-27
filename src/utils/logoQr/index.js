// Logo QR codes, mobile copy of visual-tech-web src/utils/logoQr (encode,
// layout, blend, sampler, svg, generate and presets are the same files; only
// encode.js imports the qrcode core directly). Keep the two in step so both
// apps draw the same code for a division.
// The web copy also scan-checks each code in the browser with jsQR; here the
// first-attempt settings of each preset are used, which the web test suite
// (scripts/logo-qr-tests) checks scan with a share link of real length.
export { encodeQr } from './encode';
export { buildLayout, KIND } from './layout';
export { renderSvg, DEFAULT_STYLE } from './svg';
export { samplerFromRGBA } from './sampler';
export { createLogoQr } from './generate';
export {
  QR_LOGO_MODES,
  QR_LOGO_PRESETS,
  QR_DOT_SHAPES,
  QR_EYE_SHAPES,
  presetForMode,
  presetForSettings,
  cleanQrStyle,
  needsStyledPlain,
  qrContrast,
} from './presets';
