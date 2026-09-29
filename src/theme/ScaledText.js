import React, { createContext, useContext, useMemo } from 'react';
import { PixelRatio, StyleSheet } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import { isIconFontFamily, RN_DEFAULT_FONT_SIZE } from './scaleConfig';
import {
  selectFontScale,
  selectIconScale,
  selectPlatformTextScale,
  useAppScaleStore,
} from './scaleStore';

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

// Phones ignore the OS font-size setting (iOS Dynamic Type / Android Font
// size) so it cannot compound with the in-app scale and break layouts. iPads
// and Android tablets have the room for it, so they keep honouring it.
// DeviceInfo.isTablet() is fixed per device, unlike a window-size check, so
// split-screen and rotation do not flip it.
const FORCED_TEXT_PROPS = DeviceInfo.isTablet()
  ? {}
  : { allowFontScaling: false };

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
 * Returns `style` with its fontSize (and lineHeight, so tall text does not
 * clip) multiplied by the active scale. The original style is kept in front of
 * the override, so everything the caller set is preserved.
 */
export const scaleTextStyle = (style, fontScale, iconScale, insideText) => {
  if (fontScale === 1 && iconScale === 1) {
    return style;
  }

  const flat = StyleSheet.flatten(style);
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

  return style == null ? override : [style, override];
};

export const makeScaledText = BaseText => {
  const ScaledText = ({ style, ...rest }) => {
    // Android trim is applied here, not folded into fontScale, so the settings
    // UI keeps showing the same px value on both platforms.
    const fontScale =
      useAppScaleStore(selectFontScale) *
      useAppScaleStore(selectPlatformTextScale);
    const iconScale = useAppScaleStore(selectIconScale);
    const insideText = useContext(TextAncestorContext);

    const scaledStyle = useMemo(
      () => scaleTextStyle(style, fontScale, iconScale, insideText),
      [style, fontScale, iconScale, insideText],
    );

    // Spread last so no call site can turn OS font scaling back on for phones.
    return <BaseText {...rest} style={scaledStyle} {...FORCED_TEXT_PROPS} />;
  };

  // Keep the name React Native gave it so element inspectors, snapshot tests
  // and testID lookups read the same as before.
  ScaledText.displayName = BaseText.displayName || 'Text';
  return copyStatics(ScaledText, BaseText);
};

export const makeScaledTextInput = BaseTextInput => {
  const ScaledTextInput = ({ style, ...rest }) => {
    const fontScale =
      useAppScaleStore(selectFontScale) *
      useAppScaleStore(selectPlatformTextScale);
    const iconScale = useAppScaleStore(selectIconScale);

    const scaledStyle = useMemo(
      () => scaleTextStyle(style, fontScale, iconScale, false),
      [style, fontScale, iconScale],
    );

    return (
      <BaseTextInput {...rest} style={scaledStyle} {...FORCED_TEXT_PROPS} />
    );
  };

  ScaledTextInput.displayName = BaseTextInput.displayName || 'TextInput';
  return copyStatics(ScaledTextInput, BaseTextInput);
};
