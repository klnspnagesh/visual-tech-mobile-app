import React from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  Alert,
} from 'react-native';
import LoginStyles from '../login/LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {SubNavigation} from '../../navigation/SubNavigation';
import Header from '../../components/organisms/Header';
import {loginAsync} from '../../services/AuthService';
import {saveUserInLocalStorageAsync} from '../../services/LocalStorage';
import CustomText from '../../components/atoms/CustomText';
import Colors from '../../utils/Colors';

const Login = ({navigation}) => {
  const [username, setUsername] = React.useState('');
  const [companyId, setCompanyId] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [pwdEye, setPwdEye] = React.useState(true);
  const [isvalid, setisvalid] = React.useState(false);

  const handleButton = async () => {
    if (
      companyId.length === 0 ||
      username.length === 0 ||
      password.length === 0
    ) {
      setisvalid(true);
    } else {
      setisvalid(false);
      try {
        const res = await loginAsync(username, password, companyId);
        if (res.success === true) {
          const jsonValue = res.data.techcode;
          await saveUserInLocalStorageAsync(jsonValue, 'EmpID');
          SubNavigation({
            to: 'BottomtabsNavigation',
            params: username,
            navigation: navigation,
          });
        } else {
          Alert.alert('Please Enter Valid Credentials');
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
          <CustomText txtStyle={LoginStyles.welcomeText} text="Welcome," />
          <CustomText
            txtStyle={LoginStyles.signintocontinue}
            text="Sign in to continue!"
          />
          <View />

          {isvalid === true &&
          (companyId.length === 0 ||
            username.length === 0 ||
            password.length === 0) ? (
            <View style={LoginStyles.errorTextView}>
              <CustomText
                txtStyle={LoginStyles.errorText}
                text="Please Enter Valid Credentials"
              />
            </View>
          ) : (
            ''
          )}

          <View>
            <View style={LoginStyles.inputContainer}>
              <View>
                <CustomTextInput
                  style={LoginStyles.customTIstyle}
                  placeholder={'Company ID'}
                  value={companyId}
                  inputStyle={LoginStyles.inputStyle}
                  onChangeText={text => {
                    setCompanyId(text);
                    setisvalid(false);
                  }}
                  imageurl={require('../../assets/Images/company.png')}
                />
                <CustomTextInput
                  style={LoginStyles.customTIstyle}
                  placeholder={'Username/Email'}
                  value={username}
                  inputStyle={LoginStyles.inputStyle}
                  onChangeText={text => {
                    setUsername(text);
                    setisvalid(false);
                  }}
                  imageurl={require('../../assets/Images/user.png')}
                />

                <CustomTextInput
                  style={LoginStyles.customTIPswdstyle}
                  placeholder={'Password'}
                  value={password}
                  inputStyle={LoginStyles.inputStyle}
                  onChangeText={text => {
                    setPassword(text);
                    setisvalid(false);
                  }}
                  imageurl={require('../../assets/Images/lock.png')}
                  secureText={pwdEye}
                  pwdIcon={pwdEye === false ? 'eye' : 'eye-off'}
                  pwdSize={20}
                  pwdIconColor={Colors.gray3}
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
              <CustomText
                txtStyle={LoginStyles.remembertxt}
                text="Remember Me"
              />
            </View>

            <View style={LoginStyles.pinforgot}>
              <CustomText txtStyle={LoginStyles.pin} text="Pin Login" />
              <TouchableOpacity
                onPress={() => {
                  SubNavigation({
                    to: 'ForgetPassword',
                    params: '',
                    navigation: navigation,
                  });
                }}>
                <CustomText
                  txtStyle={LoginStyles.fogotpasTxt}
                  text="Forgot Password?"
                />
              </TouchableOpacity>
            </View>

            <View style={LoginStyles.copyrightView}>
              <CustomText
                txtStyle={LoginStyles.copyright}
                text="© 2023 9PackSoftware - All Rights Reserved."
              />
            </View>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

export default Login;
