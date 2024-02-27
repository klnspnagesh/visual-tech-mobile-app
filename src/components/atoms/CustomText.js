import {Text, View, StyleSheet} from 'react-native';
import React from 'react';
import {FontsFamily} from '../../utils/Values';

const CustomText = ({txtStyle, text, fontSize, numberOfLines}) => {
  console.log(fontSize, 'stylesforCustom');
  return (
    <View>
      <Text
        numberOfLines={numberOfLines}
        style={
          txtStyle
            ? [txtStyle, fontSize !== undefined && {fontSize: fontSize}]
            : styles.maintxtStyle
        }>
        {text}
      </Text>
    </View>
  );
};

export default CustomText;

const styles = StyleSheet.create({
  maintxtStyle: {
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
});
