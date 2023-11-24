import {TextInput, StyleSheet, View} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import {SearchStyles} from './SearchStyles';
import Colors from '../../../utils/Colors';
import {
  AttachmentDimensions,
  FontsFamily,
  IconNames,
  IconSizes,
  JustifyContentProps,
  LettersSpacing,
  alignProps,
} from '../../../utils/Values';
import CustomIcon from '../../../components/atoms/CustomIcon';
const GlobalSearchIcon = '../../../assets/Images/GlobalSearch.png';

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
  isSearch,
}) => {
  console.log("isSearch>>",isSearch,isIconVisible)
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
      {isIconVisible && isSearch === undefined ? (
        <Icon
          name={IconNames.SEARCH}
          size={IconSizes.SEMISMALL}
          color={iconColor || Colors.black2}
        />
      ) : (
        <CustomIcon
          imageUrl={require(GlobalSearchIcon)}
          imageStyle={styles.settingsIcon(IconSizes.SMALL, IconSizes.SMALL)}
        />
      )}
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

const styles = StyleSheet.create({
  iconStyle: {
    width: '10%',
    justifyContent: JustifyContentProps.FLEXEND,
  },
  headerTextStyle: (textColor, textSize) => ({
    color: textColor,
    fontSize: textSize,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: LettersSpacing.NORMAL,
  }),
  headerVTStyle: {
    width: '85%',
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.FLEXEND,
  },
  settingsIcon: (IconWidth, IconHeight) => ({
    width: IconWidth,
    height: IconHeight,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
});
