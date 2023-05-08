import React from 'react';
import {
  Text,
  View,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
} from 'react-native';

import LoginStyles from './LoginStyles';
import Colors from '../../utils/Colors';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {SubNavigation} from '../../navigation/SubNavigation';
import Header from '../../components/organisms/Header';
import {loginAsync} from '../../services/AuthService';

const Login = ({navigation}) => {
  const [username, setUsername] = React.useState('');
  const [companyId, setCompanyId] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [companyError, setCompanyError] = React.useState(false);
  const [userError, setUserError] = React.useState(false);
  const [pwdError, setPwdError] = React.useState(false);
  const [pwdEye, setPwdEye] = React.useState(false);

  const handleButton = async () => {
    if (!companyId) {
      setCompanyError(true);
    } else if (!username) {
      setUserError(true);
    } else if (!password) {
      setPwdError(true);
    } else {
      setCompanyError(false);
      setUserError(false);
      setPwdError(false);
      try {
        const res = await loginAsync(username, password, companyId);
        if (res.success === true) {
          SubNavigation({
            to: 'BottomtabsNavigation',
            params: '',
            navigate: navigation,
          });
        } else {
          alert('Please Enter Valid Credentials');
        }
      } catch (error) {}
    }
  };

  const handlePwdEyeIcon = () => {
    setPwdEye(!pwdEye);
  };

  return (
    <KeyboardAvoidingView style={LoginStyles.mainView} behavior="padding">
      <StatusBar
        translucent={true}
        backgroundColor={Colors.blue7}
        barStyle="dark-content"
      />

      <View style={LoginStyles.container}>
        <Header />
        <View style={LoginStyles.bodyContainer}>
          <Text style={LoginStyles.welcomeText}>Welcome,</Text>
          <Text style={LoginStyles.signintocontinue}>Sign in to continue!</Text>
          <View />
          <View>
            <View style={LoginStyles.inputContainer}>
              <View style={LoginStyles.inptContainerInsideView}>
                <CustomTextInput
                  style={LoginStyles.customTIstyle}
                  placeholder={'Company ID'}
                  value={companyId}
                  inputStyle={LoginStyles.inputStyle}
                  onChangeText={text => {
                    setCompanyId(text);
                    text.length > 0
                      ? setCompanyError(false)
                      : setCompanyError(true);
                  }}
                  iconName={'business'}
                  iconSize={22}
                  isError={companyError}
                  errorText={'Company not valid'}
                  errorStyle={LoginStyles.errorStyle}
                  iconColor={'grey'}
                />
                <CustomTextInput
                  style={LoginStyles.customTIstyle}
                  placeholder={'Username/Email'}
                  value={username}
                  inputStyle={LoginStyles.inputStyle}
                  onChangeText={text => {
                    setUsername(text);
                    text.length > 0 ? setUserError(false) : setUserError(true);
                  }}
                  iconName={'person'}
                  iconSize={22}
                  isError={userError}
                  errorText={'Username not valid'}
                  errorStyle={LoginStyles.errorStyle}
                  iconColor={'grey'}
                />

                <CustomTextInput
                  style={LoginStyles.customTIPswdstyle}
                  placeholder={'Password'}
                  value={password}
                  inputStyle={LoginStyles.inputStyle}
                  onChangeText={text => {
                    setPassword(text);
                    text.length > 0 ? setPwdError(false) : setPwdError(true);
                  }}
                  iconName={'lock-closed'}
                  iconSize={22}
                  iconColor={'grey'}
                  isError={pwdError}
                  errorText={'Password not valid'}
                  errorStyle={LoginStyles.errorStyle}
                  secureText={pwdEye}
                  pwdIcon={pwdEye === false ? 'eye' : 'eye-off'}
                  pwdSize={20}
                  pwdIconColor={'grey'}
                  handlePwdSecure={handlePwdEyeIcon}
                />
              </View>
            </View>
            <View style={LoginStyles.signinbutton}>
              <CustomButton
                btnStyle={LoginStyles.customButton}
                text={'SIGN IN'}
                textStyle={LoginStyles.buttonText}
                onClick={handleButton}
              />
            </View>

            <View style={LoginStyles.rememberView}>
              <Text style={LoginStyles.remembertxt}>Remember Me</Text>
            </View>

            <View style={LoginStyles.pinforgot}>
              <Text style={LoginStyles.pin}>Pin Login</Text>
              <TouchableOpacity
                onPress={() => {
                  SubNavigation({
                    to: 'ForgetPassword',
                    params: '',
                    navigate: navigation,
                  });
                }}>
                <Text style={LoginStyles.fogotpasTxt}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>

            <View style={LoginStyles.copyrightView}>
              <Text style={LoginStyles.copyright}>
                © 2022 9PackSoftware - All Rights Reserved.
              </Text>
            </View>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

export default Login;
