import React from 'react';
import { View, Text, StyleSheet, Pressable,ActivityIndicator } from 'react-native';
import Colors from '../utils/Colors';
import {theme, SvgTint, buttonPaint, useThemeColors} from '../theme';
import {
  FlexProps,
  JustifyContentProps,
  alignProps,
} from '../utils/Values';

// Same as web's buttons (.cmnbtn / GlobalComponents/button.js): filled with the
// tenant's header colour (color_secondary) with the contrast text colour for
// it, and the tertiary colour while pressed (web's hover/press). The label and
// .svg icon follow, so a caller's text colour is not used on a themed button.
//
// A caller that sets its own backgroundColor (a transparent icon-only button,
// say) keeps all of its own colours.
const hasOwnBackground = style =>
  StyleSheet.flatten(style)?.backgroundColor !== undefined;

const DynamicButton = ({
  testID,
  title,
  Icon,
  onPress,
  btnSizeValue = 20,
  style = {},
  textStyle,
  iconStyle,
  titleStyle,
  loading = false,
  disabled = false,
  hitSlop,

}) => {
  const isDisabled = disabled || loading;
  const themeColors = useThemeColors();
  const themed = !hasOwnBackground(style);
  // Fill and text colour for the current press state, or null when the caller
  // owns the colours.
  const paint = pressed => (themed ? buttonPaint(themeColors, pressed) : null);

  return (
    <Pressable
      style={({pressed}) => {
        const p = paint(pressed && !isDisabled);
        return [
          styles.buttonContainer,
          isDisabled && styles.disabledBtn,
          style,
          // After the caller's style: the default grey border some callers
          // restate would otherwise ring the filled button.
          p && {backgroundColor: p.fill, borderColor: p.fill},
        ];
      }}
      onPress={onPress}
      disabled={isDisabled}
      hitSlop={hitSlop}
      testID={testID}
      accessible={true}
      accessibilityLabel={testID}
    >
      {({pressed}) => {
        const p = paint(pressed && !isDisabled);
        const content = (
          <>
            <View style={styles.innerView}>
              <Text
                style={[
                  styles.buttonText,
                  titleStyle,
                  textStyle,
                  p && { color: p.text },
                  loading && { opacity: 0 },
                ]}
              >
                {title}
              </Text>
              {Icon && !loading && (
                <Icon width={btnSizeValue} height={btnSizeValue} style={iconStyle} />
              )}
            </View>
            {loading && (
              <ActivityIndicator
                size="small"
                color={p ? p.text : Colors.blue7}
                style={styles.loader}
              />
            )}
          </>
        );
        // A caller-coloured button is left to whatever surface it sits on.
        return p ? (
          <SvgTint color={p.text} surface={p.fill}>
            {content}
          </SvgTint>
        ) : (
          content
        );
      }}
    </Pressable>
  );
};

export default DynamicButton;

const styles = StyleSheet.create({
  buttonContainer: {
    width: '45%',
    minWidth: theme.control.minWidth,
    backgroundColor: Colors.white,
    // minHeight, not height: the label scales with the user's text setting and
    // a fixed height clips it at the larger steps.
    minHeight: theme.control.height.md,
    paddingVertical: 4,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: theme.radius.base,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    borderBottomWidth: 3,
  },
  // The label wraps inside the button's fixed share of the row rather than
  // spilling past its edges at a large text size.
  innerView: {
    flexShrink: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  buttonText: {
    flexShrink: 1,
    textAlign: 'center',
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
    letterSpacing: theme.letterSpacing.wider,
    marginRight: 6,
  },
 loader: {
  position: 'absolute',
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
  justifyContent: 'center',
  alignItems: 'center',
},

  disabledBtn: {
    opacity: 0.6,
  },
});
