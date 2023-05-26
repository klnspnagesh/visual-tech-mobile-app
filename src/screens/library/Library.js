import React from 'react';
import {Text, View} from 'react-native';
import LibraryStyles from '../../screens/library/LibraryStyles';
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
