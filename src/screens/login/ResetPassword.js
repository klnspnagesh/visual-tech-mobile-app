import React, {useRef} from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import LoginStyles from './LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomText from '../../components/atoms/CustomText';
import LoginHeader from '../../components/organisms/LoginHeader';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {HandleModeChange} from '../../utils/OrientationChange';
import {useFontSize} from '../../components/FontSizeContext';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {LogoutNavigation, SubNavigation} from '../../navigation/SubNavigation';
import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import {changePasswordApi, resetPasswordApi} from '../../services/AuthService';
import CustomButton from '../../components/atoms/CustomButton';
import {BOTTOM_TAB_NAVIGATION, Varaitions} from '../../utils/constants';
import {Buffer} from 'buffer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Loginstyles from './LoginStyles';
import Environment from '../../config/Environment';
import {KeyboardAwareScrollView} from 'react-native-keyboard-aware-scroll-view';

const ResetPassword = ({navigation}) => {
  const state = UseAppContext();

  const {handleClearPassword, handleHideResetPin} = state;
  const {fontSize} = useFontSize();
  const [realName, setRealName] = React.useState('');

  const userVerifyRef = useRef({newName: '', newEmail: ''});
  const newUserPassRef = useRef({newPassword: '', confirmPassword: ''});
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [email, setEmail] = React.useState('');
  let orientation = HandleModeChange();
  const [emailError, setEmailError] = React.useState('');
  const [isValid, setisValid] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [pwdEye, setPwdEye] = React.useState(true);
  const [pwdEyeConfirm, setPwdEyeConfirm] = React.useState(true);
  const [passwordModalVisible, setPasswordModalVisible] = React.useState(false);
  const [techEmailId, setTechEmailId] = React.useState('');
  const [changePWDpage, setCHnagePWDpage] = React.useState(false);

  const validateInputs = (newName, newEmail, newPassword, confirmPassword) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!newName?.trim()) {
      return Strings.PASSWORDS_REQUIRED;
    }

    return null;
  };

  const handlePasswordChange = text => {
    setNewPassword(text);
    newUserPassRef.current.newPassword = text;
  };

  const handleConfirmPasswordChange = text => {
    setConfirmPassword(text);
    newUserPassRef.current.confirmPassword = text;
  };

  const handleSubmitPress = async () => {
    const {newName, newEmail} = userVerifyRef.current;
    if (!newName?.trim() && !newEmail?.trim()) {
      setisValid(true);
      return;
    }
    const validationError = validateInputs(newName, newEmail);

    if (validationError) {
      setEmailError(validationError);
      return;
    }

    setLoading(true);

    try {
      setisValid(false);
    } catch (error) {
      Alert.alert('Error', error.message || 'Network error, please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendPress = async () => {
    const {newName} = userVerifyRef.current;
    const TechEmail = await getUserFromStorageAsync(Strings.TECHEMAIL);
    setTechEmailId(TechEmail);

    if (!newName?.trim() && !TechEmail?.trim()) {
      setisValid(true);
      return;
    }

    const validationError = validateInputs(newName, TechEmail);

    if (validationError) {
      setEmailError(validationError);
      return;
    }

    setLoading(true);

    const encryptedEmail = Buffer.from(TechEmail).toString('base64');
    const encryptedUserId = Buffer.from(newName).toString('base64');

    const resetLink = `${Environment.shareUrl}#/resetPassword/${encryptedUserId}/${encryptedEmail}`;
    const emailContent = `<p>Please click the following link to change your password:</p><a href="${resetLink}" target="_blank">${resetLink}</a>`;

    try {
      // Call API
      const responce = await resetPasswordApi(
        encryptedEmail,
        encryptedUserId,
        emailContent,
      );
      if (responce.success) {
        setCHnagePWDpage(true);
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Network error, please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getUserFromStorage = React.useCallback(async () => {
    const name = await getUserFromStorageAsync(Strings.USERNAME);
    setRealName(name);

    const mail = await getUserFromStorageAsync(Strings.EMAILSTRING);
    setEmail(mail);
  }, []);

  React.useEffect(() => {
    getUserFromStorage();
  }, [getUserFromStorage]);

  const handlePwdEyeIcon = () => {
    setPwdEye(!pwdEye);
  };

  const handlePwdEyeIconConfirm = () => {
    setPwdEyeConfirm(!pwdEyeConfirm);
  };

  const showAlert = (message) => {
    Alert.alert('Weak Password', message, [{ text: 'OK' }], { cancelable: true });
  };

  // Regex for common weak patterns
const weakPatterns = [
  /^password\d*$/i,       // "password", "password1", "password123"
  /^admin\d*$/i,          // "admin", "admin123"
  /^qwerty\d*$/i,         // "qwerty", "qwerty123"
  /^abc\d*$/i,            // "abc123", "abcd1234"
  /^letmein$/i,
  /^welcome$/i,
  /^login$/i,
  /^iloveyou$/i,
  /^guest$/i,
  /^test$/i,
  /^111111$/,             // "111111"
  /^000000$/,             // "000000"
  /^(\d)\1{5,}$/,         // repeated digits like "222222"
  /^([A-Za-z])\1{5,}$/,   // repeated letters like "aaaaaa"
  /^(\d{2,})\1+$/,        // repeated sequences like "121212"
];

// Detect sequential characters (123456, abcdef, etc.)
const hasSequential = (password) => {
  const seq = "abcdefghijklmnopqrstuvwxyz0123456789";
  const rev = seq.split("").reverse().join("");

  const lower = password.toLowerCase();

  // check forward or reverse sequences of length >= 5
  for (let i = 0; i <= seq.length - 5; i++) {
    const forward = seq.substring(i, i + 5);
    const backward = rev.substring(i, i + 5);
    if (lower.includes(forward) || lower.includes(backward)) {
      return true;
    }
  }
  return false;
};

const isWeakPassword = (password) => {
  // check regex patterns
  if (weakPatterns.some((regex) => regex.test(password))) {
    return true;
  }

  // check sequential characters
  if (hasSequential(password)) {
    return true;
  }

  return false;
};

  const validatePasswords = (newPass, confirmPass) => {
    if (!newPass || !newPass.trim()) {
      return Strings.PASSWORDS_REQUIRED; // Error: Password is required
    }

    if (!confirmPass || !confirmPass.trim()) {
      return Strings.CONFIRM_NEW_PASSWORD; // Error: Confirm password is required
    }

    if (newPass !== confirmPass) {
      return Strings.PASSWORDS_MISMATCH; // Error: Passwords do not match
    }

  // Strength: min 8, one upper, one lower, one number, one special, no spaces
  const passwordStrengthRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])(?!.*\s).{8,}$/;
  if (!passwordStrengthRegex.test(newPass)) {
    showAlert(
      'Password must be at least 8 characters long, include uppercase, lowercase, a number, a special character, and contain no spaces.'
    );
    return Strings.PASSWORD_WEAK;
  }

  // Weak/common checks
  if (isWeakPassword(newPass)) {
    showAlert(
      'Password is too common or easily guessable. Avoid sequences like "123456", "abcdef", or words like "password" and "admin".'
    );
    return Strings.PASSWORD_TOO_COMMON;
  }


    return null; // No errors
  };

  const handleChangePassword = async () => {
    // Validate the new password and confirm password
    const passwordValidationError = validatePasswords(
      newUserPassRef.current.newPassword,
      newUserPassRef.current.confirmPassword,
    );
    if (passwordValidationError) {
      // If there's an error, show the validation error message
      setEmailError(passwordValidationError);
      return;
    }

    // If validation passes, proceed with the password change
    try {
      const response = await changePasswordApi(
        techEmailId,
        newUserPassRef.current.newPassword,
      );

      if (response?.authResponse?.success) {
        // Clear password fields and close reset pin modal on success
        handleClearPassword();
        handleHideResetPin();
        handleLogout();
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Network error, please try again.');
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.clear();
    LogoutNavigation({
      to: Strings.AUTHPAGE,
      params: '',
      navigation: navigation,
    });
  };

  const renderCancel = () => {
    return (
      <TouchableOpacity
        onPress={() => {
          try {
            SubNavigation({
              to: BOTTOM_TAB_NAVIGATION,
              params: '',
              navigation: navigation,
            });
          } catch (error) {}
        }}>
        <CustomText
          txtStyle={LoginStyles.cancelButton(orientation, fontSize)}
          text={Strings.CANCEL}
        />
      </TouchableOpacity>
    );
  };

  const renderSubmitContent = () => {
    return (
      <>
        <View style={{width: '90%', alignSelf: 'center'}}>
          <View>
            <View style={LoginStyles.loginInputBox}>
              <CustomTextInput
                style={LoginStyles.customTIResetstyle(fontSize)}
                placeholder={Strings.CONFIRMOLDPASSWORD}
                inputStyle={LoginStyles.inputStyle(fontSize, true)}
                onChangeText={text => {
                  userVerifyRef.current.newName = text;
                  if (text.length > 0) {
                    setEmailError('');
                  }
                  setisValid(false);
                }}
                imageurl={require('../../assets/Images/lock_main.png')}
                secureText={pwdEye}
                pwdIcon={pwdEye === false ? Strings.EYE : Strings.EYE_OFF}
                pwdSize={20}
                pwdIconColor={Colors.gray3}
                handlePwdSecure={handlePwdEyeIcon}
              />
            </View>
          </View>
        </View>

        <View style={{width: '100%', position: 'relative'}}>
          {loading && (
            <View style={{position: 'absolute', left: 0, top: 0}}>
              {renderCancel()}
            </View>
          )}

          <View
            style={{
              width: '100%',
              justifyContent: 'center',
              alignItems: 'center',
            }}>
            {!loading ? (
              <View style={LoginStyles.forgotsigninbutton(orientation)}>
                <CustomButton
                  btnStyle={LoginStyles.customButton}
                  text={Strings.SUBMIT}
                  textStyle={LoginStyles.buttonText(fontSize)}
                  onClick={handleSendPress}
                />
              </View>
            ) : (
              <ActivityIndicator
                size="large"
                color={Colors.blue7}
                style={{marginTop: 4}}
              />
            )}
          </View>
        </View>
      </>
    );
  };

  const renderSendContent = () => {
    return (
      <>
        <View
          style={{
            width: orientation === Varaitions.LANDSCAPE ? '98%' : '98%',
          }}>
          <View
            style={{
              paddingHorizontal: 20,
            }}>
            <View style={Loginstyles.resetPasswordInput}>
              <CustomTextInput
                style={LoginStyles.customTIPswdstyle(orientation, fontSize)}
                placeholder={Strings.ENTERNEWPASSWORD}
                inputStyle={LoginStyles.inputStyle(fontSize)}
                value={newPassword}
                onChangeText={handlePasswordChange}
                imageurl={require('../../assets/Images/lock_main.png')}
                secureText={pwdEye}
                pwdIcon={pwdEye === false ? Strings.EYE : Strings.EYE_OFF}
                pwdSize={20}
                handlePwdSecure={handlePwdEyeIcon}
              />
            </View>

            <View style={Loginstyles.resetPasswordInput}>
              <CustomTextInput
                style={LoginStyles.customTIPswdstyle(orientation, fontSize)}
                placeholder={Strings.CONFIRMNEWPASSWORD}
                inputStyle={LoginStyles.inputStyle(fontSize)}
                value={confirmPassword}
                onChangeText={handleConfirmPasswordChange}
                imageurl={require('../../assets/Images/lock_main.png')}
                secureText={pwdEyeConfirm}
                pwdIcon={
                  pwdEyeConfirm === false ? Strings.EYE : Strings.EYE_OFF
                }
                pwdSize={20}
                handlePwdSecure={handlePwdEyeIconConfirm}
              />
            </View>

            <View>
              {loading ? (
                <ActivityIndicator
                  size="large"
                  color={Colors.blue7}
                  style={{marginTop: 4}}
                />
              ) : (
                <View style={LoginStyles.signinbutton}>
                  <CustomButton
                    btnStyle={LoginStyles.customButton}
                    text={Strings.RESETPASSWORD}
                    textStyle={LoginStyles.buttonText(fontSize)}
                    onClick={handleChangePassword}
                  />
                </View>
              )}
            </View>
          </View>
        </View>
      </>
    );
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

        <View>
          <View style={LoginStyles.bodyfogetContainer}>
            <CustomText
              txtStyle={LoginStyles.forgotText(fontSize)}
              text={Strings.CHANGEPSWD}
            />
          </View>
          <View />
          <View />
          <View style={LoginStyles.errorTextView}>
            {emailError ? (
              <CustomText
                txtStyle={LoginStyles.errorText(fontSize)}
                text={emailError}
              />
            ) : isValid &&
              userVerifyRef.current.newName.length === 0 &&
              userVerifyRef.current.newEmail.length === 0 ? (
              <CustomText
                txtStyle={LoginStyles.errorText(fontSize)}
                text={Strings.REQUIRED_FIELDS}
              />
            ) : null}
          </View>
          {changePWDpage ? renderSendContent() : renderSubmitContent()}

          <View>
            {!loading && <>{renderCancel()}</>}
            <CustomText
              txtStyle={LoginStyles.resetcopyRight(orientation, fontSize)}
              text={Strings.COPYRIGHT}
            />
          </View>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
};

export default ResetPassword;
