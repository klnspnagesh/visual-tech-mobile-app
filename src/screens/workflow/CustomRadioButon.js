import React, {useState} from 'react';
import {View, TouchableOpacity, Text, StyleSheet} from 'react-native';

const CustomRadioButton = ({label, onValueChange, selected}) => {
  const toggleRadio = () => {
    onValueChange(!selected);
  };

  return (
    <TouchableOpacity style={styles.radio} onPress={toggleRadio}>
      <View style={[styles.radioInner, selected && styles.selectedInner]} />
      <Text>{label}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  radio: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioInner: {
    width: 25, // Adjust the width as per your preference
    height: 25, // Adjust the height as per your preference
    borderRadius: 15, // Half of the width or height
    borderWidth: 2,
    borderColor: 'gray',
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedInner: {
    backgroundColor: 'gray',
    borderColor: 'white',
  },
});

export default CustomRadioButton;
