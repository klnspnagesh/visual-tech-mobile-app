import React, { useState, useRef, forwardRef, useEffect } from 'react';
import { FlashList } from "@shopify/flash-list";
import {
  View,
  Text,
  FlatList,
  TextInput,
  StyleSheet,
  Keyboard,
  Pressable,
  useWindowDimensions,
  Platform,
  ActivityIndicator,
} from 'react-native';
import Colors from '../utils/Colors';
import {theme} from '../theme';

import { useFontSize } from './FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../utils/Strings';
import { Varaitions, WINDOWHEIGHT } from '../utils/constants';
import { HandleModeChange } from '../utils/OrientationChange';
import DeviceInfo,{ isTablet } from 'react-native-device-info';
import RefreshIcon from '../assets/Images/Refresh.svg';
import { reusable_component_test_ids } from '../utils/AutomationTestId';
import EmptyListView from './molecules/EmptyListView';
import InputPlaceholder, {showsPlaceholderOverlay} from './atoms/InputPlaceholder';

const isTabletDevice = DeviceInfo.isTablet()
const isIpadDevice =Platform.OS === 'ios' && DeviceInfo.getDeviceType()==='Tablet'
const EmptyListComponent = (filteredData, textInput, originalData, isSearching) => {
   if (isSearching) {
    return (
      <View style={styles.emptyListWrapperStyle}>
        <ActivityIndicator size="small" color={Colors.blue7} />
      </View>
    );
  }
  else if (originalData?.length === 0 && textInput?.length <= 0) {
    return <EmptyListView message={Strings.ENTER_TEXT_TO_BROWSE_MODELS}  />;
  }
  else if (filteredData?.length === 0 && textInput?.length > 0) {
    return <EmptyListView message={Strings.NO_MATCH_FOUND}  />;
  }
};

