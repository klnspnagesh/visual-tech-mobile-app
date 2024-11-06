import React, {useState} from 'react';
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
import {Varaitions} from '../../utils/constants';
import LoginStyles from './LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomText from '../../components/atoms/CustomText';
import CustomButton from '../../components/atoms/CustomButton';
import LoginHeader from '../../components/organisms/LoginHeader';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import ChangePasswordModal from '../../components/organisms/ChangePasswordModal';
import {HandleModeChange} from '../../utils/OrientationChange';
import {useFontSize} from '../../components/FontSizeContext';
import Emailinstructions from '../../components/organisms/EmailInstructions';

const ResetPassword = ({navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [username, setUsername] = React.useState('');
  const [changePswdModalVisible, setchangePswdModalVisible] =
    React.useState(false);
  let orientation = HandleModeChange();

  const [emailError, setEmailError] = React.useState('');
  const [databaseemailError, setdatabaseEmailError] = React.useState(false);
  const [loading, setLoading] = React.useState(false); // New state for loader
  const [ErrmodalVisible, setErrmodalVisible] = useState(false);
  const [EmailInstructionModal, setEmailInstructionModal] = useState(false);

  // Email validation function
  const validateEmail = email => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleEmailChange = text => {
    setUsername(text);
    if (!validateEmail(text)) {
      setdatabaseEmailError(false);
      setEmailError('Please enter a valid email address');
    } else {
      setEmailError('');
    }
  };

  const handleSendPress = async () => {
    if (!username || !validateEmail(username)) {
      setEmailError('Please enter a valid email address');
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(
        'https://vtapi-dev.azurewebsites.net/auth/forgetPassword',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({user_email: username.toLocaleLowerCase()}),
        },
      );

      if (!response.ok) {
        setdatabaseEmailError(true);
      } else {
        const data = await response.json();

        setEmailInstructionModal(true);
        setUsername(username);
      }
    } catch (error) {
      // Alert.alert('Error', 'Network error, please try again.');
    } finally {
      setLoading(false); // Stop loading indicator after request finishes
    }
  };

  return (
    <ScrollView
      scrollEnabled={orientation === Varaitions.LANDSCAPE ? true : false}>
      <KeyboardAvoidingView style={LoginStyles.mainView}>
        <StatusBar
          translucent={true}
          backgroundColor={Colors.blue7}
          barStyle={Strings.DARKCONTENT}
        />

        <LoginHeader />

        <View style={LoginStyles.bodyContainer}>
          <CustomText
            txtStyle={LoginStyles.welcomeText(fontSize)}
            text={Strings.WELCOME}
          />
          <CustomText
            txtStyle={LoginStyles.signintocontinue(fontSize)}
            text={Strings.PLEASEFILLYOUREMAILBELOWFORUPDATE}
          />
          <View />
          <View>
            <View style={LoginStyles.loginInputBox}>
              <CustomTextInput
                style={LoginStyles.customTIResetstyle(fontSize)}
                placeholder={Strings.USERNAMEEMAIL}
                value={username}
                inputStyle={LoginStyles.inputStyle(fontSize)}
                onChangeText={handleEmailChange}
                imageurl={require('../../assets/Images/user.png')}
              />
            </View>
            <View style={LoginStyles.loginInputBox}>
              <CustomTextInput
                style={LoginStyles.customTIResetstyle(fontSize)}
                placeholder={Strings.USERNAMEEMAIL}
                value={username}
                inputStyle={LoginStyles.inputStyle(fontSize)}
                onChangeText={handleEmailChange}
                imageurl={require('../../assets/Images/user.png')}
              />
            </View>
            <View style={LoginStyles.loginInputBox}>
              <CustomTextInput
                style={LoginStyles.customTIResetstyle(fontSize)}
                placeholder={Strings.USERNAMEEMAIL}
                value={username}
                inputStyle={LoginStyles.inputStyle(fontSize)}
                onChangeText={handleEmailChange}
                imageurl={require('../../assets/Images/user.png')}
              />
            </View>

            <View style={LoginStyles.loginInputBox}>
              <CustomTextInput
                style={LoginStyles.customTIResetstyle(fontSize)}
                placeholder={Strings.USERNAMEEMAIL}
                value={username}
                inputStyle={LoginStyles.inputStyle(fontSize)}
                onChangeText={handleEmailChange}
                imageurl={require('../../assets/Images/user.png')}
              />
            </View>

            {/* Show error message if email is invalid */}
            {/* {emailError ? (
              <Text style={{color: 'red', fontSize: 12, marginTop: 5}}>
                {emailError}
              </Text>
            ) : null} */}

            {/* {databaseemailError ? (
              <Text style={{color: 'red', fontSize: 12, marginTop: 5}}>
                Email not found in database. Please enter a registered email.
              </Text>
            ) : null} */}

            {/* Show loader or button based on loading state */}
            {/* {loading ? (
              <ActivityIndicator size="large" color={Colors.blue7} />
            ) : ( */}
            {/* <CustomButton
              btnStyle={LoginStyles.resetPasswordButton}
              text={'Send'}
              textStyle={LoginStyles.text(orientation, fontSize)}
              onPress={handleSendPress} // Handle button press
            /> */}
            {/* )} */}
            <View>
              {/* <TouchableOpacity
                onPress={handleSendPress}
                style={LoginStyles.resetPasswordButton}>
                <Text style={LoginStyles.forgottext(orientation, fontSize)}>
                  send
                </Text>
              </TouchableOpacity> */}
              {loading ? (
                <ActivityIndicator
                  size="large"
                  color={Colors.blue7}
                  style={{marginTop: 4}}
                />
              ) : (
                <TouchableOpacity
                  onPress={handleSendPress}
                  style={LoginStyles.resetPasswordButton}>
                  <Text style={LoginStyles.forgottext(orientation, fontSize)}>
                    Send
                  </Text>
                </TouchableOpacity>
              )}
            </View>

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
        <ChangePasswordModal
          handlePswdModal={() => setchangePswdModalVisible(false)}
          handleModal={changePswdModalVisible}
          navigation={navigation}
          when={Strings.FORGETPASSWORD}
        />

        <Emailinstructions
          handleInstructionModal={() => setEmailInstructionModal(false)}
          handleModal={EmailInstructionModal}
          navigation={navigation}
          when={Strings.FORGETPASSWORD}
          userName={username}
        />
      </KeyboardAvoidingView>
    </ScrollView>
  );
};

export default ResetPassword;
