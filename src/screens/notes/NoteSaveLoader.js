import {ActivityIndicator, View} from 'react-native';
import React from 'react';

const NoteSaveLoader = () => {
  return (
    <View
      style={{
        height: 22,
        width: 22,
        justifyContent: 'center',
        alignItems: 'center',
      }}>
      <ActivityIndicator size={23} />
    </View>
  );
};

export default NoteSaveLoader;
