import React from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import {Checkbox} from 'react-native-paper';
import LoginStyles from '../login/LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {SubNavigation} from '../../navigation/SubNavigation';
import LoginHeader from '../../components/organisms/LoginHeader';
import {loginAsync} from '../../services/AuthService';
import {saveUserInLocalStorageAsync} from '../../services/LocalStorage';
import CustomText from '../../components/atoms/CustomText';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {BOTTOM_TAB_NAVIGATION, FORGET_PASSWORD} from '../../utils/constants';

const CompanyImg = '../../assets/Images/company.png';

const Login = ({navigation}) => {
  const [username, setUsername] = React.useState('');
  const [companyId, setCompanyId] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [pwdEye, setPwdEye] = React.useState(true);
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);
  const [isChecked, setIsChecked] = React.useState(false);

  const clearTextInputs = () => {
    setCompanyId('');
    setUsername('');
    setPassword('');
    setisvalid(false);
    seterrTxt('');
  };

  const handleButton = async () => {
    if (
      companyId.length === 0 ||
      username.length === 0 ||
      password.length === 0
    ) {
      setisvalid(true);
    } else {
      try {
        setIsLoading(true);
        const res = await loginAsync(username, password, companyId);
        if (res.success === true) {
          await saveUserInLocalStorageAsync(password, 'pswd');
          await saveUserInLocalStorageAsync(companyId, 'companyId');
          setisvalid(false);
          const jsonValue = res.data.techcode;
          await saveUserInLocalStorageAsync(isChecked, 'isChecked');
          await saveUserInLocalStorageAsync(jsonValue, 'EmpID');
          SubNavigation({
            to: BOTTOM_TAB_NAVIGATION,
            params: username,
            navigation: navigation,
          });
          clearTextInputs();
        } else {
          setisvalid(true);
          seterrTxt(res.reason);
        }
      } catch (error) {
      } finally {
        setIsLoading(false);
      }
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
        <LoginHeader />
        <View style={LoginStyles.bodyContainer}>
          <CustomText
            txtStyle={LoginStyles.welcomeText}
            text={Strings.WELCOME}
          />
          <CustomText
            txtStyle={LoginStyles.signintocontinue}
            text={Strings.SIGININTOCONTINUE}
          />
          <View />

          {isvalid === true &&
          (companyId.length === 0 ||
            username.length === 0 ||
            password.length === 0) ? (
            <View style={LoginStyles.errorTextView}>
              <CustomText
                txtStyle={LoginStyles.errorText}
                text={Strings.PLEASEENTERVALIDCREDENTIALS}
              />
            </View>
          ) : (
            <View style={LoginStyles.errorTextView}>
              <CustomText txtStyle={LoginStyles.errorText} text={errTxt} />
            </View>
          )}
          <View>
            <View style={LoginStyles.inputContainer}>
              <View>
                <CustomTextInput
                  style={LoginStyles.customTIstyle}
                  placeholder={Strings.COMPANYID}
                  value={companyId}
                  inputStyle={LoginStyles.inputStyle}
                  onChangeText={text => {
                    setCompanyId(text);
                    setisvalid(false);
                  }}
                  imageurl={require(CompanyImg)}
                />
                <CustomTextInput
                  style={LoginStyles.customTIstyle}
                  placeholder={Strings.USERNAMEEMAIL}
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
                  placeholder={Strings.PASSWORD}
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
            {!isLoading ? (
              <View style={LoginStyles.signinbutton}>
                <CustomButton
                  btnStyle={LoginStyles.customButton}
                  text={Strings.SIGNIN}
                  textStyle={LoginStyles.buttonText}
                  onClick={handleButton}
                />
              </View>
            ) : (
              <View style={LoginStyles.largeView}>
                <ActivityIndicator size="large" color={Colors.blue7} />
              </View>
            )}

            <View style={[LoginStyles.rememberView, LoginStyles.checkBoxView]}>
              <CustomText
                txtStyle={LoginStyles.remembertxt}
                text={Strings.REMEMBERME}
              />
              <Checkbox
                status={isChecked ? 'checked' : 'unchecked'}
                onPress={() => setIsChecked(!isChecked)}
                style={{width: 100, height: 100}}
              />
            </View>

            <View style={LoginStyles.pinforgot}>
              <CustomText txtStyle={LoginStyles.pin} text={Strings.PINLOGIN} />
              <TouchableOpacity
                onPress={() => {
                  SubNavigation({
                    to: FORGET_PASSWORD,
                    params: '',
                    navigation: navigation,
                  });
                }}>
                <CustomText
                  txtStyle={LoginStyles.fogotpasTxt}
                  text={Strings.FORGOTPASSWORD}
                />
              </TouchableOpacity>
            </View>

            <View style={LoginStyles.copyrightView}>
              <CustomText
                txtStyle={LoginStyles.copyright}
                text={Strings.COPYRIGHT}
              />
            </View>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

export default Login;
