/**
 * =========================================================
 * THE TENANT BODY COLOUR, APP-WIDE - LIKE WEB'S --bodycolor
 * =========================================================
 *
 * Web sets `body { background-color: var(--bodycolor) }`, paints cards with
 * it too, and draws text in its contrast colour (--bodycolortxt). Mobile
 * screens hard-code white instead (Colors.white, '#fff' - some 400 of them),
 * so installScaling.js swaps react-native's View, ScrollView, lists,
 * Pressable and Touchables for wrappers that do the same at render time:
 *
 *   - an opaque white background is painted with the body colour
 *     (pale greys, coloured fills and translucent white keep their own)
 *   - every element with a background of its own is a surface: the Text and
 *     Svg wrappers repaint the neutral ink inside it to read on that colour
 *
 * Ink rules (Text / TextInput / .svg):
 *   - unset, black or a grey         -> the surface's contrast colour
 *   - coloured (link, status, red *) -> untouched
 *   - pale grey / white              -> untouched
 *   - .svg: only dark neutral paint is repainted; an explicit <SvgTint> wins
 *
 * On a light surface nothing is repainted - the app's dark ink already reads
 * there - and while the body colour is white the wrappers do no work at all.
 *
 * A component that paints a fill React Native cannot see (a style the
 * wrappers do not get, an Animated.View) wraps its content in
 * <Surface color={fill}>. A <Modal> drops the opening screen's tint; its own
 * white cards are painted and tinted like any other.
 *
 * Dialog edges: on white a dialog card stood out against the dimmed screen,
 * but painted with the body colour it runs into the screen behind it (the
 * same colour, dimmed). Inside a <Modal> (or a <ModalEdge>, for a Paper
 * Portal) the first white (or body-coloured) surface down each branch - the
 * card - is outlined in the body's contrast colour at half strength. A
 * full-screen page (flex and no rounded corners) is left without one, and a
 * coloured border keeps its colour.
 */
import React, {createContext, useContext, useMemo} from 'react';
import {StyleSheet} from 'react-native';
import {
  getContrastTextColor,
  isOpaqueWhite,
  neutralInkTone,
  surfaceTintFor,
  withAlpha,
} from './themeColors';

export const SurfaceTintContext = createContext(null);

// The tenant body colour while it is not white, else null (BodySurface.js
// ThemeSurfaceRoot provides it). Null keeps every wrapper on its fast path.
export const BodyColorContext = createContext(null);

export const useSurfaceTint = () => useContext(SurfaceTintContext);

// True inside a dialog until its card (the first white surface down the
// branch) has been outlined. See "Dialog edges" in the header.
export const ModalEdgeContext = createContext(false);

/** Outlines the card inside an overlay that is not a <Modal> (a Paper Portal). */
export const ModalEdge = ({children}) => (
  <ModalEdgeContext.Provider value={true}>{children}</ModalEdgeContext.Provider>
);

const edgeColors = new Map();

/** The dialog-edge colour for a body colour: its contrast colour at half strength. */
export const modalEdgeColor = body => {
  let color = edgeColors.get(body);
  if (color === undefined) {
    color = withAlpha(getContrastTextColor(body), 0.5);
    edgeColors.set(body, color);
  }
  return color;
};

/**
 * The style that outlines a dialog card painted with `body`, or null for a
 * full-screen page. A missing border is added at 1px; an unset or dark neutral
 * border colour is repainted, and a coloured one is kept.
 */
export const modalEdgeStyle = (style, body) => {
  const flat = StyleSheet.flatten(style) || {};
  const rounded = Object.keys(flat).some(key => /Radius$/.test(key) && flat[key] > 0);
  if (flat.flex >= 1 && !rounded) {
    return null;
  }
  const edge = {};
  if (!(flat.borderWidth > 0)) {
    edge.borderWidth = 1;
  }
  if (flat.borderColor == null || neutralInkTone(flat.borderColor) === 'dark') {
    edge.borderColor = modalEdgeColor(body);
  }
  return edge;
};

/**
 * Content drawn on a surface painted `color`. A colour that paints nothing
 * (transparent, unset) keeps the tint of the surface underneath, and white
 * means the body colour, as it does for the wrapped components.
 */
export const Surface = ({color, children}) => {
  const outer = useContext(SurfaceTintContext);
  const body = useContext(BodyColorContext);
  const own = useMemo(
    () => surfaceTintFor(body && isOpaqueWhite(color) ? body : color),
    [body, color],
  );
  const value = own === undefined ? outer : own;
  return (
    <SurfaceTintContext.Provider value={value}>{children}</SurfaceTintContext.Provider>
  );
};

