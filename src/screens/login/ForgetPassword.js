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
import {UsersDataAsync} from '../../services/AuthService';

const ForgetPassword = ({navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [username, setUsername] = React.useState('');
  const [userEmail, setUserEmail] = React.useState('');
  const [changePswdModalVisible, setchangePswdModalVisible] =
    React.useState(false);
  let orientation = HandleModeChange();

  const [emailError, setEmailError] = React.useState('');
  const [usernameError, setusernameError] = React.useState('');
  const [databaseemailError, setdatabaseEmailError] = React.useState(false);
  const [databaseUserNameError, setdatabaseUserNameError] =
    React.useState(false);
  const [loading, setLoading] = React.useState(false); // New state for loader
  const [ErrmodalVisible, setErrmodalVisible] = useState(false);
  const [EmailInstructionModal, setEmailInstructionModal] = useState(false);

  // Email validation function
  const validateEmail = email => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleEmailChange = text => {
    setUserEmail(text);
    if (!validateEmail(text)) {
      setdatabaseEmailError(false);
      setEmailError('Please enter a valid email address');
    } else {
      setEmailError('');
    }
  };

  const handleUserNameChange = text => {
    setUsername(text);
    if (!validateEmail(text)) {
      setdatabaseUserNameError(false);
      setusernameError('Please enter a valid username');
    } else {
      setusernameError('');
    }
  };

  const handleSendPress = async () => {
    const Usersresponse = await UsersDataAsync();
    // console.log(username, 'ksjdhfkj');
    console.log(Usersresponse.data, 'lineakjhdskjg', username);

    const userMatch = Usersresponse.data.find(
      user => user.email_id.toLowerCase() === username.toLowerCase(),
    );

    if (userMatch) {
      console.log('Username found:', userMatch);
    } else {
      console.log('Username not found.');
    }

    // if (!userEmail || !validateEmail(userEmail)) {
    //   setEmailError('Please enter a valid email address');
    //   return;
    // }
    // setLoading(true);
    // try {
    //   const response = await fetch(
    //     'https://vtapi-dev.azurewebsites.net/auth/forgetPassword',
    //     {
    //       method: 'PUT',
    //       headers: {
    //         'Content-Type': 'application/json',
    //       },
    //       body: JSON.stringify({user_email: username.toLocaleLowerCase()}),
    //     },
    //   );

    //   if (!response.ok) {
    //     setdatabaseEmailError(true);
    //   } else {
    //     const data = await response.json();

    //     setEmailInstructionModal(true);
    //     setUsername(username);
    //   }
    // } catch (error) {
    //   // Alert.alert('Error', 'Network error, please try again.');
    // } finally {
    //   setLoading(false); // Stop loading indicator after request finishes
    // }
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
            text={Strings.PLEASEFILLYOUREMAILBELOW}
          />
          <View />
          <View style={LoginStyles.loginInputBox}>
            <CustomTextInput
              style={LoginStyles.customTIResetstyle(fontSize)}
              placeholder={Strings.USERNAMEEMAIL}
              value={username} // Corrected to use `username`
              inputStyle={LoginStyles.inputStyle(fontSize)}
              onChangeText={handleUserNameChange}
              imageurl={require('../../assets/Images/user.png')}
            />
          </View>
          {usernameError ? (
            <Text style={{color: 'red', fontSize: 12, marginTop: 5}}>
              {usernameError}
            </Text>
          ) : null}

          {databaseUserNameError ? (
            <Text style={{color: 'red', fontSize: 12, marginTop: 5}}>
              UserName not found in database. Please enter a valid UserName.
            </Text>
          ) : null}

          <View style={LoginStyles.loginInputBox}>
            <CustomTextInput
              style={LoginStyles.customTIResetstyle(fontSize)}
              placeholder={Strings.FORGOTEMAIL}
              value={userEmail} // Corrected to use `userEmail`
              inputStyle={LoginStyles.inputStyle(fontSize)}
              onChangeText={handleEmailChange}
              imageurl={require('../../assets/Images/user.png')}
            />
          </View>
          {/* <View style={LoginStyles.loginInputBox}>
            <CustomTextInput
              style={LoginStyles.customTIResetstyle(fontSize)}
              placeholder={Strings.USERNAMEEMAIL}
              value={userEmail}
              inputStyle={LoginStyles.inputStyle(fontSize)}
              onChangeText={handleUserNameChange}
              imageurl={require('../../assets/Images/user.png')}
            />
          </View>
          {usernameError ? (
            <Text style={{color: 'red', fontSize: 12, marginTop: 5}}>
              {usernameError}
            </Text>
          ) : null}

          {databaseUserNameError ? (
            <Text style={{color: 'red', fontSize: 12, marginTop: 5}}>
              UserName not found in database. Please enter a valid UserName.
            </Text>
          ) : null} */}

          {/* // Replace this part in your JSX for TextInputs */}

          <View>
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

export default ForgetPassword;
