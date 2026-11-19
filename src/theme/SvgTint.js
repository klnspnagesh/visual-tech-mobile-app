/**
 * =========================================================
 * ICONS TAKE THEIR COLOUR FROM THE SURFACE THEY SIT ON
 * =========================================================
 *
 * Web's rule (GlobalComponents/style_reference.js, "Icons inherit"): an icon
 * on the themed header is drawn in the header's text colour. Our .svg assets
 * carry hard-coded fills, so a surface that is painted with a tenant colour
 * wraps its icons in <SvgTint> and ScaledSvg.js repaints them:
 *
 *   - ink (any dark or mid paint)          -> `color`
 *   - light paint (white detail lines)     -> `surface`, so a filled icon's
 *     interior detail keeps reading as the background (web's "inverse
 *     coloration" for filled variants)
 *   - none / transparent / url(#...)       -> untouched
 *
 * Nothing outside an <SvgTint> changes, and ScaledSvg does no extra work there.
 */
import React, {createContext, useMemo} from 'react';
import {neutralInkTone} from './themeColors';

export const SvgTintContext = createContext(null);

export const SvgTint = ({color, surface, children}) => {
  const value = useMemo(
    () => (color ? {color, surface: surface || 'transparent'} : null),
    [color, surface],
  );
  return <SvgTintContext.Provider value={value}>{children}</SvgTintContext.Provider>;
};

/**
 * Ends an outer <SvgTint>: for a surface of its own (a popover or menu opened
 * from a tinted header) whose icons keep their own paint. Context crosses a
 * <Modal>, so without this a white menu's icons are drawn in the header's
 * text colour and vanish.
 */
export const SvgTintReset = ({children}) => (
  <SvgTintContext.Provider value={null}>{children}</SvgTintContext.Provider>
);

const PAINT_PROPS = ['fill', 'stroke', 'color'];
const LIGHT_PAINT_BRIGHTNESS = 200;

const isLightPaint = value => {
  const v = value.trim().toLowerCase();
  if (v === 'white') {
    return true;
  }
  const hex = v.startsWith('#') ? v.slice(1) : null;
  if (!hex || ![3, 6, 8].includes(hex.length)) {
    return false;
  }
  const full = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > LIGHT_PAINT_BRIGHTNESS;
};

export const tintPaint = (value, tint) => {
  if (typeof value !== 'string') {
    return value;
  }
  const v = value.trim().toLowerCase();
  if (v === 'none' || v === 'transparent' || v.startsWith('url(')) {
    return value;
  }
  if (v === 'currentcolor') {
    return tint.color;
  }
  // A body surface's tint (SurfaceTint.js) only repaints dark neutral ink, so
  // a coloured icon (a status, a brand mark) keeps its meaning there, and a
  // pale grey icon (an inactive tab) stays visible rather than taking the
  // surface colour.
  if (tint.neutralOnly) {
    return neutralInkTone(value) === 'dark' ? tint.color : value;
  }
  return isLightPaint(value) ? tint.surface : tint.color;
};

/** The props with every paint mapped; the same object when nothing changed. */
export const tintProps = (props, tint) => {
  let next = null;
  PAINT_PROPS.forEach(prop => {
    if (props[prop] !== undefined) {
      const painted = tintPaint(props[prop], tint);
      if (painted !== props[prop]) {
        next = next || {...props};
        next[prop] = painted;
      }
    }
  });
  return next || props;
};

/**
 * Repaints an svg's element tree. `skipTypes` (Defs, ...) are left whole:
 * gradients, patterns and masks are not ink.
 */
export const tintTree = (children, tint, skipTypes) =>
  React.Children.map(children, child => {
    if (!React.isValidElement(child) || skipTypes.includes(child.type)) {
      return child;
    }
    const props = tintProps(child.props, tint);
    const nested = child.props.children;
    // A children argument always replaces the element's own, even undefined,
    // so it is only passed when there are children to repaint.
    return nested === undefined
      ? React.cloneElement(child, props === child.props ? undefined : props)
      : React.cloneElement(child, props, tintTree(nested, tint, skipTypes));
  });
