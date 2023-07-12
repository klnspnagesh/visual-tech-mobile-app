import {Image, Text, TouchableOpacity} from 'react-native';
import React from 'react';

const CustomButton = ({
  btnStyle,
  textStyle,
  onClick,
  imageUrl,
  imageStyle,
  preffix,
  ...props
}) => {
  return (
    <TouchableOpacity style={btnStyle} onPress={onClick}>
      {preffix && imageUrl && <Image source={imageUrl} style={imageStyle} />}
      {props.text && <Text style={textStyle}>{props.text}</Text>}
      {!preffix && imageUrl && <Image source={imageUrl} style={imageStyle} />}
    </TouchableOpacity>
  );
};

export default CustomButton;