const CustomSearchDropdown = forwardRef(
  (
    {
      data,
      totalList,
      isTotalListFilter,
      getAllListInsideDropdown,
      dropDownLabel,
      isRequired,
      placeholder,
      dropdownNameLabel,
      dropDownDescription,
      dropdownIdLabel,
      isHighlight,
      onItemSelect,
      onDropDownActive,
      value,
      activeDropdownId,
      setActiveDropdownId,
      isLabelRequired,
      pointerEvents,
      dropdownMargin,
      openAbove,
      heightHandlerValues,
      isDisabled,
      PaginationHanlder,
      getModelOnSearch,
      isApiSearch,
      shouldLoadAtEnd,
      preferancesVisibilty = true,
      fieldError,
      getDisplayValue,
      maxLength,
      dropdownContainerStyle,
      // Optional per-screen overrides for the closed field and its input,
      // merged after the defaults (e.g. one height on Android and iOS).
      fieldStyle,
      inputStyle,
    },
    ref,
  ) => {
    const { fontSize } = useFontSize();
    const orientation = HandleModeChange();
    const textInputRef = useRef(null);
    const { height } = useWindowDimensions();
    const handleDropdown = activeDropdownId === dropDownLabel;
    const [textInput, setTextInput] = useState(value ?? '');
    // See atoms/InputPlaceholder: Android otherwise clipped a long placeholder
    // ("Search for work order types to display") at a large text size.
    const showPlaceholderOverlay = showsPlaceholderOverlay({
      placeholder,
      isEmpty: !textInput,
      multiline: false,
    });
    const [filteredData, setFilteredData] = useState(data ?? []);
    const [allowKeyboard, setAllowKeyboard] = useState(false);
    const [componentHeight, setComponentHeight] = useState(0);
    const [isSearching, setIsSearching] = useState(false);
    const debounceRef = useRef(null);

    useEffect(() => {
  const isCityOrZip = dropdownIdLabel === 'city_name' || dropdownIdLabel === 'zip_code';

  if (isCityOrZip) {
    // ✅ For city and zip: reset textInput when value is empty
    if (value) {
      setTextInput(value);
    } else {
      setTextInput('');
    }
  } else {
    // ✅ Original logic untouched for all other dropdowns
    if (value) {
      setTextInput(value);
    } else if (value === undefined) {
      setTextInput('');
    } else if (textInput.length > 0) {
      setTextInput(textInput);
    }    
  }
  setFilteredData(data ?? []);
}, [value, data, dropdownIdLabel]);
    const onLayout = event => {
      const { height } = event.nativeEvent.layout;
      setComponentHeight(height);
    };
    const remainingHeight = height - componentHeight;

    const textInputHandler = text => {
      if (!handleDropdown) {
        setActiveDropdownId(dropDownLabel);
        onDropDownActive(dropDownLabel);
      }
      setTextInput(text);

      if (!isApiSearch) {
        if(!text?.trim() && isTotalListFilter){
          getAllListInsideDropdown(dropdownNameLabel);
          setFilteredData(data);
          return;
        }
        const lowerText = text.toLowerCase();
        const dropdownList = isTotalListFilter ? totalList : data;
        const filtered = dropdownList?.filter(item => {
          const nameMatch = item[dropdownNameLabel] != null && item[dropdownNameLabel].toString().toLowerCase().includes(lowerText);
          const descriptionMatch = item[dropDownDescription] != null && item[dropDownDescription].toString().toLowerCase().includes(lowerText);
          const combinedText = item[dropDownDescription]
            ? `${item[dropdownNameLabel]} - ${item[dropDownDescription]}`.toLowerCase()
            : `${item[dropdownNameLabel]}`.toLowerCase();
          const combinedMatch = combinedText.includes(lowerText);
          return nameMatch || descriptionMatch || combinedMatch;
        });
        setFilteredData(filtered ?? []);
      } else {
        if (debounceRef.current) {
          clearTimeout(debounceRef.current);
        }
        if (!text?.trim()) {
          setIsSearching(false);
          getModelOnSearch(text, dropDownLabel);
          return;
        }
        setIsSearching(true);
        debounceRef.current = setTimeout(async () => {
          try {
            await getModelOnSearch(text, dropDownLabel);
          } finally {
            setIsSearching(false);
          }
        }, 600);
      }
    };

    const itemSelectHandler = item => {
      onItemSelect(item);
      if (getDisplayValue) {
        setTextInput(getDisplayValue(item) ?? '');
      } else {
        const baseName = item[dropdownNameLabel];
        const desc = item[dropDownDescription];
        setTextInput(desc ? `${baseName} - ${desc}` : `${baseName}`);
      }
      setActiveDropdownId(null);
      onDropDownActive(null);
      textInputRef.current?.blur();
      setAllowKeyboard(false);
      setFilteredData(data ?? []);
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      setIsSearching(false);
    };

    const dropDownHandler = () => {
      if(!isDisabled){
      if (handleDropdown) {
        onDropDownActive(null);
        setActiveDropdownId(null);
        Keyboard.dismiss();
      } else {
        setActiveDropdownId(dropDownLabel);
        onDropDownActive(dropDownLabel);
      }
      handleKeyboardVisibility()
    }
  };
  
  const dropdownHandlerFromTextField = () => {
    if(!isDisabled){
      if (!handleDropdown) {
        setActiveDropdownId(dropDownLabel);
        onDropDownActive(dropDownLabel);
      }
      handleKeyboardVisibility()
    }
  };
  
  const handleKeyboardVisibility = () =>{
    if (!allowKeyboard) {
      Keyboard.dismiss();
      setAllowKeyboard(true);
    }

    }

    const handleFocus = () => {
      if (textInputRef?.current) {
        textInputRef.current?.focus();
      }
    };

    const loadMoreOnScroll = () => {
      if (PaginationHanlder && shouldLoadAtEnd) {
        PaginationHanlder();
      }
    };

    const showRefreshIcon =
      isTotalListFilter &&
      handleDropdown &&
      ((data?.length < totalList?.length) || (filteredData?.length < totalList?.length) ||
        (Boolean(textInput?.trim()) && filteredData?.length === 0));

    // Bail out after the hooks above have run: an early return before them
    // changes the hook order when preferancesVisibilty flips.
    if (!preferancesVisibilty) {
      return null;
    }

    return (
      <View
        style={[
          styles.container(dropdownMargin),
          // isLabelRequired && { width: '100%', alignSelf: 'center' },
          handleDropdown && Platform.OS === 'ios' && { zIndex: 999 },
        ]}
        pointerEvents={isDisabled ? 'none' : 'auto'}
        ref={ref}>
        {isLabelRequired && (
          <Text style={styles.dropdownLabelStyle(fontSize)}>
            {dropDownLabel}:
            {isRequired && <Text style={{ color: Colors.red }}>{' *'}</Text>}
          </Text>
        )}
        <Pressable
          testID={reusable_component_test_ids.custom_dropdown_field(dropDownLabel)}
          accessible={true}
          accessibilityLabel={reusable_component_test_ids.custom_dropdown_field(dropDownLabel)}
          style={[styles.textInputContainer(isHighlight, handleDropdown, isDisabled), fieldStyle]}
          onPress={dropdownHandlerFromTextField}
          disabled={handleDropdown ? false : pointerEvents}>
          {!handleDropdown && textInput?.includes(' - ') ? (
            <Text
              onLayout={onLayout}
              numberOfLines={1}
              style={[styles.inputSearchStyle(fontSize, handleDropdown, isLabelRequired), styles.textDisplayStyle]}>
              {textInput.split(' - ')[0]}
              <Text style={{color: Colors.INGRAY}}>{' - ' + textInput.split(' - ').slice(1).join(' - ')}</Text>
            </Text>
          ) : (
          <View style={styles.inputWrap}>
          <TextInput
            testID={reusable_component_test_ids.custom_dropdown_input(dropDownLabel)}
            accessible={true}
            accessibilityLabel={reusable_component_test_ids.custom_dropdown_input(dropDownLabel)}
            onLayout={onLayout}
            value={textInput}
            onChangeText={textInputHandler}
            style={[
              styles.inputSearchStyle(fontSize, handleDropdown, isLabelRequired),
              inputStyle,
            ]}
            placeholder={showPlaceholderOverlay ? undefined : placeholder}
            placeholderTextColor={Colors.black}
            ref={textInputRef}
            // onPress={handleFocus}
            onFocus={() => {
              setActiveDropdownId(dropDownLabel);
              onDropDownActive(dropDownLabel);
            }}
            onBlur={() => {
              if (value !== undefined && value?.toLowerCase() !== textInput?.toLowerCase() && !isApiSearch) {
                // onItemSelect({})
                if (!textInput?.trim()) {
                  onItemSelect({});
                } else {
                  setTextInput(value);
                }
                // setTextInput(value);
              }
              // setActiveDropdownId(null);
              // onDropDownActive(null);
            }}
            pointerEvents="box-none"
            showSoftInputOnFocus={allowKeyboard}
            editable={allowKeyboard}
            maxLength={maxLength}
          />
          {showPlaceholderOverlay && (
            <InputPlaceholder
              text={placeholder}
              style={[styles.inputSearchStyle(fontSize, handleDropdown, isLabelRequired), inputStyle]}
              color={Colors.black}
            />
          )}
          </View>
          )}
          {showRefreshIcon && (
            <Pressable
              testID={reusable_component_test_ids.custom_dropdown_refresh(dropDownLabel)}
              accessible={true}
              accessibilityLabel={reusable_component_test_ids.custom_dropdown_refresh(dropDownLabel)}
              onPress={() => {
                getAllListInsideDropdown(dropdownNameLabel, true);
                setFilteredData(totalList);
              }}
              style={{ marginRight: 6 }}>
              <RefreshIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
            </Pressable>
          )}
          <Pressable
            testID={reusable_component_test_ids.custom_dropdown_toggle(dropDownLabel)}
            accessible={true}
            accessibilityLabel={reusable_component_test_ids.custom_dropdown_toggle(dropDownLabel)}
            onPress={dropDownHandler}
            disabled={activeDropdownId !== dropDownLabel}
            style={{ marginRight: 10 }}>
            <Icon
              name={handleDropdown ? Strings.ARROWUP : Strings.ARROWDOWN}
              color={Colors.black2}
              size={theme.iconSize.xs}
            />
          </Pressable>
        </Pressable>
        {/* {maxLength && (textInput?.length ?? 0) >= maxLength && (
          <Text style={styles.charLimitWarning}>
            Character limit reached ({maxLength} characters max)
          </Text>
        )} */}
        {handleDropdown && (
          <View style={{ position: 'relative' }}>
            <FlashList
              data={textInput ? filteredData : data}
              renderItem={({ item, index }) => (
                <Pressable
                  testID={reusable_component_test_ids.custom_dropdown_item(dropDownLabel, index)}
                  accessible={true}
                  accessibilityLabel={reusable_component_test_ids.custom_dropdown_item(dropDownLabel, index)}
                  style={styles.dropdownItem}
                  onPress={() => itemSelectHandler(item)}>

                  <Text style={{color:Colors.black}}>{item[dropdownNameLabel]}</Text>
                  {item[dropDownDescription] && <Text style={{color:Colors.INGRAY, fontSize: theme.fontSize.px11}}>{item[dropDownDescription]}</Text>}
                </Pressable>
              )}
              keyExtractor={(_, index) => index.toString()}
              contentContainerStyle={{ flexGrow: 1, paddingBottom: 8 }}
              nestedScrollEnabled={false}
              style={[styles.dropdownContainer(
                remainingHeight,
                openAbove,
                heightHandlerValues,
                isLabelRequired,
                orientation,
              ), dropdownContainerStyle]}
              // initialNumToRender={30}
              maxItemsInRecyclePool={100}
              // maxToRenderPerBatch={30}
              scrollEventThrottle={16}
              estimatedItemSize={68}
              keyboardShouldPersistTaps={'handled'}
              ListEmptyComponent={() =>
                EmptyListComponent(filteredData, textInput, data, isSearching)
              }
              onEndReached={loadMoreOnScroll}
              onEndReachedThreshold={0.7}
            />
          </View>
        )}

        {!!fieldError?.trim() && (
          <View style={styles.scanEquipErrorView}>
            <Text style={styles.errorTextColor}>{fieldError}</Text>
          </View>
        )}
      </View>
    );
  },
);

