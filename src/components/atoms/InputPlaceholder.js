import React from 'react';
import {Platform, StyleSheet, Text, View} from 'react-native';

/**
 * A single-line input's placeholder, drawn by the app on Android.
 *
 * Android lays the native hint of a single-line EditText out over two lines
 * once it is longer than the field - common at a large text size - and the
 * field then clips the second line ("Enter old password" showed as
 * "Enter old"). This draws it as one ellipsized line over the empty input
 * instead; the input is given no native placeholder while it shows.
 *
 * Usage, inside a View that wraps only the TextInput:
 *
 *   const overlay = showsPlaceholderOverlay({placeholder, isEmpty, multiline});
 *   <TextInput placeholder={overlay ? undefined : placeholder} ... />
 *   {overlay && <InputPlaceholder text={placeholder} style={inputStyle} color={c} />}
 *
 * `isEmpty` must reflect what is actually in the field, so the overlay can
 * never sit over typed text: for a controlled input that is `value === ''`;
 * for an uncontrolled one the caller tracks it from onChangeText (see
 * CustomTextInput). iOS truncates its placeholder correctly and keeps the
 * native one.
 */
export const showsPlaceholderOverlay = ({placeholder, isEmpty, multiline}) =>
  Platform.OS === 'android' && !multiline && !!placeholder && !!isEmpty;

/**
 * `frame` ({x, y, width, height}, e.g. the input's onLayout) places it over
 * an input it does not wrap; without it, it fills its parent.
 *
 * The wrapping View, not the Text, carries pointerEvents="none": Android
 * ignores it on a Text, which then swallowed taps meant for the input.
 */
const InputPlaceholder = ({text, style, color, frame}) => (
  <View
    pointerEvents="none"
    style={[
      StyleSheet.absoluteFill,
      frame
        ? {
            left: frame.x,
            top: frame.y,
            width: frame.width,
            height: frame.height,
            right: undefined,
            bottom: undefined,
          }
        : null,
    ]}>
    <Text
      numberOfLines={1}
      style={[style, styles.overlay, color ? {color} : null]}>
      {text}
    </Text>
  </View>
);

export default InputPlaceholder;

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    // Matches the EditText's own text inset on Android.
    paddingHorizontal: 4,
    textAlignVertical: 'center',
    // The input's own layout props must not move the overlay.
    margin: 0,
    marginTop: 0,
    marginBottom: 0,
    marginLeft: 0,
    marginRight: 0,
    flex: 0,
    width: undefined,
    height: undefined,
    minHeight: undefined,
  },
});
