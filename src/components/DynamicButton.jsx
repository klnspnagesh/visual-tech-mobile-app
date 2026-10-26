import React from 'react';
import { View, Text, StyleSheet, Pressable,ActivityIndicator } from 'react-native';
import Colors from '../utils/Colors';
import {theme} from '../theme';
import {
  FlexProps,
  JustifyContentProps,
  alignProps,
} from '../utils/Values';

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
  return (
    <Pressable
      style={[
        styles.buttonContainer,
        isDisabled && styles.disabledBtn,
        style,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      hitSlop={hitSlop}
      testID={testID}
      accessible={true}
      accessibilityLabel={testID}
    >
      <View style={styles.innerView}>
        <Text
          style={[
            styles.buttonText,
            titleStyle,
            textStyle,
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
          color={Colors.blue7}
          style={styles.loader}
        />
      )}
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
