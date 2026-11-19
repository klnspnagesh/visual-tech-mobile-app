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
const { SvgTintContext, tintProps, tintTree } = require('./SvgTint');
const { SurfaceTintContext } = require('./SurfaceTint');

const RealSvg = RealSvgModule.default;

// Not ink: left whole when an icon is tinted (see SvgTint.js).
const UNTINTED_TYPES = [
  RealSvgModule.Defs,
  RealSvgModule.LinearGradient,
  RealSvgModule.RadialGradient,
  RealSvgModule.Pattern,
  RealSvgModule.Mask,
  RealSvgModule.ClipPath,
].filter(Boolean);

/** Inside an <SvgTint>, the icon is repainted in the surface's colours. */
const applyTint = (props, tint) => {
  if (!tint) {
    return props;
  }
  return {
    ...tintProps(props, tint),
    children: tintTree(props.children, tint, UNTINTED_TYPES),
  };
};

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
  // An explicit <SvgTint> wins; otherwise a dark body surface repaints the
  // icon's neutral paint (SurfaceTint.js).
  const svgTint = React.useContext(SvgTintContext);
  const surfaceTint = React.useContext(SurfaceTintContext);
  const surfaceSvgTint = React.useMemo(
    () => (surfaceTint ? { ...surfaceTint, neutralOnly: true } : null),
    [surfaceTint],
  );
  const tinted = applyTint(props, svgTint || surfaceSvgTint);

  if (iconScale === 1) {
    return React.createElement(RealSvg, tinted);
  }

  return React.createElement(RealSvg, {
    ...tinted,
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
