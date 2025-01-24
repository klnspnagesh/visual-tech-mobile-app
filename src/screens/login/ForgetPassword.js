import React, {useRef, useState} from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  ScrollView,
  Text,
  ActivityIndicator,
  Alert,
} from 'react-native';
import LoginStyles from './LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomText from '../../components/atoms/CustomText';
import LoginHeader from '../../components/organisms/LoginHeader';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {HandleModeChange} from '../../utils/OrientationChange';
import {useFontSize} from '../../components/FontSizeContext';
import {forgetPasswordAPI} from '../../services/AuthService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {LogoutNavigation, SubNavigation} from '../../navigation/SubNavigation';
import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import {LOGIN, Varaitions, WINDOWWIDTH} from '../../utils/constants';
import CustomButton from '../../components/atoms/CustomButton';

const ForgetPassword = ({navigation}) => {
  const state = UseAppContext();

  const {handleClearPassword, handleCloseLogoutModal, handleHideResetPin} =
    state;
  const {fontSize, iconSize} = useFontSize();
  const [username, setUsername] = React.useState('');
  const [userEmail, setUserEmail] = React.useState('');
  const [isValid, setisValid] = React.useState(false);
  let orientation = HandleModeChange();
  const [emailError, setEmailError] = React.useState('');

  const [loading, setLoading] = React.useState(false);

  const validateField = value => {
    const regexPatterns = {
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      username: /^[a-zA-Z0-9._-]{3,16}$/,
      phone: /^\+?[1-9]\d{1,14}$/, // Example pattern for phone numbers in E.164 format
    };

    if (regexPatterns.email.test(value)) {
      return {isValid: true, type: 'email'};
    } else if (regexPatterns.username.test(value)) {
      return {isValid: true, type: 'username'};
    } else if (regexPatterns.phone.test(value)) {
      return {isValid: true, type: 'phone'};
    } else {
      return {isValid: false, type: ''};
    }
  };

  const handleFieldChange = (value, type) => {
    if (type === 'email') {
      setUserEmail(value);
      setEmailError(!validateField(value) ? Strings.VALID_EMAIL : '');
    } else if (type === 'username') {
      setUsername(value);
      setEmailError(
        !validateField(value, 'username') ? Strings.VALID_USERNAME : '',
      );
    }
    setisValid(false);
  };

  const handleSendPress = async () => {
    setisValid(true);
    const trimmedUsername = username.trim();
    const trimmedEmail = userEmail.trim();

    if (!trimmedUsername && !trimmedEmail) {
      setEmailError('');
      return;
    }

    // if (!trimmedUsername) {
    //   setEmailError(Strings.USERNAME_REQUIRED);
    //   return;
    // }

    if (!trimmedEmail) {
      setEmailError(Strings.EMAIL_REQUIRED);
      return;
    }

    setisValid(false);
    setEmailError('');

    setLoading(true);
    try {
      const response = await forgetPasswordAPI(userEmail);
      handleClearPassword();
      SubNavigation({
        to: LOGIN,
        params: '',
        navigation: navigation,
      });
      handleHideResetPin();

      Alert.alert(response.reason);
    } catch (error) {
      setEmailError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      scrollEnabled={orientation === Varaitions.LANDSCAPE ? true : false}>
      <KeyboardAvoidingView
        style={LoginStyles.mainView}
        behavior={Strings.PADDINGS}>
        <StatusBar
          translucent={true}
          backgroundColor={Colors.blue7}
          barStyle={Strings.DARKCONTENT}
        />
        <LoginHeader />
        <View style={LoginStyles.container}>
          <View style={LoginStyles.bodyfogetContainer}>
            <CustomText
              txtStyle={LoginStyles.forgotText(fontSize)}
              text={'Forgot Password'}
              // text={Strings.WELCOME}
            />
            {/* <CustomText
              txtStyle={LoginStyles.signintocontinue(fontSize)}
              text={Strings.PLEASEFILLYOUREMAILBELOWFORGOT}
            /> */}
            <View />

            <View style={LoginStyles.errorTextView}>
              {emailError ? (
                <CustomText
                  txtStyle={LoginStyles.errorText(fontSize)}
                  text={emailError}
                />
              ) : isValid && username.length === 0 && userEmail.length === 0 ? (
                <CustomText
                  txtStyle={LoginStyles.errorText(fontSize)}
                  text={Strings.REQUIRED_FIELDS}
                />
              ) : null}
            </View>
            <View
              style={{
                width: orientation === Varaitions.LANDSCAPE ? '90%' : '90%',
              }}>
              {/* <View style={LoginStyles.loginInputBox}>
                <CustomTextInput
                  style={LoginStyles.customTIResetstyle(fontSize)}
                  placeholder={Strings.USER_NAME}
                  value={username}
                  inputStyle={LoginStyles.inputStyle(fontSize)}
                  onChangeText={text => handleFieldChange(text, 'username')}
                  imageurl={require('../../assets/Images/user.png')}
                />
              </View> */}

              <View style={LoginStyles.loginInputBox}>
                <CustomTextInput
                  style={LoginStyles.customTIResetstyle(fontSize)}
                  placeholder={'Enter Username or Email or Phone number'}
                  value={userEmail} // Corrected to use `userEmail`
                  inputStyle={LoginStyles.inputStyle(fontSize)}
                  onChangeText={text => handleFieldChange(text, 'email')}
                  imageurl={require('../../assets/Images/user.png')}
                />
              </View>
            </View>

            <View
              style={{
                // backgroundColor: 'red',
                width: '100%',
                // paddingHorizontal: '10%',
                // justifyContent: 'center',
                // alignItems: 'center',
              }}>
              <View
                style={{
                  // backgroundColor: 'blue',
                  width: '100%',
                  // paddingHorizontal: '10%',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}>
                {loading ? (
                  <ActivityIndicator
                    size="large"
                    color={Colors.blue7}
                    style={{marginTop: 4}}
                  />
                ) : (
                  <View style={LoginStyles.forgotsigninbutton(orientation)}>
                    <CustomButton
                      btnStyle={LoginStyles.customButton}
                      text={Strings.SEND}
                      textStyle={LoginStyles.buttonText(fontSize)}
                      onClick={handleSendPress}
                    />
                  </View>
                )}
              </View>
              <View>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                  <CustomText
                    txtStyle={LoginStyles.cancelButton(orientation, fontSize)}
                    text={Strings.CANCEL}
                  />
                </TouchableOpacity>
                <CustomText
                  txtStyle={LoginStyles.copyRight(orientation, fontSize)}
                  text={Strings.COPYRIGHT}
                />
              </View>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </ScrollView>
  );
};

export default ForgetPassword;
