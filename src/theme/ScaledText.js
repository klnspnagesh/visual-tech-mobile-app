import React, { createContext, useContext, useMemo } from 'react';
import { PixelRatio, Platform, StyleSheet } from 'react-native';
import { applyLimit, useScaleLimit } from './ScaleLimit';
import {
  combinedTextScale,
  isIconFontFamily,
  RN_DEFAULT_FONT_SIZE,
} from './scaleConfig';
import {
  selectFontScale,
  selectIconScale,
  selectIosBoldText,
  selectOsTextScale,
  useAppScaleStore,
} from './scaleStore';
import {
  BodyColorContext,
  SoftLayersContext,
  SurfaceTintContext,
  paintFlatStyle,
  textInkOverride,
  tintPlaceholderColor,
} from './SurfaceTint';
import { surfaceTintFor } from './themeColors';

/**
 * =========================================================
 * APP-WIDE TEXT / ICON SCALING - THE <Text> WRAPPER
 * =========================================================
 *
 * installScaling.js swaps React Native's Text and TextInput for these, so
 * every string and every vector icon in the app is scaled at the leaf without
 * any screen having to opt in.
 *
 * Two things fall out of doing it here rather than at the call sites:
 *
 *  - Coverage is total. Roughly half the app's ~1150 fontSize declarations sit
 *    in module-level StyleSheet.create blocks that are evaluated once at
 *    import time and could never react to a setting.
 *
 *  - React.memo cannot block it. The subscription is on the leaf that draws
 *    the text, so a memoised ancestor that does not re-render is irrelevant.
 *
 * react-native-vector-icons draws an icon as a <Text> whose fontFamily is the
 * icon font and whose fontSize is the `size` prop, so the same wrapper covers
 * every icon - it just scales those on the icon setting instead of the text
 * setting. See scaleConfig.isIconFontFamily.
 */

// `false` outside a <Text>, `true` inside one. Required so that a nested
// <Text> with no fontSize of its own keeps inheriting its parent's size.
let TextAncestorContext;
try {
  TextAncestorContext =
    require('react-native').unstable_TextAncestorContext ||
    // The public export above carries an unstable_ prefix; this is the
    // fallback for the day it gets renamed.
    // eslint-disable-next-line @react-native/no-deep-imports
    require('react-native/Libraries/Text/TextAncestorContext').default;
} catch (error) {
  // Last resort. Nested <Text> without a size of its own would then be sized
  // explicitly rather than inheriting, so keep the two lookups above working.
  TextAncestorContext = createContext(false);
}

const round = value => PixelRatio.roundToNearestPixel(value);

// React Native's own OS font scaling is off everywhere. The device font size
// is still honoured - the wrappers multiply it in (scaleConfig.osTextScaleFor)
// - but doing it in JS lets it be floored at 1, capped, and kept off icons,
// none of which allowFontScaling can do. The OS Bold Text setting is undone
// here on iOS (unboldSystemWeight) and in MainActivity.attachBaseContext on
// Android, where JS cannot see or reach it.
const FORCED_TEXT_PROPS = { allowFontScaling: false };

const SINGLE_LINE = { numberOfLines: 1 };

// React Native hangs statics off these components that other libraries reach
// for - react-native-keyboard-aware-scroll-view calls TextInput.State
// .currentlyFocusedInput(), for one - so the wrapper has to carry them over or
// those callers blow up on a component that no longer has them.
const REACT_INTERNALS = new Set([
  '$$typeof',
  'arguments',
  'caller',
  'callee',
  'length',
  'name',
  'prototype',
  'displayName',
  'defaultProps',
  'propTypes',
]);

const copyStatics = (target, source) => {
  Object.getOwnPropertyNames(source).forEach(key => {
    if (REACT_INTERNALS.has(key) || key in target) {
      return;
    }
    const descriptor = Object.getOwnPropertyDescriptor(source, key);
    if (descriptor) {
      Object.defineProperty(target, key, descriptor);
    }
  });
  return target;
};

