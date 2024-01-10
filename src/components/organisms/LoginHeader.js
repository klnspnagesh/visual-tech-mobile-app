import React from 'react';

import {View, Image} from 'react-native';

import LoginStyles from '../../screens/login/LoginStyles';

export default function LoginHeader() {
  return (
    <View style={LoginStyles.logoContainer}>
      <Image
        source={require('../../assets/Images/nlogo.png')}
        style={LoginStyles.logoImg}
      />
    </View>
  );
}
