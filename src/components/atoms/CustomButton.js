import {Text, TouchableOpacity} from 'react-native';
import React from 'react';

const CustomButton = ({style, textStyle, onClick, ...props}) => {
  return (
    <TouchableOpacity style={style} onPress={onClick}>
      <Text style={textStyle}>{props.text}</Text>
    </TouchableOpacity>
  );
};

export default CustomButton;
