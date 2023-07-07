import {TextInput, View} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import {SearchStyles} from './SearchStyles';
import Colors from '../../../utils/Colors';

const Search = ({
  onChangeText,
  value,
  width,
  height,
  backgroundColor,
  borderWidth,
  borderColor,
  placeholder,
  containerStyle,
  iconColor,
  inputStyle,
  inputContainerStyle,
  placeholderTextColor,
  borderBottomColor,
  borderBottomWidth,
}) => {
  return (
    <View
      style={[
        SearchStyles.container(width, height),
        {
          backgroundColor,
          borderWidth,
          borderColor,
          borderBottomColor,
          borderBottomWidth,
        },
        containerStyle,
      ]}>
      <Icon name="search" size={18} color={iconColor || Colors.black2} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={placeholderTextColor || Colors.searchColor}
        style={[SearchStyles.searchInput, inputStyle, inputContainerStyle]}
      />
    </View>
  );
};

export default Search;
