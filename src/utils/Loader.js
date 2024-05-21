import React from 'react';
import {View, Text, ActivityIndicator} from 'react-native';
import LoginStyles from '../screens/login/LoginStyles';
import Colors from './Colors';
import Strings from './Strings';
import {useFontSize} from '../components/FontSizeContext';

export default function Loader() {
  const {fontSize} = useFontSize();
  return (
    <View style={LoginStyles.loaderView}>
      <ActivityIndicator
        color={Colors.loader}
        size="large"
        style={LoginStyles.activityIndicator}
      />
      <Text style={LoginStyles.loadingText(fontSize)}>
        {Strings.JUSTAMOMENTWEARELOADINGYOURCONTENT}
      </Text>
    </View>
  );
}
