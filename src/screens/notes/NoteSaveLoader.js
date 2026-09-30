import {ActivityIndicator, View} from 'react-native';
import React from 'react';
import Colors from '../../utils/Colors';

const NoteSaveLoader = () => {
  return (
    <View
      style={{
        height: 22,
        width: 22,
        justifyContent: 'center',
        alignItems: 'center',
      }}>
      <ActivityIndicator size={23} color={Colors.blue7} />
    </View>
  );
};

export default NoteSaveLoader;
