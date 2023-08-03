import {TextInput, View} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import {SearchStyles} from './SearchStyles';
import Colors from '../../../utils/Colors';
import { IconNames, IconSizes } from '../../../utils/Values';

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
  isIconVisible,
}) => {
  return (
    <View style={[SearchStyles.container(width, height), { backgroundColor, borderWidth, borderColor,borderBottomColor,borderBottomWidth }, containerStyle]}>
     {isIconVisible && <Icon name={IconNames.SEARCH} size={IconSizes.SEMISMALL} color={iconColor || Colors.black2} />}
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
