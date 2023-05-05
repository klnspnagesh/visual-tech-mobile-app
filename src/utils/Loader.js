import React from 'react';
import {View,Text,ActivityIndicator} from 'react-native';
import LoginStyles from '../screens/login/LoginStyles';

export default function Loader() {
  return (
    <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
    <ActivityIndicator
      color="#59A9F4"
      size="large"
      style={LoginStyles.activityIndicator}
    />
    <Text style={LoginStyles.loadingText}>
      Just a moment, we are loading your content
    </Text>
  </View>
  );
}

