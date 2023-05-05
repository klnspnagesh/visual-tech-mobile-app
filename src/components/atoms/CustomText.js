import {Text, View} from 'react-native';
import React from 'react';

const CustomText = ({txtStyle, ...props}) => {
  return (
    <View>
      <Text style={txtStyle}>{props.text}</Text>
    </View>
  );
};

export default CustomText;
