import React from 'react';
import {View,Text} from 'react-native';
import LibraryStyles from './LibraryStyles';
import Strings from '../../utils/Strings';

const Library = () => {
  return (
    <View style={LibraryStyles.MainView}>
      <View>
        <Text>{Strings.HI}</Text>
      </View>
    </View>
  );
};

export default Library;
