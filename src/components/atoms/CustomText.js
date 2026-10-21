import {Text, View, StyleSheet} from 'react-native';
import React from 'react';
import {theme} from '../../theme';

const CustomText = ({
  txtStyle,
  text,
  fontSize,
  numberOfLines,
  adjustsFontSizeToFit,
  minimumFontScale,
}) => {
  return (
    <View style={styles.wrapper}>
      <Text
        numberOfLines={numberOfLines}
        adjustsFontSizeToFit={adjustsFontSizeToFit}
        minimumFontScale={minimumFontScale}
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

export default React.memo(CustomText);

const styles = StyleSheet.create({
  // Lets the text give way inside a row (wrap, or ellipsize with
  // numberOfLines) instead of pushing its neighbours - a close icon, a
  // badge - off-screen once the text size is large. A plain View would not
  // shrink.
  wrapper: {
    flexShrink: 1,
  },
  maintxtStyle: {
    fontFamily: theme.fontFamily.regular,
  },
});
