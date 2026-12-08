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
  scaleIconBox,
} from '../../../utils/Values';
import CustomIcon from '../../../components/atoms/CustomIcon';
import {useFontSize} from '../../../components/FontSizeContext';
import FilterIcon from '../../../assets/Images/Filter.svg';
import InputPlaceholder, {
  showsPlaceholderOverlay,
} from '../../../components/atoms/InputPlaceholder';
import {reusable_component_test_ids} from '../../../utils/AutomationTestId';
import {useRenamedText} from '../../../Hooks/usePageNames';
const GlobalSearchIcon = '../../../assets/Images/GlobalSearch.png';

// Every search bar is the same height (SearchStyles.container). Screens still
// pass their own heights, paddings and input margins in containerStyle /
// inputStyle; those are dropped so no screen's bar ends up taller or shorter.
const CONTAINER_HEIGHT_KEYS = ['height', 'minHeight', 'maxHeight', 'paddingVertical', 'paddingTop', 'paddingBottom'];
const INPUT_HEIGHT_KEYS = [...CONTAINER_HEIGHT_KEYS, 'marginVertical', 'marginTop', 'marginBottom'];
const withoutHeightKeys = (style, keys) => {
  const flat = StyleSheet.flatten(style);
  if (!flat) return flat;
  const rest = {...flat};
  if (rest.padding != null) {
    // Keep a `padding` shorthand's sides; only its vertical part goes.
    rest.paddingHorizontal = rest.paddingHorizontal ?? rest.padding;
    delete rest.padding;
  }
  if (rest.margin != null && keys === INPUT_HEIGHT_KEYS) {
    rest.marginHorizontal = rest.marginHorizontal ?? rest.margin;
    delete rest.margin;
  }
  keys.forEach(key => delete rest[key]);
  return rest;
};

const Search = ({
  onChangeText,
  onBlur,
  value,
  width,
  // OLD: height - the bar's min height; ignored now, see SearchStyles.container.
  height: _height,
  backgroundColor,
  borderWidth,
  borderColor,
  placeholder: builtInPlaceholder,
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
  // The filter button's automation id, for a screen whose Appium tests already
  // use their own (e.g. the work order list's).
  filterTestId = reusable_component_test_ids.search_filter_button,
}) => {
  // See atoms/InputPlaceholder: Android otherwise clips a placeholder longer
  // than the field ("Please input search" at a large text size). Drawn over
  // the input at the position it reports, so the input itself is untouched.
  // Re-renders on the icon setting, so the PNG search icon below keeps up
  // with the vector one (a PNG does not scale on its own).
  useFontSize();
  // The placeholder shows the sponsor's page names ("Search Equipment" ->
  // "Search Assets"), so screens pass the built-in text.
  const rt = useRenamedText();
  const placeholder = rt(builtInPlaceholder);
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
  const barStyle = withoutHeightKeys(containerStyle, CONTAINER_HEIGHT_KEYS);
  const textStyle = withoutHeightKeys(inputStyle, INPUT_HEIGHT_KEYS);
  const textContainerStyle = withoutHeightKeys(inputContainerStyle, INPUT_HEIGHT_KEYS);
  return (
    <View
      style={[
        // OLD: SearchStyles.container(width, height),
        SearchStyles.container(width),
        {
          backgroundColor,
          borderWidth,
          borderColor,
          borderBottomColor,
          borderBottomWidth,
          // top: 9,
        },
        // OLD: containerStyle,
        barStyle,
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
          imageStyle={styles.settingsIcon(
            scaleIconBox(theme.iconSize.sm),
            scaleIconBox(theme.iconSize.sm),
          )}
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
        // OLD: style={[SearchStyles.searchInput, inputStyle, inputContainerStyle]}
        style={[SearchStyles.searchInput, textStyle, textContainerStyle]}
        onBlur={onBlur}
        returnKeyType="search"
        onSubmitEditing={onSubmitEditing}
        onFocus={onFocus}
        autoFocus={false}
      />
      {showPlaceholderOverlay && (
        <InputPlaceholder
          text={placeholder}
          // OLD: style={[SearchStyles.searchInput, inputStyle]}
          style={[SearchStyles.searchInput, textStyle]}
          color={placeholderColor}
          frame={inputFrame}
        />
      )}
      {onFilterPress ? (
        <Pressable
          testID={filterTestId}
          accessible={true}
          accessibilityLabel={filterTestId}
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
