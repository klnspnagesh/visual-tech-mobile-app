import React from 'react';
import {View, Image} from 'react-native';
import LoginStyles from '../../screens/login/LoginStyles';
import { HandleModeChange } from '../../utils/OrientationChange';

export default function LoginHeader() {
  let orientation = HandleModeChange();
  return (
    <View style={LoginStyles.logoContainer(orientation)}>
      <Image
        source={require('../../assets/Images/nlogo1.png')}
        style={LoginStyles.logoImg(orientation)}
      />
    </View>
  );
}