/**
 * A text element's own fixed size, loosened into a floor once its text is
 * scaled up, so the box grows with the text rather than clipping it. Covers
 * the common shapes: a badge or label with a `height`, a single-line input
 * with a `height`, and a square/circle count badge (width === height).
 *
 * Only the element itself - a fixed-size parent View still has to be changed
 * at the call site (height -> minHeight).
 */
const relaxFixedSize = flat => {
  const loosened = {};
  const { height, width } = flat;
  if (typeof height === 'number') {
    loosened.height = undefined;
    loosened.minHeight = Math.max(height, flat.minHeight ?? 0);
    if (typeof width === 'number' && width === height) {
      loosened.width = undefined;
      loosened.minWidth = Math.max(width, flat.minWidth ?? 0);
    }
  }
  if (typeof flat.maxHeight === 'number') {
    loosened.maxHeight = undefined;
  }
  return loosened;
};

/**
 * Returns `style` with its fontSize (and lineHeight, so tall text does not
 * clip) multiplied by the active scale. The original style is kept in front of
 * the override, so everything the caller set is preserved.
 *
 * When the text is scaled UP and `relaxSize` is set, the element's own fixed
 * height is turned into a minHeight as well (relaxFixedSize). Off for a
 * multiline input, which is meant to keep its box and scroll inside it.
 */
export const scaleTextStyle = (
  style,
  fontScale,
  iconScale,
  insideText,
  relaxSize = true,
  // The caller's StyleSheet.flatten(style), when it already has one (the body
  // colour path), so the style is not flattened twice per render.
  flatStyle,
) => {
  if (fontScale === 1 && iconScale === 1) {
    return style;
  }

  // const flat = StyleSheet.flatten(style);
  const flat = flatStyle !== undefined ? flatStyle : StyleSheet.flatten(style);
  const scale = isIconFontFamily(flat?.fontFamily) ? iconScale : fontScale;
  if (scale === 1) {
    return style;
  }

  const declaredSize = flat?.fontSize;
  const hasOwnSize = typeof declaredSize === 'number';

  // A nested <Text> with no size of its own inherits from its parent, which
  // this wrapper has already scaled. Injecting a size here would replace that
  // inherited size with the default and visibly shrink the text.
  if (!hasOwnSize && insideText) {
    return style;
  }

  const override = {
    fontSize: round((hasOwnSize ? declaredSize : RN_DEFAULT_FONT_SIZE) * scale),
  };

  if (typeof flat?.lineHeight === 'number') {
    override.lineHeight = round(flat.lineHeight * scale);
  }

  if (relaxSize && scale > 1 && flat) {
    Object.assign(override, relaxFixedSize(flat));
  }

  return style == null ? override : [style, override];
};

/**
 * iOS Bold Text, cancelled out in JS.
 *
 * With Bold Text on, iOS draws the SYSTEM font one weight up (Regular comes
 * out Semibold), so text is wider than designed. React Native measures with
 * that same font, so nothing clips - but the app no longer looks as designed.
 * Asking for one weight lighter lands back on the designed weight, measured
 * in the iOS simulator for every weight: 300->Regular, 400->Semibold,
 * 500->Bold, 600->Heavy, 800->Black. Medium (500) has no exact inverse and
 * comes out Regular.
 *
 * Bundled fonts (the app's Roboto, icon fonts) are never changed by Bold
 * Text, so only text without a fontFamily (or 'System') is touched. Nested
 * <Text> inherits its parent's family, which this cannot see, so only the
 * outermost <Text> is adjusted; a nested run with its own weight keeps it.
 */
const BOLD_TEXT_INVERSE = {
  100: '100',
  200: '100',
  300: '200',
  400: '300',
  500: '300',
  600: '400',
  700: '500',
  800: '600',
  900: '800',
};

const NAMED_WEIGHTS = { normal: 400, bold: 700 };

export const unboldSystemWeight = (style, insideText) => {
  if (insideText) {
    return null;
  }
  const flat = StyleSheet.flatten(style) || {};
  if (flat.fontFamily && flat.fontFamily !== 'System') {
    return null;
  }
  const declared = flat.fontWeight ?? 400;
  const weight = NAMED_WEIGHTS[declared] ?? Number(declared);
  const lighter = BOLD_TEXT_INVERSE[weight];
  return lighter ? { fontWeight: lighter } : null;
};

