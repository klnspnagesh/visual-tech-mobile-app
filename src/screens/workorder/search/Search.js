import {TextInput, StyleSheet, View, Pressable} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import {SearchStyles} from './SearchStyles';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {
  AttachmentDimensions,
  IconNames,
  JustifyContentProps,
  alignProps,
} from '../../../utils/Values';
import CustomIcon from '../../../components/atoms/CustomIcon';
import FilterIcon from '../../../assets/Images/Filter.svg';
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
  onFocus,
  onFilterPress,
  isFilterActive,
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
          // top: 9,
        },
        containerStyle,
      ]}>
      {isIconVisible && isSearch === undefined ? (
        <Icon
          name={IconNames.SEARCH}
          size={theme.iconSize.px18}
          color={iconColor || Colors.black2}
        />
      ) : (
        <CustomIcon
          imageUrl={require(GlobalSearchIcon)}
          imageStyle={styles.settingsIcon(theme.iconSize.sm, theme.iconSize.sm)}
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
      {onFilterPress ? (
        <Pressable onPress={onFilterPress} style={styles.filterSlot} hitSlop={8}>
          <View style={[styles.filterDivider]} />
          <FilterIcon
            width={theme.iconSize.sm}
            height={theme.iconSize.sm}
            color={isFilterActive ? Colors.blue7 : Colors.black3}
          />
        </Pressable>
      ) : null}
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
    fontFamily: theme.fontFamily.bold,
    letterSpacing: theme.letterSpacing.tight,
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
  filterSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 6,
  },
  filterDivider: {
    width: 1,
    height: 20,
    backgroundColor: Colors.gray4,
    marginRight: 8,
  },
});
