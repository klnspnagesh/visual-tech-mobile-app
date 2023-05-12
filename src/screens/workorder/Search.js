import {StyleSheet, TextInput, View} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';

const Search = ({onChangeText, value, width, height}) => {
  return (
    <View style={styles.container(width, height)}>
      <Icon name="search" size={18} color={'#3A3D41'} />
      <TextInput
        style={styles.searchInput}
        value={value}
        onChangeText={onChangeText}
        placeholder="Search "
        placeholderTextColor={'#37393C'}
      />
    </View>
  );
};

export default Search;

const styles = StyleSheet.create({
  container: (width, height) => ({
    width: width,
    height: height,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E9EBEC',
    borderRadius: 10,
    paddingHorizontal: 10,
    alignSelf: 'center',
  }),
  searchInput: {
    paddingLeft: 10,
    color: '#37393C',
    fontFamily: 'Sofia Pro Bold',
  },
});