/** Ends an outer <Surface>: content on a surface whose ink is its own. */
export const SurfaceTintReset = ({children}) => (
  <SurfaceTintContext.Provider value={null}>{children}</SurfaceTintContext.Provider>
);

/**
 * Wraps react-native's Modal (installScaling.js) so a dialog never inherits
 * the tint of the screen that opened it: context crosses a <Modal>.
 */
export const withSurfaceTintReset = BaseModal => {
  const ResetModal = React.forwardRef((props, ref) => (
    <SurfaceTintContext.Provider value={null}>
      <ModalEdgeContext.Provider value={true}>
        <BaseModal ref={ref} {...props} />
      </ModalEdgeContext.Provider>
    </SurfaceTintContext.Provider>
  ));
  ResetModal.displayName = BaseModal.displayName || 'Modal';
  return ResetModal;
};

// One {backgroundColor} per body colour, rather than a new object per paint.
const bodyFills = new Map();
const bodyFill = body => {
  let fill = bodyFills.get(body);
  if (!fill) {
    fill = {backgroundColor: body};
    bodyFills.set(body, fill);
  }
  return fill;
};

/**
 * paintSurfaceStyle for a style already flattened (`flat`), so a caller that
 * needs the flat style for something else (Text's ink) flattens only once.
 */
export const paintFlatStyle = (style, flat, body) => {
  const bg = flat?.backgroundColor;
  if (style == null || !body || bg == null) {
    return {style, surface: undefined};
  }
  if (isOpaqueWhite(bg)) {
    return {style: [style, bodyFill(body)], surface: body};
  }
  return {style, surface: bg};
};

/**
 * { style, surface }: the style with an opaque white background painted with
 * `body`, and the colour the element's content sits on (undefined when it
 * paints no background of its own).
 */
export const paintSurfaceStyle = (style, body) => {
  if (style == null || !body) {
    return {style, surface: undefined};
  }
  return paintFlatStyle(style, StyleSheet.flatten(style), body);
};

// Whether a painted surface is the body colour: a white style painted with
// it, or one already set to it by hand (themeColors.body).
const isBodySurface = (surface, body) =>
  typeof surface === 'string' && surface.toUpperCase() === body.toUpperCase();

const PRESS_STATE = Object.freeze({pressed: false, hovered: false, focused: false});

// React internals and the like that must not be copied onto the wrapper.
const SKIP_STATICS = new Set([
  '$$typeof', 'render', 'arguments', 'caller', 'callee', 'length', 'name',
  'prototype', 'displayName', 'propTypes', 'defaultProps', 'contextType',
  'compare', 'type',
]);

// Statics can be inherited (a class extending ScrollView keeps
// ScrollView.Context on its parent), so the whole chain is walked. The lists
// read ScrollView.Context off the export.
const copyStatics = (target, source) => {
  for (
    let from = source;
    from && from !== Function.prototype && from !== Object.prototype;
    from = Object.getPrototypeOf(from)
  ) {
    Object.getOwnPropertyNames(from).forEach(key => {
      if (SKIP_STATICS.has(key) || key in target) {
        return;
      }
      const descriptor = Object.getOwnPropertyDescriptor(from, key);
      if (descriptor) {
        Object.defineProperty(target, key, descriptor);
      }
    });
  }
  return target;
};

/**
 * The painted versions of an element's style props: { overrides, surface,
 * edged }. `overrides` holds only the props that changed (null for none),
 * `surface` is what its content sits on, and `edged` marks a dialog card
 * (see "Dialog edges" in the header) - only its `style` is outlined.
 */
const paintStyleProps = (styleProps, values, body, edgePending) => {
  let overrides = null;
  let surface;
  let edged = false;
  styleProps.forEach((key, i) => {
    const value = values[i];
    if (value == null) {
      return;
    }
    const isFunction = typeof value === 'function';
    // A function style (Pressable) is read at rest for its surface.
    const resting = paintSurfaceStyle(isFunction ? value(PRESS_STATE) : value, body);
    if (surface === undefined) {
      surface = resting.surface;
    }
    const outline = edgePending && key === 'style' && isBodySurface(resting.surface, body);
    edged = edged || outline;
    if (isFunction) {
      overrides = overrides || {};
      overrides[key] = state => {
        const painted = paintSurfaceStyle(value(state), body).style;
        const edge = outline && modalEdgeStyle(painted, body);
        return edge ? [painted, edge] : painted;
      };
      return;
    }
    const edge = outline && modalEdgeStyle(resting.style, body);
    if (resting.style !== value || edge) {
      overrides = overrides || {};
      overrides[key] = edge ? [resting.style, edge] : resting.style;
    }
  });
  return {overrides, surface, edged};
};

