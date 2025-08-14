import React from 'react';
import {View, Image, Text} from 'react-native';
import LoginStyles from '../../screens/login/LoginStyles';
import {HandleModeChange} from '../../utils/OrientationChange';

export default function LoginHeader(isLandscape) {
  let orientation = HandleModeChange();
  return (
    <View
      style={
        isLandscape
          ? LoginStyles.logoContainerPin(orientation)
          : LoginStyles.logoContainer(orientation)
      }>
      <Image
        source={require('../../assets/Images/nlogo1.png')}
        style={
          isLandscape
            ? LoginStyles.logoImgPin
            : LoginStyles.logoImg(orientation)
        }
      />
    </View>
  );
}
