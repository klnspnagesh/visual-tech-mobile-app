import {Image, Pressable, Text} from 'react-native';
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
    <Pressable style={btnStyle} onPress={onClick}>
      {props.text && <Text style={textStyle}>{props.text}</Text>}
      {IconUrl && <Image source={IconUrl} style={iconStyle} />}
      {!preffix && imageUrl && <Image source={imageUrl} style={imageStyle} />}
    </Pressable>
  );
};

export default CustomButton;
