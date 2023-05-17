import React from 'react';
import {View,Text} from 'react-native';
import LoginStyles from '../../screens/login/LoginStyles';

export default function LoginHeader() {
  return (
    <View style={LoginStyles.logoContainer}>
    <Text style={LoginStyles.logoTextView}>LOGO</Text>
  </View>
  );
}


