import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';

const CustomRadioButton = ({label, onValueChange, selected}) => {
  const toggleRadio = () => {
    onValueChange(!selected);
  };

  return (
    <TouchableOpacity style={styles.radio} onPress={toggleRadio}>
      <View style={[styles.radioOuter, selected && styles.selectedOuter]}>
        <View style={[styles.radioInner, selected && styles.selectedInner]} />
      </View>
      <Text>{label}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  radio: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioOuter: {
    width: 25,
    height: 25,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'black',
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedOuter: {
    borderColor: 'black',
  },
  radioInner: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'transparent',
  },
  selectedInner: {
    backgroundColor: 'gray',
  },
});

export default CustomRadioButton;
