import React, {forwardRef, useState} from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {theme} from '../../theme';
import {scale} from '../../utils/Responsive';
import InputPlaceholder, {showsPlaceholderOverlay} from '../atoms/InputPlaceholder';
import formStyles, {formColors, formTextStyles} from './form.styles';

const ICON_HIT_SLOP = {top: 10, bottom: 10, left: 10, right: 10};

/**
 * Bordered text input (Figma "Self Text Field").
 *
 * RightIcon + onRightIconPress add a tappable trailing icon, e.g. a map pin
 * that opens an address picker. With maxLength, a warning shows once the
 * limit is hit (same copy as CustomTextInputField); showCounter adds "n/max".
 */
const FormTextInput = forwardRef(
  (
    {
      value,
      onChangeText,
      placeholder,
      editable = true,
      multiline = false,
      keyboardType = 'default',
      autoCapitalize,
      maxLength,
      showCounter = false,
      hasError = false,
      RightIcon,
      onRightIconPress,
      rightIconTestID,
      testID,
      onFocus,
      onBlur,
    },
    ref,
  ) => {
    const [hasTyped, setHasTyped] = useState(false);
    const [typedEmpty, setTypedEmpty] = useState(true);
    const length = value?.length ?? 0;
    const limitReached = hasTyped && !!maxLength && length >= maxLength;
    // See atoms/InputPlaceholder: Android wraps and clips a long placeholder at large text.
    const isEmpty = value === undefined || value === null ? typedEmpty : value === '';
    const showPlaceholderOverlay = showsPlaceholderOverlay({placeholder, isEmpty, multiline});
    const inputStyle = [
      formStyles.valueText,
      formStyles.inputInWrap,
      styles.input,
      multiline && styles.multiline,
    ];

    const handleChangeText = text => {
      setHasTyped(true);
      setTypedEmpty(!text);
      onChangeText?.(text);
    };

    return (
      <View>
        <View
          style={[
            formStyles.fieldBox,
            hasError && formStyles.fieldBoxError,
            !editable && formStyles.fieldBoxDisabled,
          ]}>
          <View style={formStyles.inputWrap}>
            <TextInput
              ref={ref}
              value={value}
              onChangeText={handleChangeText}
              placeholder={showPlaceholderOverlay ? undefined : placeholder}
              placeholderTextColor={formColors.placeholder}
              editable={editable}
              multiline={multiline}
              keyboardType={keyboardType}
              autoCapitalize={autoCapitalize}
              maxLength={maxLength}
              testID={testID}
              accessible={true}
              accessibilityLabel={testID}
              onFocus={onFocus}
              onBlur={onBlur}
              style={inputStyle}
            />
            {showPlaceholderOverlay ? (
              <View pointerEvents="none" style={formStyles.placeholderFrame}>
                <InputPlaceholder text={placeholder} style={inputStyle} color={formColors.placeholder} />
              </View>
            ) : null}
          </View>
          {showCounter && maxLength && length > 0 ? (
            <Text style={styles.counter}>{`${length}/${maxLength}`}</Text>
          ) : null}
          {RightIcon ? (
            <Pressable
              testID={rightIconTestID}
              accessible={true}
              accessibilityLabel={rightIconTestID}
              accessibilityRole="button"
              hitSlop={ICON_HIT_SLOP}
              disabled={!onRightIconPress}
              onPress={onRightIconPress}>
              <RightIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
            </Pressable>
          ) : null}
        </View>
        {limitReached ? (
          <Text style={styles.limitWarning}>
            {`Character limit reached (${maxLength} characters max)`}
          </Text>
        ) : null}
      </View>
    );
  },
);

export default React.memo(FormTextInput);

const styles = StyleSheet.create({
  // The box supplies the padding; strip the platform defaults so a single
  // line lands on the Figma 36pt height.
  input: {
    padding: 0,
    margin: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  // Starts one line tall like the Figma field and grows with the text.
  multiline: {
    textAlignVertical: 'top',
  },
  counter: {
    ...formTextStyles.sub,
    fontSize: theme.fontSize.px11,
    lineHeight: 16,
    color: formColors.placeholder,
    alignSelf: 'flex-end',
  },
  limitWarning: {
    ...formTextStyles.sub,
    fontSize: theme.fontSize.xs,
    lineHeight: 16,
    color: formColors.error,
    marginTop: scale(theme.spacing.xxs),
  },
});
