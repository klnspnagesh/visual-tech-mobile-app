import {TextInput, StyleSheet, View, Pressable} from 'react-native';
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
  increaseIconSize,
} from '../../../utils/Values';
import CustomIcon from '../../../components/atoms/CustomIcon';
import {useFontSize} from '../../../components/FontSizeContext';
const GlobalSearchIcon = '../../../assets/Images/GlobalSearch.png';

const Search = ({
  onChangeText,
  onBlur,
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
  automationTestId,
  onSubmitEditing,
  onFocus
}) => {
  const {iconSize} = useFontSize();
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
          // top: 9,
        },
        containerStyle,
      ]}>
      {isIconVisible && isSearch === undefined ? (
        <Icon
          name={IconNames.SEARCH}
          size={increaseIconSize(IconSizes.SEMISMALL, iconSize)}
          color={iconColor || Colors.black2}
        />
      ) : (
        <CustomIcon
          imageUrl={require(GlobalSearchIcon)}
          imageStyle={styles.settingsIcon(IconSizes.SMALL, IconSizes.SMALL)}
        />
      )}
      <TextInput
        testID={automationTestId}
        accessible={true}
        accessibilityLabel={automationTestId}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={placeholderTextColor || Colors.searchColor}
        style={[SearchStyles.searchInput, inputStyle, inputContainerStyle]}
        onBlur={onBlur}
        returnKeyType="search"
        onSubmitEditing={onSubmitEditing}
        onFocus={onFocus}
        autoFocus={false}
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
