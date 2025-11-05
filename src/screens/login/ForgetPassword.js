import React from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  ScrollView,
  ActivityIndicator,
  Alert,
  LayoutAnimation,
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
import {SubNavigation} from '../../navigation/SubNavigation';
import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import {LOGIN, Varaitions} from '../../utils/constants';
import CustomButton from '../../components/atoms/CustomButton';
import PasswordResetModal from './PasswordResetModal';
import {KeyboardAwareScrollView} from 'react-native-keyboard-aware-scroll-view';
import PasswordSyncModal from './PasswordSyncModal';

const ForgetPassword = ({ navigation, route, routeCallBack }) => {
  const state = UseAppContext();

  const {handleClearPassword, handleCloseLogoutModal, handleHideResetPin} =
    state;
  const {fontSize} = useFontSize();
  const [username, setUsername] = React.useState('');
  const [userEmail, setUserEmail] = React.useState('');
  const [resetEmail, setResetEmail] = React.useState('');
  const [isValid, setisValid] = React.useState(false);
  const orientation = HandleModeChange();
  const [emailError, setEmailError] = React.useState('');
  const [isModalVisible, setIsModalVisible] = React.useState(false);

  const [loading, setLoading] = React.useState(false);

  const validateField = value => {
    const regexPatterns = {
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      // username: /^[a-zA-Z0-9._-]{3,16}$/,
      username: /^[A-Za-z][A-Za-z0-9._-]{2,15}$/,
      phone: /^\+?[1-9]\d{1,14}$/,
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

  const handleOpenModal = () => {
    setIsModalVisible(true);
  };

  const handleCloseModal = () => {
    setIsModalVisible(false);
  };

  const handleSendPress = async () => {
    setisValid(true);
    const trimmedUsername = username.trim();
    const trimmedEmail = userEmail.trim();
    if (!trimmedUsername && !trimmedEmail) {
      setEmailError('');
      return;
    }

    if (!trimmedEmail) {
      setEmailError(Strings.EMAIL_REQUIRED);
      return;
    }

    setisValid(false);
    setEmailError('');

    setLoading(true);
    try {
      const response = await forgetPasswordAPI(userEmail);
      setResetEmail(response?.data);
      handleClearPassword();
      // SubNavigation({
      //   to: LOGIN,
      //   params: '',
      //   navigation: navigation,
      // });
      handleHideResetPin();
      handleOpenModal();

      // Alert.alert(response.reason);
    } catch (error) {
      handleOpenModal();
      // setEmailError(error.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={LoginStyles.mainView(orientation)}>
      <StatusBar
        translucent={true}
        backgroundColor={Colors.blue7}
        barStyle={Strings.DARKCONTENT}
      />
      <KeyboardAwareScrollView
        contentContainerStyle={{flexGrow: 1}}
        scrollEnabled={orientation === Varaitions.LANDSCAPE}
        keyboardShouldPersistTaps="always">
        <LoginHeader />
        <View style={LoginStyles.container}>
          <View style={LoginStyles.bodyfogetContainer}>
            <CustomText
              txtStyle={LoginStyles.forgotText(fontSize)}
              text={'Forgot Password'}
            />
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
                width: '90%',
              }}>
              <View style={LoginStyles.loginInputBox}>
                <CustomTextInput
                  style={LoginStyles.customTIResetstyle(fontSize)}
                  placeholder={'Username/Email/Phone number'}
                  value={userEmail}
                  inputStyle={LoginStyles.inputStyle(fontSize)}
                  onChangeText={text => handleFieldChange(text, 'email')}
                  imageurl={require('../../assets/Images/User_main_fill.png')}
                  isUserIcon={true}
                />
              </View>
            </View>

            <View
              style={{
                width: '100%',
              }}>
              <View
                style={{
                  width: '100%',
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
      </KeyboardAwareScrollView>

      <PasswordResetModal
        visible={isModalVisible}
        closeModal={handleCloseModal}
        navigation={navigation}
        TechEmail={resetEmail || userEmail}
        routeCallBack={routeCallBack}
      />


      {/* <PasswordSyncModal
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        // onConfirm={handleConfirm}
      /> */}

    </View>
  );
};

export default ForgetPassword;
