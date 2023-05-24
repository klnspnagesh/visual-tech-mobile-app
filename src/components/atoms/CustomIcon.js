import {Image} from 'react-native';
import React from 'react';

const CustomIcon = ({imageUrl, imageStyle}) => {
  return <Image source={imageUrl} style={imageStyle} />;
};

export default CustomIcon;