const withBoldTextUndone = (style, iosBoldText, insideText) => {
  if (!iosBoldText || Platform.OS !== 'ios') {
    return style;
  }
  const lighter = unboldSystemWeight(style, insideText);
  if (!lighter) {
    return style;
  }
  return style == null ? lighter : [style, lighter];
};

/**
 * The device font-size multiplier for one element, honouring React Native's
 * own opt-outs so a call site can still use them: allowFontScaling={false}
 * ignores the device size (decorative glyphs, text inside a fixed graphic),
 * maxFontSizeMultiplier caps it. The in-app step applies either way.
 */
const osScaleFor = (
  osTextScale,
  { allowFontScaling, maxFontSizeMultiplier },
) => {
  if (allowFontScaling === false) {
    return 1;
  }
  if (typeof maxFontSizeMultiplier === 'number' && maxFontSizeMultiplier >= 1) {
    return Math.min(osTextScale, maxFontSizeMultiplier);
  }
  return osTextScale;
};

/**
 * Floor for adjustsFontSizeToFit: shrink-to-fit may take back what the text
 * settings added, never go below the designed size. So at the default size it
 * does nothing - a title that used to wrap or ellipsize still does - and on
 * Android, where it also shrinks to fit a constrained HEIGHT, it cannot make
 * text smaller than designed either. Returns null when there is nothing to do.
 */
const fitFloorFor = (fontScale, { adjustsFontSizeToFit, minimumFontScale }) => {
  if (!adjustsFontSizeToFit) {
    return null;
  }
  const floor = Math.min(1, 1 / fontScale);
  const requested = typeof minimumFontScale === 'number' ? minimumFontScale : 0;
  return { minimumFontScale: Math.max(requested, floor) };
};

export const makeScaledText = BaseText => {
  const ScaledText = ({ style, ...rest }) => {
    // In-app step x device font size, capped at MAX_TEXT_SCALE. Icons use
    // iconScale instead (see scaleTextStyle), which the store caps the same way.
    // Both held to the nearest ScaleLimit (app chrome, e.g. a header bar).
    const limit = useScaleLimit();
    const fontScale = applyLimit(
      combinedTextScale(
        useAppScaleStore(selectFontScale),
        osScaleFor(useAppScaleStore(selectOsTextScale), rest),
      ),
      limit?.text,
      limit?.exact,
    );
    const iconScale = applyLimit(
      useAppScaleStore(selectIconScale),
      limit?.icon,
      limit?.exact,
    );
    const iosBoldText = useAppScaleStore(selectIosBoldText);
    const insideText = useContext(TextAncestorContext);
    // On a dark tenant surface, neutral ink is repainted to read on it
    // (SurfaceTint.js). Null everywhere else, which costs nothing.
    const surfaceTint = useContext(SurfaceTintContext);
    const body = useContext(BodyColorContext);
    // Soft layers on: mid-grey text keeps a quieter tier (textInkOverride).
    const soft = useContext(SoftLayersContext) != null;

    const scaledStyle = useMemo(() => {
      // const scale = s =>
      //   withBoldTextUndone(scaleTextStyle(s, fontScale, iconScale, insideText), iosBoldText, insideText);
      const scale = (s, flatStyle) =>
        withBoldTextUndone(
          scaleTextStyle(s, fontScale, iconScale, insideText, true, flatStyle),
          iosBoldText,
          insideText,
        );
      if (!body && !surfaceTint) {
        return scale(style);
      }
      // Flattened once for both the paint and the ink. A white Text
      // background (a label "chip") takes the body colour too, and a Text
      // with a fill of its own is its own surface.
      const flat = StyleSheet.flatten(style);
      const painted = paintFlatStyle(style, flat, body);
      const own =
        painted.surface === undefined ? undefined : surfaceTintFor(painted.surface);
      const ink = textInkOverride(flat?.color, own === undefined ? surfaceTint : own, insideText, soft);
      // const scaled = scale(painted.style);
      const scaled = scale(painted.style, flat);
      if (!ink) {
        return scaled;
      }
      return scaled == null ? ink : [scaled, ink];
    }, [style, body, fontScale, iconScale, insideText, iosBoldText, surfaceTint, soft]);

    // Spread last: React Native's own OS scaling stays off; osScaleFor has
    // already applied the device size the way the caller asked.
    return (
      <BaseText
        {...rest}
        {...fitFloorFor(fontScale, rest)}
        style={scaledStyle}
        {...FORCED_TEXT_PROPS}
      />
    );
  };

  // Keep the name React Native gave it so element inspectors, snapshot tests
  // and testID lookups read the same as before.
  ScaledText.displayName = BaseText.displayName || 'Text';
  return copyStatics(ScaledText, BaseText);
};

