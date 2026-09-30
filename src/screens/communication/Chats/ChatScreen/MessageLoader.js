import {ActivityIndicator,View} from 'react-native';
import React from 'react';
import {ChatScreenStyle} from './ChatScreenStyle';
import {SMALL} from '../../../../utils/constants';
import Colors from '../../../../utils/Colors';

const MessageLoader = () => {
  return (
    <View style={ChatScreenStyle.sendButtonView}>
      <ActivityIndicator size={SMALL} color={Colors.blue7} />
    </View>
  );
};

export default MessageLoader;
