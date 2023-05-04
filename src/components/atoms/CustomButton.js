import {Text, TouchableOpacity} from 'react-native';
import React from 'react';

const CustomButton = ({btnStyle, textStyle, onClick, ...props}) => {
  return (
    <TouchableOpacity style={btnStyle} onPress={onClick}>
      <Text style={textStyle}>{props.text}</Text>
    </TouchableOpacity>
  );
};

export default CustomButton;