/**
 * Wraps a react-native component so its `styleProps` are painted and its
 * content is tinted for the colour it draws (see the header). A function
 * style (Pressable) is painted per press state; its surface is read from the
 * resting state.
 *
 * The paint is memoised on the style props themselves, so an element that
 * re-renders with the same styles (a StyleSheet style, a list row whose
 * parent re-rendered) skips it, and a Pressable's style function keeps its
 * identity across renders.
 */
export const makeSurfacePainted = (Base, styleProps = ['style']) => {
  if (styleProps.length > 2) {
    throw new Error('makeSurfacePainted: at most two style props');
  }
  const [firstKey, secondKey] = styleProps;
  const Painted = React.forwardRef((props, ref) => {
    const body = useContext(BodyColorContext);
    const outer = useContext(SurfaceTintContext);
    const edgePending = useContext(ModalEdgeContext);
    const first = props[firstKey];
    const second = secondKey === undefined ? undefined : props[secondKey];
    const paint = useMemo(
      () => (body ? paintStyleProps(styleProps, [first, second], body, edgePending) : null),
      [body, edgePending, first, second],
    );
    if (!paint) {
      return <Base ref={ref} {...props} />;
    }

    const {overrides, surface, edged} = paint;
    // Old: the providers were added only when they changed something, so a
    // background change (a dropdown opening, a field disabled, a row selected)
    // switched the element between <Base> and <Provider><Base> - a different
    // tree to React, which remounted everything below it (a TextInput lost its
    // focus and text, mount effects ran again).
    // let element = <Base ref={ref} {...props} {...overrides} />;
    // if (edged) {
    //   element = (
    //     <ModalEdgeContext.Provider value={false}>{element}</ModalEdgeContext.Provider>
    //   );
    // }
    // const own = surface === undefined ? undefined : surfaceTintFor(surface);
    // if (own === undefined || own === outer) {
    //   return element;
    // }
    // return (
    //   <SurfaceTintContext.Provider value={own}>{element}</SurfaceTintContext.Provider>
    // );

    // While a body colour is on, the shape is always the same: both providers,
    // passing the outer values through when this element changes nothing. The
    // values are cached objects/booleans, so an unchanged one re-renders nothing.
    const own = surface === undefined ? undefined : surfaceTintFor(surface);
    return (
      <SurfaceTintContext.Provider value={own === undefined ? outer : own}>
        <ModalEdgeContext.Provider value={edged ? false : edgePending}>
          <Base ref={ref} {...props} {...overrides} />
        </ModalEdgeContext.Provider>
      </SurfaceTintContext.Provider>
    );
  });
  Painted.displayName = Base.displayName || Base.name;
  return copyStatics(Painted, Base);
};

// One {color} per tint colour, rather than a new object per Text.
const inkStyles = new Map();
const inkStyle = color => {
  let style = inkStyles.get(color);
  if (!style) {
    style = {color};
    inkStyles.set(color, style);
  }
  return style;
};

/**
 * The {color} a Text whose own colour is `color` takes on a surface tinted
 * `tint`, or null when it keeps its own: unset or dark neutral ink is
 * repainted, except unset ink in a nested Text, which inherits its parent's
 * (already repainted) colour.
 */
export const textInkOverride = (color, tint, insideText) => {
  if (!tint) {
    return null;
  }
  if (color == null ? insideText : neutralInkTone(color) !== 'dark') {
    return null;
  }
  return inkStyle(tint.color);
};

/**
 * A Text style with its neutral ink repainted for the surface, or the style
 * itself when nothing changes. Nested Text with no colour of its own
 * inherits its parent's (already repainted) colour. A Text with a background
 * of its own (a chip) is its own surface: a light one keeps its dark ink.
 */
export const tintTextStyle = (style, surfaceTint, insideText) => {
  if (!surfaceTint) {
    return style;
  }
  const flat = StyleSheet.flatten(style);
  const own = surfaceTintFor(flat?.backgroundColor);
  const override = textInkOverride(
    flat?.color,
    own === undefined ? surfaceTint : own,
    insideText,
  );
  if (!override) {
    return style;
  }
  return style == null ? override : [style, override];
};

/** A placeholder colour that reads on the surface (web's --placeholdercolor). */
export const tintPlaceholderColor = (color, surfaceTint) => {
  if (!surfaceTint) {
    return color;
  }
  return color == null || neutralInkTone(color) === 'dark' ? '#FFFFFFCC' : color;
};
