import {ActivityIndicator, StyleSheet, Text, View} from 'react-native';
import React from 'react';
import {ChatScreenStyle} from './ChatScreenStyle';
import {SMALL} from '../../../../utils/constants';

const MessageLoader = () => {
  return (
    <View style={ChatScreenStyle.sendButtonView}>
      <ActivityIndicator size={SMALL} />
    </View>
  );
};

export default MessageLoader;
