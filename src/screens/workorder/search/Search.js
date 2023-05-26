import {TextInput, View} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import {SearchStyles} from './SearchStyles';
import Colors from '../../../utils/Colors';
import Strings from '../../../utils/Strings';

const Search = ({onChangeText, value, width, height}) => {
  return (
    <View style={SearchStyles.container(width, height)}>
      <Icon name="search" size={18} color={Colors.black2} />
      <TextInput
        style={SearchStyles.searchInput}
        value={value}
        onChangeText={onChangeText}
        placeholder={Strings.SEARCH}
        placeholderTextColor={Colors.searchColor}
      />
    </View>
  );
};

export default Search;
