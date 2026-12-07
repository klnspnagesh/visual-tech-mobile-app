import React, { useEffect, useState } from 'react';
import {
  View,
  StatusBar,
  ActivityIndicator,
  Pressable,
  Image,
  Text,     
  Linking,     
} from 'react-native';
import LoginStyles from './LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomText from '../../components/atoms/CustomText';
import NinePackLogo from '../../components/atoms/NinePackLogo';
import LoginHeader from '../../components/organisms/LoginHeader';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {HandleModeChange} from '../../utils/OrientationChange';
import {useFontSize} from '../../components/FontSizeContext';
import CustomButton from '../../components/atoms/CustomButton';
import PasswordResetModal from './PasswordResetModal';
import {KeyboardAwareScrollView} from 'react-native-keyboard-aware-scroll-view';
import UserIcon from '../../assets/Images/user.svg';
import { login_test_ids, forgot_password_test_ids } from '../../utils/AutomationTestId';
import {theme} from '../../theme';
import { alignProps } from '../../utils/Values';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { VERSION } from '@env';
import EnvSwitchModal from '../../config/EnvSwitchModal';
import { scale } from '../../utils/Responsive';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const ForgetPassword = ({ navigation }) => {
  const { bottom: bottomInset } = useSafeAreaInsets();

  const { fontSize } = useFontSize();
  const [username, setUsername] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [isValid, setisValid] = useState(false);
  const orientation = HandleModeChange();
  const [emailError, setEmailError] = useState('');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [currentMode, setCurrentMode] = useState('');
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const validateField = value => {
    const regexPatterns = {
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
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

    useEffect(() => {
    AsyncStorage.getItem('APP_MODE').then(mode => {
      setCurrentMode(mode || 'production');
    });
  }, []);

   const handleSelectMode = async (mode) => {
    setCurrentMode(mode);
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
   
      handleOpenModal();

      // Alert.alert(response.reason);
    } catch (error) {
      // handleOpenModal();
      setEmailError(error.message || 'An error occurred');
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
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: orientation === 'LANDSCAPE' ? 40 : 0 }}
        keyboardShouldPersistTaps={'handled'}
        enableOnAndroid
        enableResetScrollToCoords={false}
        extraScrollHeight={orientation === 'LANDSCAPE' ? 80 : 20}
        extraHeight={orientation === 'LANDSCAPE' ? 80 : 20}>
        <LoginHeader />

        <View style={LoginStyles.forgotStyles}>
          <CustomText
            txtStyle={LoginStyles.forgotText(fontSize)}
            text={'Forgot Password'}
          />
          <View style={{
            marginHorizontal: 16,
          }}>
            <CustomText
              txtStyle={[LoginStyles.ForgotPassText(fontSize), {
                textAlign: 'left',
                textAlignVertical: 'top',
              }]}
              text={Strings.FORGOTTEXT}
            />
          </View>
        </View>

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
            width: '95%',
            alignSelf: 'center',
            justifyContent: 'center',
            alignItems: 'center',
          }}>
          <View style={LoginStyles.loginInputBox}>
            <CustomTextInput
              testID={forgot_password_test_ids.username_email_input}
              accessibilityLabel={forgot_password_test_ids.username_email_input}
              accessible={true}
              style={LoginStyles.customTIResetstyle(fontSize)}
              placeholder={'Username/Email/Phone number'}
              value={userEmail}
              inputStyle={LoginStyles.inputStyle(fontSize)}
              onChangeText={text => handleFieldChange(text, 'email')}
              imageurl={<UserIcon width={theme.iconSize.base} height={theme.iconSize.base} color={Colors.gray3} />}
              isUserIcon={true}
            />
          </View>
        </View>

        <View
          style={{
            justifyContent: 'center',
            alignItems: 'center',
          }} >
          <View
            style={{
              width: '95%',
            }}>
            {loading ? (
              <ActivityIndicator
                size="large"
                color={Colors.blue7}
                style={{ marginTop: 4 }}
              />
            ) : (
              <View style={LoginStyles.forgotsigninbutton(orientation)}>
                <CustomButton
                  testID={forgot_password_test_ids.send_button}
                    accessibilityLabel={forgot_password_test_ids.send_button}
                     accessible={true}
                  btnStyle={LoginStyles.customButton}
                  text={Strings.SEND}
                  textStyle={LoginStyles.buttonText(fontSize)}
                  onClick={handleSendPress}
                />
              </View>
            )}
          </View>
        </View>

        <View style={{ padding:scale(10),justifyContent: 'center', alignItems: 'center' }}>
          <Pressable
            testID={forgot_password_test_ids.cancel_button}
            accessible={true}
            accessibilityLabel={forgot_password_test_ids.cancel_button}
            onPress={navigation.goBack}>
            <CustomText
              txtStyle={LoginStyles.cancelButton(orientation, fontSize)}
              text={Strings.CANCEL}
            />
          </Pressable>
        </View>

        {/* Footer takes only the space left over (not the shared 18% floor,
            which pushed the copyright off-screen and made the page scroll). */}
        <View style={[LoginStyles.poweredByStyles, { minHeight: 0, flexGrow: 1 }]}>
          <Text style={{ textAlign: 'center' }}>Powered By</Text>
          <View style={LoginStyles.imageStyles}>
            <Pressable
              testID={login_test_ids.nine_pack_logo}
              accessible={true}
              accessibilityLabel={login_test_ids.nine_pack_logo}
              onPress={() => Linking.openURL('https://www.9packsoftware.com')}
            >
              <NinePackLogo
                width={theme.iconSize.px45}
                height={theme.iconSize.giant}
              />
            </Pressable>
          </View>
        </View>

        <View style={{ padding: 10, alignItems: alignProps.ITEMSCENTER, }}>
          <Text
            style={{
              textAlign: alignProps.ITEMSCENTER,
              fontFamily: theme.fontFamily.regular,
              color: Colors.grey12,
            }}>
            V{VERSION}{currentMode !== 'production' && ` - ${currentMode}`}
          </Text>
        </View>
        <View>
          <Text
            style={{
              textAlign: alignProps.ITEMSCENTER,
              alignItems: alignProps.ITEMSCENTER,
              fontFamily: theme.fontFamily.regular,
              color: Colors.grey12,
            }}>
            {Strings.COPYRIGHT}
          </Text>
        </View>
     {/* Clears the home indicator so the footer is fully visible. */}
     <View style={{marginBottom: 20 + bottomInset}}></View>
      </KeyboardAwareScrollView>

      <PasswordResetModal
        visible={isModalVisible}
        closeModal={handleCloseModal}
        
      />

  {showModal && (
      <EnvSwitchModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onSelectMode={handleSelectMode}
      />
    )}
      {/* <PasswordSyncModal
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        // onConfirm={handleConfirm}
      /> */}

    </View>
  );
};

export default ForgetPassword;
