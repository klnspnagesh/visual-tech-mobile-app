import React, {useRef} from 'react';
import {View, Text, TextInput, StyleSheet, Image} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
import {
  AttachmentDimensions,
  IconSizes,
  JustifyContentProps,
  increaseIconSize,
} from '../../utils/Values';
import {CustomTextInput_Values} from '../../utils/constants';
import {useFontSize} from '../FontSizeContext';
import Strings from '../../utils/Strings';
import { reusable_component_test_ids } from '../../utils/AutomationTestId';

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
  inputRef, // Accepting ref as a prop
}) => {
  const {iconSize} = useFontSize();
  return (
    <View style={style}>
      <View style={styles.iconandTextView}>
        {imageurl && (
          <Image
            source={imageurl}
            style={
              isUserIcon
                ? styles.imagestyleUserIcon(iconSize)
                : isCompanyIcon
                ? styles.imagestyleCompanyIcon(iconSize)
                : styles.imagestyle(iconSize)
            }
            resizeMode={AttachmentDimensions.RESIZEMODE}
          />
        )}
        <View style={styles.inputanderror(pwdIcon)}>
          {isError === true && <Text style={errorStyle}>{errorText}</Text>}
          <TextInput
            tesID={reusable_component_test_ids.custom_input}
            ref={inputRef} // Passing the ref to TextInput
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
      </View>
      {pwdIcon && (
        <Icon
          name={pwdIcon}
          size={increaseIconSize(pwdSize, iconSize)}
          style={styles.iconStyle(placeholder)}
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
    marginLeft: 10,
  }),
  imagestyle: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    marginTop: CustomTextInput_Values.imagestyle_marginTop,
  }),
  iconStyle: placeholder => ({
    marginTop: CustomTextInput_Values.iconStyle_marginTop,
    marginLeft: placeholder === Strings.CONFIRMOLDPASSWORD && 20,
    color: Colors.black2,
  }),
  imagestyleUserIcon: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    marginTop: 7,
  }),
  imagestyleCompanyIcon: iconSize => ({
    height: increaseIconSize(IconSizes.LARGE, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    marginTop: 5,
    marginRight: 4,
  }),
  iconandTextView: {
    flexDirection: 'row',
  },
});
