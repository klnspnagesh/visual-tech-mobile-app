import {Image, TouchableOpacity} from 'react-native';
import React from 'react';

const CustomIcon = ({imageUrl, imageStyle, handleIcon}) => {
  return (
    <TouchableOpacity onPress={handleIcon}>
      <Image source={imageUrl} style={imageStyle} />
    </TouchableOpacity>
  );
};

export default CustomIcon;
