import React from 'react';
import {TouchableOpacity, View, Text, StyleSheet} from 'react-native';

const CustomCheckbox = ({value, onValueChange, label, disabled}) => {
  return (
    <TouchableOpacity
      style={styles.checkboxContainer}
      onPress={() => !disabled && onValueChange(!value)}
      disabled={disabled}>
      <View
        style={[
          styles.checkbox(value),
          value && styles.checkedCheckbox,
          disabled && styles.disabledCheckbox,
        ]}>
        {/* {value && <Text style={styles.checkmark}>✔</Text>} */}
        {value && <Text style={styles.checkmark}>{'\u2713'}</Text>}
      </View>
      {label && (
        <Text style={[styles.label, disabled && styles.disabledLabel]}>
          {label}
        </Text>
      )}
    </TouchableOpacity>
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
  // checkmark: {
  //   color: '#ffffff',
  //   fontSize: 14,
  //   lineHeight: 17, // Ensures the checkmark is centered vertically
  // },

  checkmark: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 18, // Ensures the checkmark is centered vertically
  },
  label: {
    marginLeft: 8,
  },
  disabledLabel: {
    color: '#a0a0a0',
  },
});

export default CustomCheckbox;
