import {View, Text, TextInput, StyleSheet, Image} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
import {AttachmentDimensions, JustifyContentProps} from '../../utils/Values';
import {CustomTextInput_Values} from '../../utils/constants';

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
  editable,
  multiline,
  placeholderTextColor,
  isUserIcon,
  isCompanyIcon,
}) => {
  return (
    <View style={style}>
      {imageurl && (
        <Image
          source={imageurl}
          style={isUserIcon ? styles.imagestyleUserIcon : isCompanyIcon ? styles.imagestyleCompanyIcon : styles.imagestyle}
          resizeMode={AttachmentDimensions.RESIZEMODE}
        />
      )}
      <View style={styles.inputanderror(pwdIcon)}>
        {isError === true && <Text style={errorStyle}>{errorText}</Text>}
        <TextInput
          placeholder={placeholder}
          placeholderTextColor={
            placeholderTextColor ? placeholderTextColor : Colors.black2
          }
          style={inputStyle}
          onChangeText={onChangeText}
          value={value}
          secureTextEntry={secureText}
          editable={editable}
          multiline={multiline}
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
    width: pwdIcon
      ? CustomTextInput_Values.width80
      : CustomTextInput_Values.width90,
    justifyContent: JustifyContentProps.SPACEAROUND,
  }),
  imagestyle: {
    height: CustomTextInput_Values.imagestyle_heigth,
    width: CustomTextInput_Values.imagestyle_width,
    marginTop: CustomTextInput_Values.imagestyle_marginTop,
  },
  iconStyle: {
    marginTop: CustomTextInput_Values.iconStyle_marginTop,
    color:Colors.black2,
  },

  imagestyleUserIcon:{
    height:25,
    width: CustomTextInput_Values.imagestyle_width,
    marginTop:7,
    marginRight:4,
  },

  imagestyleCompanyIcon:{
    height:25,
    width: CustomTextInput_Values.imagestyle_width,
    marginTop:5,
    marginRight:4,
  },

});
