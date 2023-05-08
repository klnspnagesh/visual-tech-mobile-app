import React from 'react';
import {
  Text,
  Image,
  View,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
} from 'react-native';

import LoginStyles from './LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomText from '../../components/atoms/CustomText';
import CustomButton from '../../components/atoms/CustomButton';

const ForgetPassword = ({navigation}) => {
  const [username, setUsername] = React.useState('');
  const [userError, setUserError] = React.useState(false);

  return (
    <KeyboardAvoidingView style={LoginStyles.mainView}>
      <StatusBar
        translucent={true}
        backgroundColor="#1a60a3"
        barStyle="dark-content"
      />
 
      <View style={LoginStyles.highlight2}>
        <Image
          style={LoginStyles.logo}
          source={require('../../../resource/logo5.png')}
        /> 
        
      </View>
      <View style={LoginStyles.container}>
      {/* <Header></Header> */}
        <View style={LoginStyles.bodyContainer}>
          <CustomText txtStyle={LoginStyles.welcome} text={'Welcome,'} />
          <CustomText
            txtStyle={LoginStyles.welcomeBelow}
            text={'Please fill your email below.'}
          />

          <View />
          <View>
            <View style={LoginStyles.loginInputBox}>
              <CustomTextInput
                style={LoginStyles.customTIstyle}
                placeholder={'Username/Email'}
                value={username}
                inputStyle={LoginStyles.placeHolderStyle}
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
            </View>

            <CustomButton
              btnStyle={LoginStyles.resetPasswordButton}
              text={'RESET PASSWORD'}
              textStyle={LoginStyles.text}
              onClick={() => {}}
            />
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <CustomText
                txtStyle={LoginStyles.cancelButton}
                text={'Cancel'}
              /> 
            </TouchableOpacity>
            <View style={LoginStyles.footer} />
            <View style={{alignItems: 'center'}}>
              <CustomText
                txtStyle={LoginStyles.copyright2}
                text={'© 2023 9PackSoftware - All Rights Reserved.'}
              />
            </View>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

export default ForgetPassword;


 