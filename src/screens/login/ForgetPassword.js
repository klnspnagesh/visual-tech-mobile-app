import React from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
} from 'react-native';

import LoginStyles from './LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomText from '../../components/atoms/CustomText';
import CustomButton from '../../components/atoms/CustomButton';
import LoginHeader from '../../components/organisms/LoginHeader';

const ForgetPassword = ({navigation}) => {
  const [username, setUsername] = React.useState('');

  return (
    <KeyboardAvoidingView style={LoginStyles.mainView}>
      <StatusBar
        translucent={true}
        backgroundColor="#1a60a3"
        barStyle="dark-content"
      />

      <LoginHeader />

      <View style={LoginStyles.bodyContainer}>
        <CustomText txtStyle={LoginStyles.welcomeText} text={'Welcome,'} />
        <CustomText
          txtStyle={LoginStyles.signintocontinue}
          text="Please fill in your email below."
        />
        <View />
        <View>
          <View style={LoginStyles.loginInputBox}>
            <CustomTextInput
              style={LoginStyles.customTIPswdstyle}
              placeholder={'Username/Email'}
              value={username}
              inputStyle={LoginStyles.inputStyle}
              onChangeText={text => {
                setUsername(text);
              }}
              imageurl={require('../../assets/Images/user.png')}
            />
          </View>

          <CustomButton
            btnStyle={LoginStyles.resetPasswordButton}
            text={'RESET PASSWORD'}
            textStyle={LoginStyles.text}
            onClick={() => {}}
          />
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <CustomText txtStyle={LoginStyles.cancelButton} text={'Cancel'} />
          </TouchableOpacity>
          <CustomText
            txtStyle={LoginStyles.copyRight}
            text={'© 2023 9PackSoftware - All Rights Reserved.'}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

export default ForgetPassword;
