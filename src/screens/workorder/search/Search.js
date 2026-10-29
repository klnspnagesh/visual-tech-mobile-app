import {TextInput, StyleSheet, View, Pressable} from 'react-native';
import React, {useState} from 'react';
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
import InputPlaceholder, {
  showsPlaceholderOverlay,
} from '../../../components/atoms/InputPlaceholder';
import {reusable_component_test_ids} from '../../../utils/AutomationTestId';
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
  // See atoms/InputPlaceholder: Android otherwise clips a placeholder longer
  // than the field ("Please input search" at a large text size). Drawn over
  // the input at the position it reports, so the input itself is untouched.
  const placeholderColor = placeholderTextColor || Colors.searchColor;
  const isControlled = value !== undefined && value !== null;
  const [typedEmpty, setTypedEmpty] = useState(true);
  const [inputFrame, setInputFrame] = useState(null);
  const isEmpty = isControlled ? value === '' : typedEmpty;
  const showPlaceholderOverlay =
    !!inputFrame &&
    showsPlaceholderOverlay({placeholder, isEmpty, multiline: false});
  const handleChangeText = text => {
    if (!isControlled) {
      setTypedEmpty(!text);
    }
    onChangeText?.(text);
  };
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
        onChangeText={handleChangeText}
        onLayout={e => setInputFrame(e.nativeEvent.layout)}
        placeholder={showPlaceholderOverlay ? undefined : placeholder}
        placeholderTextColor={placeholderColor}
        style={[SearchStyles.searchInput, inputStyle, inputContainerStyle]}
        onBlur={onBlur}
        returnKeyType="search"
        onSubmitEditing={onSubmitEditing}
        onFocus={onFocus}
        autoFocus={false}
      />
      {showPlaceholderOverlay && (
        <InputPlaceholder
          text={placeholder}
          style={[SearchStyles.searchInput, inputStyle]}
          color={placeholderColor}
          frame={inputFrame}
        />
      )}
      {onFilterPress ? (
        <Pressable
          testID={reusable_component_test_ids.search_filter_button}
          accessible={true}
          accessibilityLabel={reusable_component_test_ids.search_filter_button}
          onPress={onFilterPress}
          style={styles.filterSlot}
          hitSlop={8}>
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
