import {View, Text, TextInput, StyleSheet, Image} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';

const CustomTextInput = ({
  placeholder,
  style,
  inputStyle,
  errorStyle,
  errorText,
  onChangeText,
  value,
  isError,
  secureText,
  pwdIcon,
  pwdSize,
  pwdIconColor,
  handlePwdSecure,
  imageurl,
}) => {
  return (
    <View style={style}>
      {imageurl && (
        <Image
          source={imageurl}
          style={styles.imagestyle}
          resizeMode="contain"
        />
      )}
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
          style={styles.iconStyle}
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
  imagestyle: {
    height: 25,
    width: 21,
    marginTop: 5,
  },
  iconStyle:{
marginTop:9,
  },
});
