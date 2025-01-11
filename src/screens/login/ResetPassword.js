import React, {useRef, useState} from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  ScrollView,
  Text,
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
import {resetPasswordApi} from '../../services/AuthService';
import CustomButton from '../../components/atoms/CustomButton';
import {
  AZURE_SHAREURL,
  BOTTOM_TAB_NAVIGATION,
  Varaitions,
} from '../../utils/constants';
import {Buffer} from 'buffer';
import ChangePasswordModal from '../../components/organisms/ChangePasswordModal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import PasswordResetModal from './PasswordResetModal';

const ResetPassword = ({navigation}) => {
  const state = UseAppContext();

  const {handleClearPassword, handleHideResetPin} = state;
  const {fontSize, iconSize} = useFontSize();
  const [realName, setRealName] = React.useState('');

  const userVerifyRef = useRef({newName: '', newEmail: ''});
  const newUserPassRef = useRef({newPassword: '', confirmPassword: ''});
  const [email, setEmail] = React.useState('');
  let orientation = HandleModeChange();
  const [emailError, setEmailError] = React.useState('');
  const [isValid, setisValid] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [pwdEye, setPwdEye] = React.useState(true);
  const [pwdEyeConfirm, setPwdEyeConfirm] = React.useState(true);
  const [passwordModalVisible, setPasswordModalVisible] = React.useState(false);
  const [techEmailId, setTechEmailId] = React.useState('');
  const validateInputs = (newName, newEmail, newPassword, confirmPassword) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!newName?.trim()) {
      return Strings.PASSWORDS_REQUIRED;
    }
    if (!newEmail?.trim()) {
      return Strings.EMAIL_REQUIRED;
    }
    if (!emailRegex.test(newEmail.trim())) {
      return Strings.EMAIL_INVALID;
    }
    if (newEmail.trim().toLowerCase() !== email.trim().toLowerCase()) {
      return Strings.EMAIL_MISMATCH;
    }
    // if (!newPassword?.trim() || !confirmPassword?.trim()) {
    //   return Strings.PASSWORDS_REQUIRED;
    // }
    // if (newPassword !== confirmPassword) {
    //   return Strings.PASSWORDS_MISMATCH;
    // }

    return null;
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
    // if (!newPassword?.trim() && !confirmPassword?.trim()) {
    //   setisValid(true);
    //   return;
    // }

    const validationError = validateInputs(newName, TechEmail);

    if (validationError) {
      setEmailError(validationError);
      return;
    }

    setLoading(true);

    const encryptedEmail = Buffer.from(TechEmail).toString('base64');
    const encryptedUserId = Buffer.from(newName).toString('base64');

    const resetLink = `${AZURE_SHAREURL}#/resetPassword/${encryptedUserId}/${encryptedEmail}`;
    const emailContent = `<p>Please click the following link to change your password:</p><a href="${resetLink}" target="_blank">${resetLink}</a>`;

    try {
      // Call API
      const responce = await resetPasswordApi(
        encryptedEmail,
        encryptedUserId,
        emailContent,
      );

      handleClearPassword();
      // Alert.alert(Strings.PASSWORDRESET, Strings.PSWDTXT(TechEmail), [
      //   {
      //     text: 'Return to Login Screen',
      //     onPress: () => {
      //       AsyncStorage.clear();
      //       LogoutNavigation({
      //         to: Strings.AUTHPAGE,
      //         navigation: navigation,
      //       });
      //     },
      //   },
      // ]);
      setPasswordModalVisible(true);
      handleHideResetPin();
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

  const renderSubmitContent = () => {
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
            <View style={LoginStyles.loginInputBox}>
              <CustomTextInput
                style={LoginStyles.customTIResetstyle(fontSize)}
                placeholder={Strings.CONFIRMOLDPASSWORD}
                inputStyle={LoginStyles.inputStyle(fontSize)}
                onChangeText={text => {
                  userVerifyRef.current.newName = text;
                  setisValid(false);
                }}
                imageurl={require('../../assets/Images/lock1.png')}
                secureText={pwdEye}
                pwdIcon={pwdEye === false ? Strings.EYE : Strings.EYE_OFF}
                pwdSize={20}
                pwdIconColor={Colors.gray3}
                handlePwdSecure={handlePwdEyeIcon}
              />
            </View>
            {/* <View style={LoginStyles.loginInputBox}>
              <CustomTextInput
                style={LoginStyles.customTIResetstyle(fontSize)}
                placeholder={Strings.ENTEREMAIL}
                inputStyle={LoginStyles.inputStyle(fontSize)}
                onChangeText={text => {
                  userVerifyRef.current.newEmail = text;
                  setisValid(false);
                }}
                imageurl={require('../../assets/Images/user.png')}
              />
            </View> */}
          </View>
        </View>

        <View style={{width: '100%'}}>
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
                  text={Strings.SUBMIT}
                  textStyle={LoginStyles.buttonText(fontSize)}
                  onClick={handleSendPress}
                />
              </View>
            )}
          </View>
        </View>
      </>
    );
  };

  // const renderSendContent = () => {
  //   return (
  //     <>
  //       <View style={Loginstyles.resetPasswordInput}>
  //         <CustomTextInput
  //           style={LoginStyles.customTIPswdstyle(orientation, fontSize)}
  //           placeholder={Strings.ENTERNEWPASSWORD}
  //           inputStyle={LoginStyles.inputStyle(fontSize)}
  //           onChangeText={text => {
  //             newUserPassRef.current.newPassword = text;
  //           }}
  //           imageurl={require('../../assets/Images/lock1.png')}
  //           secureText={pwdEye}
  //           pwdIcon={pwdEye === false ? Strings.EYE : Strings.EYE_OFF}
  //           pwdSize={20}
  //           handlePwdSecure={handlePwdEyeIcon}
  //         />
  //       </View>

  //       <View style={Loginstyles.resetPasswordInput}>
  //         <CustomTextInput
  //           style={LoginStyles.customTIPswdstyle(orientation, fontSize)}
  //           placeholder={Strings.CONFIRMNEWPASSWORD}
  //           inputStyle={LoginStyles.inputStyle(fontSize)}
  //           onChangeText={text => {
  //             newUserPassRef.current.confirmPassword = text;
  //           }}
  //           imageurl={require('../../assets/Images/lock1.png')}
  //           secureText={pwdEyeConfirm}
  //           pwdIcon={pwdEyeConfirm === false ? Strings.EYE : Strings.EYE_OFF}
  //           pwdSize={20}
  //           handlePwdSecure={handlePwdEyeIconConfirm}
  //         />
  //       </View>

  //       <View>
  //         {loading ? (
  //           <ActivityIndicator
  //             size="large"
  //             color={Colors.blue7}
  //             style={{marginTop: 4}}
  //           />
  //         ) : (
  //           <View style={LoginStyles.signinbutton}>
  //             <CustomButton
  //               btnStyle={LoginStyles.customButton}
  //               text={Strings.SEND}
  //               textStyle={LoginStyles.buttonText(fontSize)}
  //               onClick={handleSendPress}
  //             />
  //           </View>
  //         )}
  //       </View>
  //     </>
  //   );
  // };

  return (
    <ScrollView>
      <KeyboardAvoidingView
        style={LoginStyles.mainView}
        behavior={Strings.PADDINGS}>
        <StatusBar
          translucent={true}
          backgroundColor={Colors.blue7}
          barStyle={Strings.DARKCONTENT}
        />
        <LoginHeader />

        <View>
          <View style={LoginStyles.bodyfogetContainer}>
            <CustomText
              txtStyle={LoginStyles.forgotText(fontSize)}
              text={'Change Password'}
              // text={Strings.WELCOME}
            />
            {/* <CustomText
              txtStyle={LoginStyles.signintocontinue(fontSize)}
              text={Strings.PLEASEFILLYOUREMAILBELOWFORGOT}
            /> */}
          </View>
          <View />
          {/* <CustomText
            txtStyle={LoginStyles.welcomeText(fontSize)}
            text={Strings.WELCOME}
          />
          <CustomText
            txtStyle={LoginStyles.signintocontinue(fontSize)}
            text={Strings.PLEASEFILLYOUREMAILBELOWFORUPDATE}
          /> */}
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
          {renderSubmitContent()}

          <View>
            <TouchableOpacity
              onPress={() => {
                try {
                  SubNavigation({
                    to: BOTTOM_TAB_NAVIGATION,
                    params: '',
                    navigation: navigation,
                  });
                } catch (error) {
                  console.error('Error in navigation:', error);
                  // Optionally, show a toast or alert to inform the user of the error
                }
              }}>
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
        <PasswordResetModal
          visible={passwordModalVisible}
          closeModal={() => setPasswordModalVisible(false)}
          navigation={navigation}
          TechEmail={techEmailId}
        />
      </KeyboardAvoidingView>
    </ScrollView>
  );
};

export default ResetPassword;
