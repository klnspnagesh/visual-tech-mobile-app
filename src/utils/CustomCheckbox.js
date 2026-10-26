import React from 'react';
import {View, Text, StyleSheet, Pressable} from 'react-native';
import {theme} from '../theme';

const CustomCheckbox = ({value, onValueChange, label, disabled, testID}) => {
  return (
    <Pressable
      testID={testID}
      accessible={true}
      accessibilityLabel={testID}
      style={styles.checkboxContainer}
      onPress={() => !disabled && onValueChange(!value)}
      disabled={disabled}>
      <View
        style={[
          styles.checkbox(value),
          value && styles.checkedCheckbox,
          disabled && styles.disabledCheckbox,
        ]}>
        {value && (
          // A glyph sized to the fixed box, not text to read.
          <Text allowFontScaling={false} style={styles.checkmark}>{'\u2713'}</Text>
        )}
      </View>
      {label && (
        <Text style={[styles.label, disabled && styles.disabledLabel]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: value => ({
    width: 18,
    height: 18,
    borderWidth: value ? 0 : 1,
    borderRadius: 3,
    justifyContent: 'center',
    alignItems: 'center',
  }),
  checkedCheckbox: {
    backgroundColor: '#046d32',
  },
  disabledCheckbox: {
    backgroundColor: '#e0e0e0',
    borderColor: '#a0a0a0',
  },

  checkmark: {
    color: '#ffffff',
    fontSize: theme.fontSize.base,
    fontWeight: '700',
    lineHeight: 18, // Ensures the checkmark is centered vertically
  },
  label: {
    flexShrink: 1,
    marginLeft: 8,
  },
  disabledLabel: {
    color: '#a0a0a0',
  },
});

export default CustomCheckbox;
