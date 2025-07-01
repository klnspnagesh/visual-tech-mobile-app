import React from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  Image,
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
import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import {LOGIN, Varaitions} from '../../utils/constants';
import CustomButton from '../../components/atoms/CustomButton';
import PasswordResetModal from './PasswordResetModal';

const ForgetPassword = ({navigation}) => {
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
      username: /^[a-zA-Z0-9._-]{3,16}$/,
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
      handleHideResetPin();
      handleOpenModal();
    } catch (error) {
      setEmailError(error.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={{flexGrow: 1}}
      keyboardShouldPersistTaps="handled"
      scrollEnabled={true}>
      {' '}
      {/* Always allow scroll */}
      <KeyboardAvoidingView
        style={LoginStyles.mainView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={100}>
        <StatusBar
          translucent={true}
          backgroundColor={Colors.blue7}
          barStyle={Strings.DARKCONTENT}
        />
        <LoginHeader />

        <View style={LoginStyles.container}>
          <View
            style={{
              flex: 1,
              paddingHorizontal: 20,
              justifyContent: 'center',
              alignItems: 'center',
            }}>
            <CustomText
              txtStyle={LoginStyles.forgotText(fontSize)}
              text={'Forgot Password'}
            />

            <View style={LoginStyles.errorTextView}>
              {emailError ? (
                <CustomText
                  txtStyle={LoginStyles.errorText(fontSize)}
                  text={emailError}
                />
              ) : isValid && !userEmail ? (
                <CustomText
                  txtStyle={LoginStyles.errorText(fontSize)}
                  text={Strings.REQUIRED_FIELDS}
                />
              ) : null}
            </View>

            <View style={LoginStyles.inputContainer}>
              <View style={LoginStyles.inputContainerShadow}>
                <CustomTextInput
                  style={LoginStyles.customTIstyle(fontSize)}
                  // placeholder={Strings.USERNAMEEMAIL}
                  imageurl={require('../../assets/Images/User_main_fill.png')}
                  isUserIcon={true}
                  value={userEmail}
                  // isUserIcon={true}
                  inputStyle={LoginStyles.inputStyle(fontSize)}
                  onChangeText={text => handleFieldChange(text, 'email')}
                  placeholder={'Username/Email/Phone number'}
                />
              </View>
            </View>

            {/* <View
              style={{
                width: '90%',
                alignSelf: 'center',
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#D3D3D3',
                paddingHorizontal: 10,
              }}>
    
              <Image
                source={require('../../assets/Images/User_main_fill.png')}
                style={{
                  width: 24,
                  height: 24,
                  marginRight: 10, // Space between icon and input
                }}
                resizeMode="contain"
              />


              <CustomTextInput
                placeholder={'Username/Email/Phone number'}
                value={userEmail}
                onChangeText={text => handleFieldChange(text, 'email')}
                style={[
                  LoginStyles.inputStyle(fontSize),
                  {
                    flex: 1,
                  
                    borderWidth: 0,
                    height: 50,
                  },
                ]}
              />
            </View> */}

            <View
              style={{
                marginTop: 20,
                alignItems: 'center',
                justifyContent: 'center',
                width: '90%',
              }}>
              {loading ? (
                <ActivityIndicator size="large" color={Colors.blue7} />
              ) : (
                <CustomButton
                  btnStyle={LoginStyles.customButton}
                  text={Strings.SEND}
                  textStyle={LoginStyles.buttonText(fontSize)}
                  onClick={handleSendPress}
                />
              )}
            </View>

            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={{marginTop: 20}}>
              <CustomText
                txtStyle={LoginStyles.cancelButton(orientation, fontSize)}
                text={Strings.CANCEL}
              />
            </TouchableOpacity>

            <CustomText
              txtStyle={LoginStyles.copyRight(orientation, fontSize)}
              text={Strings.COPYRIGHT}
              style={{textAlign: 'center', marginTop: 10}}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
      <PasswordResetModal
        visible={isModalVisible}
        closeModal={handleCloseModal}
        navigation={navigation}
        TechEmail={resetEmail || userEmail}
      />
    </ScrollView>
  );
};

export default ForgetPassword;
