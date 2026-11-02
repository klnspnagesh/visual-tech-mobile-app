/**
 * =========================================================
 * APP-WIDE TEXT / ICON SCALING - THE <Svg> WRAPPER
 * =========================================================
 *
 * Most of this app's icons are .svg assets under src/assets/Images, imported
 * as components by react-native-svg-transformer. Those compile down to
 * `<Svg width={..} height={..}>`, so scaling them means scaling Svg itself.
 *
 * metro.config.js points `react-native-svg` at this module, but ONLY for
 * imports coming from a .svg file. That keeps the redirect off hand-written
 * react-native-svg code (the chart screens), which draws to its own
 * coordinate system and must not be resized by an icon setting. It also means
 * this file's own require below resolves to the real package - it is a .js
 * file, so it is not redirected, and there is no cycle.
 *
 * CommonJS on purpose: the export has to be a Proxy over the real module
 * namespace, which ES export syntax cannot express.
 */

const React = require('react');
const RealSvgModule = require('react-native-svg');
const { MAX_SCALED_SVG_PX } = require('./scaleConfig');
const { useLimitedIconScale } = require('./ScaleLimit');

const RealSvg = RealSvgModule.default;

const NUMERIC = /^\d+(\.\d+)?$/;

/**
 * Scales one dimension, leaving anything it cannot safely resize untouched:
 * percentages and other strings ('100%'), missing values (the SVG is sized by
 * its viewBox), and artwork-sized assets.
 */
const scaleDimension = (value, scale) => {
  let n = null;
  if (typeof value === 'number') {
    n = value;
  } else if (typeof value === 'string' && NUMERIC.test(value)) {
    n = Number(value);
  }

  if (n === null || !Number.isFinite(n) || n <= 0 || n > MAX_SCALED_SVG_PX) {
    return value;
  }

  return Math.round(n * scale);
};

const ScaledSvg = props => {
  // The store's icon scale, held to the nearest ScaleLimit.
  const iconScale = useLimitedIconScale();

  if (iconScale === 1) {
    return React.createElement(RealSvg, props);
  }

  return React.createElement(RealSvg, {
    ...props,
    width: scaleDimension(props.width, iconScale),
    height: scaleDimension(props.height, iconScale),
  });
};

ScaledSvg.displayName = 'Svg';

// Everything except the Svg root itself (Path, G, Defs, ...) passes straight
// through to the real package.
module.exports = new Proxy(RealSvgModule, {
  get(target, property, receiver) {
    if (property === 'default' || property === 'Svg') {
      return ScaledSvg;
    }
    return Reflect.get(target, property, receiver);
  },
});
