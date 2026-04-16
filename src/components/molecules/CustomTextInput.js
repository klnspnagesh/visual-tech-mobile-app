import React, {useRef} from 'react';
import {View, Text, TextInput, StyleSheet} from 'react-native';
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
import { ReusalbeComponentTestIds } from '../../utils/AutomationTestId';
import { scale } from '../../utils/Responsive';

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
  inputRef,
}) => {
  const {iconSize} = useFontSize();

  const iconSizeValue = isUserIcon
    ? increaseIconSize(IconSizes.LARGE, iconSize)
    : isCompanyIcon
    ? increaseIconSize(IconSizes.LARGE, iconSize)
    : increaseIconSize(IconSizes.LARGE, iconSize);

const renderIcon = () => {
    if (!imageurl) return null;

    if (React.isValidElement(imageurl)) {
      return (
        <View
          style={{
            width: iconSizeValue,
            height: iconSizeValue,
            marginTop: isCompanyIcon ? 5 : 3,
            marginRight: isCompanyIcon ? 4 : 0,
            justifyContent: 'center',
            alignItems: 'center',
          }}>
          {React.cloneElement(imageurl, { color: Colors.black2 })}
        </View>
      );
    }

    const Image = require('react-native').Image;
    return (
      <Image
        source={imageurl}
        style={[
          isUserIcon
            ? styles.imagestyleUserIcon(iconSize)
            : isCompanyIcon
            ? styles.imagestyleCompanyIcon(iconSize)
            : styles.imagestyle(iconSize),
          { tintColor: Colors.black2 },
        ]}
        resizeMode={AttachmentDimensions.RESIZEMODE}
      />
    );
  };
  return (
    <View style={style}>
      <View style={styles.iconandTextView}>
        {renderIcon()}
        <View style={styles.inputanderror(pwdIcon)}>
          {isError === true && <Text style={errorStyle}>{errorText}</Text>}
          <TextInput
            testID={ReusalbeComponentTestIds.customInput}
            ref={inputRef}
            placeholder={placeholder}
            placeholderTextColor={
              placeholderTextColor ? placeholderTextColor : Colors.black2
            }
            // style={inputStyle}
            style={[inputStyle, styles.textInput]}
            onChangeText={onChangeText}
            value={value}
            secureTextEntry={secureText}
            editable={editable}
            multiline={multiline}
            
  //  style={[inputStyle, { padding:scale(4),marginBottom:scale(4) }]}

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
    height: increaseIconSize(IconSizes.LARGE, iconSize),
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    // marginTop: CustomTextInput_Values.imagestyle_marginTop,
  }),
  iconStyle: placeholder => ({
    // marginTop: CustomTextInput_Values.iconStyle_marginTop,
    marginLeft: placeholder === Strings.CONFIRMOLDPASSWORD && 20,
    color: Colors.black2,
  }),
  imagestyleUserIcon: iconSize => ({
    height: increaseIconSize(IconSizes.LARGE, iconSize),
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    marginTop: 7,
  }),
  imagestyleCompanyIcon: iconSize => ({
    height: increaseIconSize(IconSizes.LARGE, iconSize),
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    // marginTop: 5,
    marginRight: 4,
  }),
  iconandTextView: {
    flexDirection: 'row',
  },
  // textInput: {
  //   height: 40,
  //   paddingVertical: 0,
  //   textAlignVertical: 'center',
  //   includeFontPadding: false,   
  // },
  textInput: {
  // minHeight: scale(30),
  // paddingVertical: scale(6),
  lineHeight: scale(20),
  // textAlignVertical: 'center',
  includeFontPadding: false,
}
});