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
         {imageUrl && <Image source={imageUrl} style={imageStyle} />}
      <Text style={textStyle}>{props.text}</Text>
    </TouchableOpacity>
  );
};

export default CustomButton;
