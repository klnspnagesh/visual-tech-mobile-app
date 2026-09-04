import React from 'react';
import { View, Text, StyleSheet, Pressable,ActivityIndicator } from 'react-native';
import Colors from '../utils/Colors';
import {
  FlexProps,
  JustifyContentProps,
  alignProps,
  FontsFamily,
  LettersSpacing,
} from '../utils/Values';

const DynamicButton = ({
  testID,
  title,
  Icon,
  onPress,
  btnSizeValue = 20,
  style = {},
  textStyle,
  iconStyle,
  loading = false,
  disabled = false,

}) => {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      style={[
        styles.buttonContainer,
        isDisabled && styles.disabledBtn,
        style,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      testID={testID}
      accessible={true}
      accessibilityLabel={testID}
    >
      <View style={styles.innerView}>
        <Text
          style={[
            styles.buttonText,
            textStyle,
            loading && { opacity: 0 },
          ]}
        >
          {title}
        </Text>
        {Icon && !loading && (
          <Icon width={btnSizeValue} height={btnSizeValue} style={iconStyle} />
        )}
      </View>
      {loading && (
        <ActivityIndicator
          size="small"
          color={Colors.blue7}
          style={styles.loader}
        />
      )}
    </Pressable>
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
    marginRight: 8,
  },
 loader: {
  position: 'absolute',
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
  justifyContent: 'center',
  alignItems: 'center',
},

  disabledBtn: {
    opacity: 0.6,
  },
});
