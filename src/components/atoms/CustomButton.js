import {Image, Text, TouchableOpacity} from 'react-native';
import React from 'react';

const CustomButton = ({
  btnStyle,
  textStyle,
  onClick,
  imageUrl,
  imageStyle,
  preffix,
  IconUrl,
  iconStyle,
  ...props
}) => {
  return (
    <TouchableOpacity style={btnStyle} onPress={onClick}>
      {props.text && <Text style={textStyle}>{props.text}</Text>}
      {IconUrl && <Image source={IconUrl} style={iconStyle} />}
      {!preffix && imageUrl && <Image source={imageUrl} style={imageStyle} />}
    </TouchableOpacity>
  );
};

export default CustomButton;
