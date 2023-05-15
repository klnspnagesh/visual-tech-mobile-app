import {Text, View,StyleSheet} from 'react-native';
import React from 'react';

const CustomText = ({txtStyle, ...props}) => {
  return (
    <View>
      <Text style={txtStyle ? txtStyle : styles.maintxtStyle}>{props.text}</Text>
    </View>
  );
};

export default CustomText;

const styles = StyleSheet.create({
 maintxtStyle:{
  fontFamily:'Sofia Pro Regular',
 },
});
