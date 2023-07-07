import {Image, Text, TouchableOpacity} from 'react-native';
import React from 'react';

const CustomButton = ({
  btnStyle,
  textStyle,
  onClick,
  imageUrl,
  imageStyle,
  ...props
}) => {
  return (
    <TouchableOpacity style={btnStyle} onPress={onClick}>
      {props.text && <Text style={textStyle}>{props.text}</Text>}
      {imageUrl && <Image source={imageUrl} style={imageStyle} />}
    </TouchableOpacity>
  );
};

export default CustomButton;