export const makeScaledTextInput = BaseTextInput => {
  const ScaledTextInput = ({ style, ...rest }) => {
    // In-app step x device font size, capped at MAX_TEXT_SCALE. Icons use
    // iconScale instead (see scaleTextStyle), which the store caps the same way.
    // Both held to the nearest ScaleLimit (app chrome, e.g. a header bar).
    const limit = useScaleLimit();
    const fontScale = applyLimit(
      combinedTextScale(
        useAppScaleStore(selectFontScale),
        osScaleFor(useAppScaleStore(selectOsTextScale), rest),
      ),
      limit?.text,
      limit?.exact,
    );
    const iconScale = applyLimit(
      useAppScaleStore(selectIconScale),
      limit?.icon,
      limit?.exact,
    );
    const iosBoldText = useAppScaleStore(selectIosBoldText);
    // Like web's inputs: a white field takes the tenant body colour, and its
    // text and placeholder read on whatever it sits on (SurfaceTint.js).
    const body = useContext(BodyColorContext);
    const outerTint = useContext(SurfaceTintContext);

    const { scaledStyle, inputTint } = useMemo(() => {
      // const scale = s =>
      //   withBoldTextUndone(
      //     scaleTextStyle(s, fontScale, iconScale, false, !rest.multiline),
      const scale = (s, flatStyle) =>
        withBoldTextUndone(
          scaleTextStyle(s, fontScale, iconScale, false, !rest.multiline, flatStyle),
          iosBoldText,
          false,
        );
      if (!body && !outerTint) {
        return { scaledStyle: scale(style), inputTint: outerTint };
      }
      // Flattened once for both the paint and the ink.
      const flat = StyleSheet.flatten(style);
      const painted = paintFlatStyle(style, flat, body);
      const own =
        painted.surface === undefined ? undefined : surfaceTintFor(painted.surface);
      // A field with a fill of its own is its own surface (a dark body-coloured
      // box inside a dialog still gets light text).
      const tint = own === undefined ? outerTint : own;
      const ink = textInkOverride(flat?.color, tint, false);
      // const scaled = scale(painted.style);
      const scaled = scale(painted.style, flat);
      return {
        scaledStyle: ink ? (scaled == null ? ink : [scaled, ink]) : scaled,
        inputTint: tint,
      };
    }, [style, body, outerTint, fontScale, iconScale, rest.multiline, iosBoldText]);
    const placeholderTextColor = tintPlaceholderColor(
      rest.placeholderTextColor,
      inputTint,
    );

    // Android lets a single-line input's placeholder wrap onto a second line,
    // which the input then clips - common once the text is large. One line,
    // unless the caller said otherwise.
    const lineProps =
      Platform.OS === 'android' && !rest.multiline && rest.numberOfLines == null
        ? SINGLE_LINE
        : null;

    return (
      <BaseTextInput
        {...rest}
        {...lineProps}
        placeholderTextColor={placeholderTextColor}
        style={scaledStyle}
        {...FORCED_TEXT_PROPS}
      />
    );
  };

  ScaledTextInput.displayName = BaseTextInput.displayName || 'TextInput';
  return copyStatics(ScaledTextInput, BaseTextInput);
};
