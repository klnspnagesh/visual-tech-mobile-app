import React, {useEffect, useRef} from 'react';
import {
  View,
  StatusBar,
  Alert,
  ActivityIndicator,
  Platform,
  Pressable,
  Linking,
  Image,
  Text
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
import {SubNavigation} from '../../navigation/SubNavigation';
import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import {changePasswordApi, resetPasswordApi} from '../../services/AuthService';
import CustomButton from '../../components/atoms/CustomButton';
import {appLoginMode, BOTTOM_TAB_NAVIGATION, Varaitions, WINDOWHEIGHT, WINDOWWIDTH} from '../../utils/constants';
import {Buffer} from 'buffer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Environment from '../../config/Environment';
import {KeyboardAwareScrollView} from 'react-native-keyboard-aware-scroll-view';
import Loginstyles from './LoginStyles';
import { clearAllTableData, clearAsyncStorageExceptMode } from '../../sqlDatabase/LocalDbComponents/ClearAllData';
import ReactNativeBlobUtil from 'react-native-blob-util';
import PasswordSyncModal from './PasswordSyncModal';
import RNFS from 'react-native-fs';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import { useLoginDetailsStore } from '../../store/globalStore';
import PasswordIcon from '../../assets/Images/Password.svg'; 
import { scale } from '../../utils/Responsive';
import { alignProps, FontsFamily } from '../../utils/Values';
import { VERSION } from '@env';

const ResetPassword = ({ navigation, route, routeCallBack }) => {
  const state = UseAppContext();
  const {handleClearPassword, handleHideResetPin,handlePinVerification, handleUsePasswordLoginHide,
    handleIsFromPinManager,handleEnabledTraining} = state;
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
  const [techEmailId, setTechEmailId] = React.useState('');
  const [changePWDpage, setCHnagePWDpage] = React.useState(false);
  const [isTrainingModalVisible, setIsTrainingModalVisible] = React.useState(false);
  const [showMessage, setShowMessage] = React.useState('');
  const [messageModalVisible, setMessageModalVisible] = React.useState(false);
  const [isSyncing, setIsSyncing] = React.useState(false);
  const [currentMode, setCurrentMode] = React.useState('');



    useEffect(() => {
    AsyncStorage.getItem('APP_MODE').then(mode => {
      setCurrentMode(mode || 'production');
    });
  }, []);
  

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
    const TechEmail = useLoginDetailsStore.getState()?.[Strings.TECHEMAIL];
    setTechEmailId(TechEmail);
    if (!TechEmail?.trim()) {
      setShowMessage('Please setup user email in order to continue');
      setMessageModalVisible(true);
      return;
    }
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
      return Strings.PASSWORDS_REQUIRED;
    }

    if (!confirmPass || !confirmPass.trim()) {
      return Strings.CONFIRM_NEW_PASSWORD;
    }

    if (newPass !== confirmPass) {
      return Strings.PASSWORDS_MISMATCH; 
    }


  const passwordStrengthRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])(?!.*\s).{8,}$/;
  if (!passwordStrengthRegex.test(newPass)) {
    return Strings.PASSWORD_WEAK;
  }

  if (isWeakPassword(newPass)) {
    return Strings.PASSWORD_TOO_COMMON;
  }
    return null;
  };

  const handleOpenModal = () => {
    setIsTrainingModalVisible(true);
  };

  const handlePasswordValidation = async () => {
    setLoading(true);
    const passwordValidationError = validatePasswords(
      newUserPassRef.current.newPassword,
      newUserPassRef.current.confirmPassword,
    );
    if (passwordValidationError) {
      setEmailError(passwordValidationError);
      setLoading(false);
      return;
    }
    handleOpenModal();
    setLoading(false);
  };

  const handleChangePassword = async (type) => {
    setIsSyncing(true);
    try {
      const response = await changePasswordApi(
        techEmailId,
        newUserPassRef.current.newPassword,
        type === appLoginMode.live
         ? '' 
         : type === appLoginMode.training
         ? appLoginMode.training
         : appLoginMode.both
      );

      if (response?.authResponse?.success) {
        // Clear password fields and close reset pin modal on success
        setShowMessage('Password reset complete. Please sign in using your new password.');
        setMessageModalVisible(true);
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Network error, please try again.');
      setIsSyncing(false);
    } finally {
      setIsSyncing(false);
      setIsTrainingModalVisible(false);
    }
  };

  const closeShowMessageModalAndNavigate = async () => {
    setMessageModalVisible(false);
    setShowMessage('');
    handleClearPassword();
    handleHideResetPin();
    await handleEnabledTraining(false);
    handleLogout();
  };

  const justCloseMessageModal = () => {
    setMessageModalVisible(false);
    setShowMessage('');
  };

  const handleLogout = async () => {
    await clearAsyncStorageExceptMode();
    await clearAllTableData();
    await handlePinVerification(false);
    await ReactNativeBlobUtil.fs.unlink(RNFS.CachesDirectoryPath).then(data => { });
    Platform.OS === 'ios'
      ? await ReactNativeBlobUtil.fs
        .unlink(RNFS.DocumentDirectoryPath + '/ninepack')
        .then(data => { })
      : await ReactNativeBlobUtil.fs
        .unlink(RNFS.ExternalDirectoryPath + '/ninepack')
        .then(data => { });
        handleUsePasswordLoginHide();
        await routeCallBack(false, undefined);
        await handleIsFromPinManager(false);
  };

  const renderCancel = () => {
    return (
      <Pressable
        onPress={() => {
          try {
            SubNavigation({
              to: BOTTOM_TAB_NAVIGATION,
              params: '',
              navigation: navigation,
            });
          } catch (error) {}
        }}>
          <View style={{flex:1,padding:scale(30),justifyContent:'center',alignItems:'center'}}>
        <CustomText
          txtStyle={LoginStyles.cancelButton(orientation, fontSize)}
          text={Strings.CANCEL}
        />
        </View>
      </Pressable>
    );
  };

  const renderSubmitContent = () => {
    return (
      <>
        <View style={{width: '95%', alignSelf: 'center'}}>
          <>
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
                imageurl={<PasswordIcon width={24} height={24} color={Colors.gray3} />}
                secureText={pwdEye}
                pwdIcon={pwdEye === false ? Strings.EYE : Strings.EYE_OFF}
                pwdSize={24}
                pwdIconColor={Colors.gray3}
                handlePwdSecure={handlePwdEyeIcon}
              />
            </View>
          </>
        </View>

        <View>
          {loading && (
            <View>
              {renderCancel()}
            </View>
          )}

<View style={{justifyContent:'center',alignItems:'center'}}>
          <View
            style={{
              width: '95%',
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
        </View>
        <ShowMessageModal
          handleMessageModal={justCloseMessageModal}
          messageModalVisible={messageModalVisible}
          showMessage={showMessage}
          multipleActions={false}
          primaryResponseButton={Strings.BTNPOSITIVE}
        />
      </>
    );
  };

  const renderSendContent = () => {
    return (
      <>
        <View
          style={{justifyContent:'center',
            alignItems:'center',
            width: orientation === Varaitions.LANDSCAPE ? '98%' : '98%',
          }}>
          <View
            style={{
              // paddingHorizontal: 20,
            }}>
            <View style={Loginstyles.resetPasswordInput}>
              <CustomTextInput
                style={LoginStyles.customTIPswdstyle(orientation, fontSize)}
                placeholder={Strings.ENTERNEWPASSWORD}
                inputStyle={LoginStyles.inputStyle(fontSize)}
                value={newPassword}
                onChangeText={handlePasswordChange}
                imageurl={<PasswordIcon width={24} height={24} color={Colors.gray3} />}
                secureText={pwdEye}
                pwdIcon={pwdEye === false ? Strings.EYE : Strings.EYE_OFF}
                pwdSize={24}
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
                imageurl={<PasswordIcon width={24} height={24} color={Colors.gray3} />}
                secureText={pwdEyeConfirm}
                pwdIcon={
                  pwdEyeConfirm === false ? Strings.EYE : Strings.EYE_OFF
                }
                pwdSize={24}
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
                    onClick={handlePasswordValidation}
                  />
                </View>
              )}
            </View>
          </View>
          <PasswordSyncModal
            visible={isTrainingModalVisible}
            onClose={() => setIsTrainingModalVisible(false)}
            onConfirm={handleChangePassword}
            isSyncing={isSyncing}
          />
          <ShowMessageModal
          handleMessageModal={closeShowMessageModalAndNavigate}
          messageModalVisible={messageModalVisible}
          showMessage={showMessage}
          multipleActions={false}
          primaryResponseButton={Strings.BTNPOSITIVE}
        />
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
      <KeyboardAwareScrollView style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: orientation === 'LANDSCAPE' ? 40 : 0 }}
        keyboardShouldPersistTaps={'handled'}
        enableOnAndroid
        enableResetScrollToCoords={false}
        extraScrollHeight={orientation === 'LANDSCAPE' ? 80 : 20}
        extraHeight={orientation === 'LANDSCAPE' ? 80 : 20}>
        <LoginHeader />

        <View>
          <View>
          <View style={LoginStyles.bodyfogetContainer}>
            <CustomText
              txtStyle={LoginStyles.forgotText(fontSize)}
              text={Strings.CHANGEPSWD}
            />
          </View>
       
         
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
          </View>
          </View>
                      <View style={{paddingVertical:scale(10)}}>
              <Text style={{ textAlign: 'center' }}>Powered By</Text>
              <View style={LoginStyles.imageStyles}>
                <Pressable
                  onPress={() => Linking.openURL('https://www.9packsoftware.com')}
                >
                  <Image
                    source={require('../../assets/Images/nlogo.png')}
                    size={10}
                    style={{ height: 80, width: 100 }}
                    resizeMode="contain"
                  />
                </Pressable>
              </View>
            </View>

              <View style={{ padding: 10, alignItems: alignProps.ITEMSCENTER, }}>
                      <Text
                        style={{
                          textAlign: alignProps.ITEMSCENTER,
                          fontFamily: FontsFamily.SOFIAPROREGULAR,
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
                                  fontFamily: FontsFamily.SOFIAPROREGULAR,
                                  color: Colors.grey12,
                                }}>
                                {Strings.COPYRIGHT}
                              </Text>
                            </View>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
};

export default ResetPassword;
