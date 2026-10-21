import React, {useState} from 'react';
import {View, Text, TextInput, StyleSheet, Image} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import {
  AttachmentDimensions,
  JustifyContentProps,
  scaleIconBox,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import { reusable_component_test_ids } from '../../utils/AutomationTestId';
import { scale } from '../../utils/Responsive';
import InputPlaceholder, {
  showsPlaceholderOverlay,
} from '../atoms/InputPlaceholder';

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
  const finalIconSize = scaleIconBox(theme.iconSize.px25);
  // See atoms/InputPlaceholder: Android otherwise clipped a long placeholder
  // ("Enter old password" showed as "Enter old" at a large text size).
  const placeholderColor = placeholderTextColor || Colors.black2;
  // Some screens leave the input uncontrolled (no `value`; Change Password
  // keeps the old password in a ref), so whether it is empty is tracked here
  // from what is typed.
  const isControlled = value !== undefined && value !== null;
  const [typedEmpty, setTypedEmpty] = useState(true);
  const isEmpty = isControlled ? value === '' : typedEmpty;
  const handleChangeText = text => {
    if (!isControlled) {
      setTypedEmpty(!text);
    }
    onChangeText?.(text);
  };
  const showPlaceholderOverlay = showsPlaceholderOverlay({
    placeholder,
    isEmpty,
    multiline,
  });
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
          <View>
          <TextInput
            testID={testID}
            accessibilityLabel={accessibilityLabel}
            accessible={accessible}
            ref={inputRef}
            placeholder={showPlaceholderOverlay ? undefined : placeholder}
            placeholderTextColor={placeholderColor}
            // style={inputStyle}
            style={[inputStyle, styles.textInput]}
            onChangeText={handleChangeText}
            value={value}
            secureTextEntry={secureText}
            editable={editable}
            multiline={multiline}
            
  //  style={[inputStyle, { padding:scale(4),marginBottom:scale(4) }]}

          />
          {showPlaceholderOverlay && (
            <InputPlaceholder
              text={placeholder}
              style={[inputStyle, styles.textInput]}
              color={placeholderColor}
            />
          )}
          </View>
        </View>
      </View>
      {pwdIcon && (
        <Icon
          testID={pwdIconTestID}
          accessible={true}
          accessibilityLabel={pwdIconTestID}
          name={pwdIcon}
          size={pwdSize}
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
  // Fills the space beside the leading icon, rather than a fixed 80% / 90%
  // that - once the icons grew with the icon size - left the eye icon
  // hanging off the field's right edge.
  inputanderror: pwdIcon => ({
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginLeft: 10,
  }),

  iconStyle: placeholder => ({
    // marginTop: CustomTextInput_Values.iconStyle_marginTop,
    color: Colors.black2,
    alignSelf: 'center',
    flexShrink: 0,
    marginLeft: 6,
  }),
  // Takes the row's width except the eye icon's. Spelled out: the `flex: 1`
  // shorthand did not let it give way, and the eye ran off the right edge.
  iconandTextView: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center', // keeps icon vertically centered
  },

  textInput: {
    minHeight: scale(30),
    includeFontPadding: false,
  },

  // A floor, not a fixed height: a fixed 30 let the icon - grown with the
  // icon size - hang below the field's centre and past its bottom edge.
  containerStyle : {
    minHeight: 30,
    justifyContent: 'center',
    // marginRight: isCompanyIcon ? 4 : 6,
  }
});