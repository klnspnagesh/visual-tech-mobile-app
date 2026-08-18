import React from 'react';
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
import { scale } from '../../utils/Responsive';


const RenderIcon = ({
  imageurl,
  iconSizeValue,
}) => {
  if (!imageurl) return null;


  if (React.isValidElement(imageurl)) {
    return (
      <View style={styles.containerStyle}>
        {React.cloneElement(imageurl, {color: Colors.black2})}
      </View>
    );
  }

  return (
    <View style={styles.containerStyle}>
      <Image
        source={imageurl}
        style={{
          height: iconSizeValue,
          width: iconSizeValue,
          tintColor: Colors.black2,
        }}
        resizeMode={AttachmentDimensions.RESIZEMODE}
      />
    </View>
  );
};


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
  testID,
  accessibilityLabel,
  accessible
}) => {
  const {iconSize} = useFontSize();
  const finalIconSize = increaseIconSize(IconSizes.LARGE, iconSize);
  const pwdIconTestID = testID ? `${testID}_pwd_toggle` : undefined;

  return (
    <View style={style}>
      <View style={styles.iconandTextView}>

        <RenderIcon
          imageurl={imageurl}
          iconSizeValue={finalIconSize}
        />

        <View style={styles.inputanderror(pwdIcon)}>
          {isError === true && <Text style={errorStyle}>{errorText}</Text>}
          <TextInput
            testID={testID}
            accessibilityLabel={accessibilityLabel}
            accessible={accessible}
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
          testID={pwdIconTestID}
          accessible={true}
          accessibilityLabel={pwdIconTestID}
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

export default React.memo(CustomTextInput);

const styles = StyleSheet.create({
  inputanderror: pwdIcon => ({
    width: pwdIcon
      ? CustomTextInput_Values.width80
      : CustomTextInput_Values.width90,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginLeft: 10,
  }),

  iconStyle: placeholder => ({
    // marginTop: CustomTextInput_Values.iconStyle_marginTop,
    marginLeft: placeholder === Strings.CONFIRMOLDPASSWORD ? 20 : 0,
    color: Colors.black2,
    alignSelf: 'center',
  }),
  iconandTextView: {
    flexDirection: 'row',
    alignItems: 'center', // keeps icon vertically centered
  },

  textInput: {
    minHeight: scale(30),
    includeFontPadding: false,
  },
  containerStyle : {
    height: 30,
    // marginRight: isCompanyIcon ? 4 : 6,
  }
});