export default CustomSearchDropdown;

const styles = StyleSheet.create({
  container: (margin = 8) => ({
    // marginHorizontal: margin,
    marginTop: 4,
  }),
  dropdownLabelStyle: fontSize => ({
    fontFamily: theme.fontFamily.regular,
    letterSpacing: 0.5,
    color: Colors.black,
    fontSize: theme.fontSize.base,
    // paddingHorizontal: 8
  }),
  textInputContainer: (isHighlight, handleDropdown, isDisabled) => ({
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    borderWidth: 1,
    borderColor: isHighlight ? Colors.requiredRed : Colors.TXTINPT,
    borderRadius: 8,
    minHeight:Platform.OS === 'ios' && 40,
    paddingHorizontal: 4,
    backgroundColor: handleDropdown ? '#fff' : isDisabled ? Colors.gray5 : undefined,
  }),
  inputSearchStyle: (fontSize, handleDropdown, isLabelRequired) => ({
    // height: 40,
    flex:1,
    //  width: isLabelRequired ? '95%' : '92%',
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    letterSpacing:0.5,
    overflow:'hidden',
    // backgroundColor:'red',
    // backgroundColor: handleDropdown ? '#fff' : undefined,
    textAlignVertical: 'center', // Important for Android
    //  paddingVertical: Platform.OS === 'ios' ? 6 : 0,

  }),
  dropdownContainer: (
    screenHeight,
    openAbove,
    heightHandlerValues,
    isLabelRequired,
    orientation,
  ) => {
    // const calulatedHeight = openAbove
    //   ? isLabelRequired
    //     ? screenHeight - 200
    //     : heightHandlerValues?.spaceAbove ? heightHandlerValues?.spaceAbove - 120 : screenHeight - 200
    //   : isLabelRequired
    //     ? orientation === Varaitions.LANDSCAPE ? screenHeight - 120 : screenHeight - 180
    //     : heightHandlerValues?.spaceAbove ? heightHandlerValues?.spaceBelow - 130 : screenHeight - 120;

    const calculatedHeight = (() => {
  if (openAbove) {
    if (isLabelRequired) {
      return screenHeight - 200;
    } else {
      return heightHandlerValues?.spaceAbove
        ? heightHandlerValues.spaceAbove - 120
        : screenHeight - 200;
    }
  } else {
    if (isLabelRequired) {
      if (orientation === Varaitions.LANDSCAPE) {
        if (Platform.OS === 'ios') {
          if (isIpadDevice) {
            return screenHeight - 550; // iPad landscape
          } else if (isTabletDevice) {
            return screenHeight - 180; // other iOS tablets (safe fallback)
          } else {
            return screenHeight - 570; // iPhone landscape
          }
        } else {
          if (isTabletDevice) {
            return screenHeight - 180; // Android Tablet landscape
          } else {
            return screenHeight - 130; // Android Phone landscape
          }
        }
      } else {
        if (Platform.OS === 'ios') {
          if (isIpadDevice) {
            return screenHeight - 200; // iPad portrait
          } else if (isTabletDevice) {
            return screenHeight - 200; // other iOS tablets
          } else {
            return screenHeight - 200; // iPhone portrait
          }
        } else {
          if (isTabletDevice) {
            return screenHeight - 210; // Android Tablet portrait
          } else {
            return screenHeight - 210; // Android Phone portrait
          }
        }
      }
    } else {
      return heightHandlerValues?.spaceBelow
        ? heightHandlerValues.spaceBelow - 130
        : screenHeight - 120;
    }
  }
})();
    return {
      maxHeight: calculatedHeight,
      // position: 'absolute',
      // top: openAbove ? 'auto' : '100%',
      // bottom: openAbove ? '100%' : 'auto',
      overflow: 'scroll',
      left: 0,
      right: 0,
      zIndex: 999,
      backgroundColor: '#fff',
      borderRadius: 8,
      marginTop: openAbove ? 0 : 4,
      marginBottom: openAbove ? 44 : 0,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.2,
      shadowRadius: 4,
      elevation: 5,
    };
  },
  // dropdownContainer: (
  //   screenHeight,
  //   openAbove,
  //   heightHandlerValues,
  //   isLabelRequired,
  // ) => {
  //   const calulatedHeight = openAbove
  //     ? isLabelRequired
  //       ? screenHeight - 200
  //       : heightHandlerValues?.spaceAbove ? heightHandlerValues?.spaceAbove - 120 : screenHeight - 200
  //     : isLabelRequired
  //       ? screenHeight - 155
  //       : heightHandlerValues?.spaceAbove ? heightHandlerValues?.spaceBelow - 130 : screenHeight - 120;
  //   return {
  //     maxHeight: calulatedHeight,
  //     position: 'absolute',
  //     top: openAbove ? 'auto' : '100%',
  //     bottom: openAbove ? '100%' : 'auto',
  //     overflow: 'scroll',
  //     left: 0,
  //     right: 0,
  //     zIndex: 999,
  //     backgroundColor: '#fff',
  //     borderRadius: 8,
  //     marginTop: openAbove ? 0 : 4,
  //     marginBottom: openAbove ? 44 : 0,
  //     shadowColor: '#000',
  //     shadowOffset: { width: 0, height: 2 },
  //     shadowOpacity: 0.2,
  //     shadowRadius: 4,
  //     elevation: 5,
  //   };
  // },
  inputWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  textDisplayStyle: {
    paddingVertical: Platform.OS === 'ios' ? 9 : 10,
  },
  dropdownItem: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 4,
    width: '100%',
    alignSelf: 'center',
    justifyContent: 'center',
    borderRadius: 5,
  },
  scanEquipErrorView: {
    alignItems: 'flex-start',
    marginLeft: 4,
  },
  errorTextColor: {
    color: 'red',
  },
  charLimitWarning: {
    color: Colors.red,
    fontSize: theme.fontSize.px13,
    marginTop: 2,
    marginLeft: 4,
  },
  emptyListWrapperStyle: {
    height: 32,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  }
});
 