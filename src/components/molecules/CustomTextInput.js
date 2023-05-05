import {View, Text, TextInput, StyleSheet} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';

const CustomTextInput = ({
  placeholder,
  style,
  inputStyle,
  errorStyle,
  errorText,
  iconName,
  iconSize,
  onChangeText,
  value,
  iconColor,
  isError,
  secureText,
  pwdIcon,
  pwdSize,
  pwdIconColor,
  handlePwdSecure,
}) => {
  return (
    <View style={style}>
      {iconName && <Icon name={iconName} size={iconSize} color={iconColor} style={{marginTop:3}} />}
      <View style={styles.inputanderror(pwdIcon)}>
        {isError === true && <Text style={errorStyle}>{errorText}</Text>}
        <TextInput
          placeholder={placeholder}
          placeholderTextColor={'#aaa'}
          style={inputStyle}
          onChangeText={onChangeText}
          value={value}
          secureTextEntry={secureText}
        />
      </View>
      {pwdIcon && (
        <Icon
          name={pwdIcon}
          size={pwdSize}
          style={{marginTop:9}}
          color={pwdIconColor}
          onPress={handlePwdSecure}
        />
      )}
    </View>
  );
};

export default CustomTextInput;

const styles = StyleSheet.create({
  inputanderror: pwdIcon => ({
    width: pwdIcon ? '80%' : '90%',
    justifyContent: 'space-around',
  }),
});
