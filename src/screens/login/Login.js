import React, {useState} from 'react';
import {View, Text, TouchableOpacity} from 'react-native';
import {SubNavigation} from '../../navigation/SubNavigation';
import LoginStyles from '../login/LoginStyles';
import CustomText from '../../components/atoms/CustomText';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';

const Login = ({navigation, route}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [userError, setUserError] = useState(false);
  const [pwdError, setPwdError] = useState(false);
  const [pwdEye, setPwdEye] = useState(false);

  const handlePwdEyeIcon = () => {
    setPwdEye(!pwdEye);
  };

  const handleButton = () => {
    if (!username) {
      password.length > 0 && setPwdError(false);
      setUserError(true);
    } else if (!password) {
      username.length > 0 && setUserError(false);
      setPwdError(true);
    } else {
      password.length > 0 && setPwdError(false);
      username.length > 0 && setUserError(false);
      SubNavigation({
        to: 'BottomtabsNavigation',
        params: '',
        navigate: navigation,
      });
    }
  };
  return (
    <View style={LoginStyles.mainView}>
      <CustomText txtStyle={LoginStyles.customTextStyle} text={'Custom Text'} />
      <CustomTextInput
        style={LoginStyles.customTIstyle}
        placeholder={'UserName'}
        value={username}
        inputStyle={LoginStyles.inputStyle}
        onChangeText={text => setUsername(text)}
        iconName={'person'}
        iconSize={20}
        isError={userError}
        errorText={'Username not valid'}
        errorStyle={LoginStyles.errorStyle}
        iconColor={'#000'}
      />
      <CustomTextInput
        style={LoginStyles.customTIstyle}
        placeholder={'Password'}
        value={password}
        inputStyle={LoginStyles.inputStyle}
        onChangeText={text => setPassword(text)}
        iconName={'lock-closed'}
        iconSize={20}
        iconColor={'#000'}
        isError={pwdError}
        errorText={'Password not valid'}
        errorStyle={LoginStyles.errorStyle}
        secureText={pwdEye}
        pwdIcon={pwdEye === true ? 'eye' : 'eye-off'}
        pwdSize={20}
        pwdIconColor={'#000'}
        handlePwdSecure={handlePwdEyeIcon}
      />
      <CustomButton
        btnStyle={LoginStyles.customButton}
        text={'Custom Button'}
        textStyle={LoginStyles.buttonText}
        onClick={handleButton}
      />
    </View>
  );
};

export default Login;
