import React from 'react';
import {View,Text,ActivityIndicator} from 'react-native';
import LoginStyles from '../screens/login/LoginStyles';
import Colors from './Colors';
import Strings from './Strings';

export default function Loader() {
  return (
    <View style={LoginStyles.loaderView}>
    <ActivityIndicator
      color={Colors.loader}
      size="large"
      style={LoginStyles.activityIndicator}
    />
    <Text style={LoginStyles.loadingText}>
     {Strings.JustamomentweareloadingyourContent}
    </Text>
  </View>
  );
}

