import React from 'react';
import {Text, View} from 'react-native';
import LibraryStyles from '../../screens/library/LibraryStyles';

const Library = ({_navigation}) => {
  return (
    <View style={LibraryStyles.listPageMainView}>
      <View>
        <Text style={LibraryStyles.header1}>This is Library</Text>
      </View>
    </View>
  );
};

export default Library;
