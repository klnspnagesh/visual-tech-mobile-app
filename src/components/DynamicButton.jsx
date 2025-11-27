import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import Colors from '../utils/Colors';
import {
  FlexProps,
  JustifyContentProps,
  alignProps,
  FontsFamily,
  LettersSpacing,
} from '../utils/Values';

const DynamicButton = ({
  title,
  Icon,
  onPress,
  btnSizeValue = 20,
  style = {}, // 👈 Single style object
}) => {
  return (
    <TouchableOpacity
      style={[styles.buttonContainer, style.container]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.innerView}>
        <Text style={[styles.buttonText, style.text]}>{title}</Text>
        {Icon && (
          <Icon
            width={btnSizeValue}
            height={btnSizeValue}
            style={[{ marginLeft: 8 }, style.icon]}
          />
        )}
      </View>
    </TouchableOpacity>
  );
};

export default DynamicButton;

const styles = StyleSheet.create({
  buttonContainer: {
    width: '45%',
    backgroundColor: Colors.white,
    height: 37,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    borderBottomWidth: 3,
  },
  innerView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  buttonText: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
  },
});
