import React from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';
import { Varaitions } from '../../utils/constants';
import LoginStyles from './LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomText from '../../components/atoms/CustomText';
import CustomButton from '../../components/atoms/CustomButton';
import LoginHeader from '../../components/organisms/LoginHeader';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import ChangePasswordModal from '../../components/organisms/ChangePasswordModal';
import { HandleModeChange } from '../../utils/OrientationChange';
const ForgetPassword = ({ navigation }) => {
  const [username, setUsername] = React.useState('');
  const [changePswdModalVisible, setchangePswdModalVisible] =
    React.useState(false);
  let orientation = HandleModeChange();
  return (
    <ScrollView scrollEnabled={orientation === Varaitions.LANDSCAPE ? true : false}>
    <KeyboardAvoidingView style={LoginStyles.mainView(orientation)}>
      <StatusBar
        translucent={true}
        backgroundColor={Colors.blue7}
        barStyle={Strings.DARKCONTENT}
      />
        <View style={LoginStyles.container}>
          <LoginHeader />

          <View style={LoginStyles.bodyContainer}>
            <CustomText txtStyle={LoginStyles.welcomeText} text={Strings.WELCOME} />
            <CustomText
              txtStyle={LoginStyles.signintocontinue}
              text={Strings.PLEASEFILLYOUREMAILBELOW}
            />
            <View />
            <View>
              <View style={LoginStyles.loginInputBox}>
                <CustomTextInput
                  style={LoginStyles.customTIstyle}
                  placeholder={Strings.USERNAMEEMAIL}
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
                text={Strings.RESETPASSWORD}
                textStyle={LoginStyles.text(orientation)}
                onClick={() => setchangePswdModalVisible(true)}
              />
              <TouchableOpacity onPress={() => navigation.goBack()}>
                <CustomText txtStyle={LoginStyles.cancelButton} text={Strings.CANCEL} />
              </TouchableOpacity>
                <CustomText
                  txtStyle={LoginStyles.copyRight(orientation)}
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
        </View>
    </KeyboardAvoidingView>
    </ScrollView>
  );
};

export default ForgetPassword;
