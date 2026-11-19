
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
