import {StyleSheet, TextInput, View} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import {SearchStyles} from './SearchStyles';

const Search = ({onChangeText, value, width, height}) => {
  return (
    <View style={SearchStyles.container(width, height)}>
      <Icon name="search" size={18} color={'#3A3D41'} />
      <TextInput
        style={SearchStyles.searchInput}
        value={value}
        onChangeText={onChangeText}
        placeholder="Search "
        placeholderTextColor={'#37393C'}
      />
    </View>
  );
};

export default Search;
