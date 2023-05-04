import {Text, View} from 'react-native';
import React from 'react';

const CustomText = ({style, ...props}) => {
  return (
    <View>
      <Text style={style}>{props.text}</Text>
    </View>
  );
};

export default CustomText;
