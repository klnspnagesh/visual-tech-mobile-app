import React, { useState, useRef, forwardRef, useEffect } from 'react';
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
} from 'react-native';
import Colors from '../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  increaseFontSize,
  IconSizes,
  increaseIconSize,
} from '../utils/Values';
import { useFontSize } from './FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../utils/Strings';
import CloseMainIcon from '../assets/Images/CloseMain.svg';
import SaveIcon from '../assets/Images/save.svg';
import { HandleModeChange } from '../utils/OrientationChange';
import { Varaitions } from '../utils/constants';
import { Dimensions } from 'react-native';
import { reusable_component_test_ids } from '../utils/AutomationTestId';

const { width, height: screenHeight } = Dimensions.get('screen');
const IS_TABLET = Math.min(width, screenHeight) >= 768; // iPads & Android tablets
const EmptyListComponent = (filteredData, textInput) => {
  if (filteredData?.length === 0 && textInput?.length > 0) {
    return <Text style={{ textAlign: 'center' }}>No Match Found</Text>;
  }
  return null;
};

const MultiSelectDropDown = forwardRef(
  (
    {
      data,
      dropDownLabel,
      isRequired,
      placeholder,
      dropdownNameLabel,
      dropdownIdLabel,
      dropDownDescription,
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
      preferancesVisibilty,
      maxLength,
      onPendingSelectionChange,
      hideActions,
    },
    ref,
  ) => {
    if (!preferancesVisibilty) {
      return;
    }
    const { fontSize, iconSize } = useFontSize();
    const textInputRef = useRef(null);
    const { height } = useWindowDimensions();
    const handleDropdown = activeDropdownId === dropDownLabel;

    const initItems = value && Array.isArray(value) ? value : [];
    const [textInput, setTextInput] = useState(initItems.map(v => v?.[dropdownNameLabel] ?? '').filter(Boolean).join(', '));
    const [filteredData, setFilteredData] = useState(data);
    const [allowKeyboard, setAllowKeyboard] = useState(false);
    const [componentHeight, setComponentHeight] = useState(0);
    const [selectedItems, setSelectedItems] = useState(initItems);
    const [savedSelectedItems, setSavedSelectedItems] = useState(initItems);
    const iconSizeValue = increaseIconSize(20, iconSize);
      const orientation = HandleModeChange();




    const onLayout = (event) => {
      const { height } = event.nativeEvent.layout;
      setComponentHeight(height);
    };
    const remainingHeight = height - componentHeight;



    const textInputHandler = (text) => {
      if (!handleDropdown) {
        setActiveDropdownId(dropDownLabel);
        onDropDownActive(dropDownLabel);
      }

      const sanitizedText = text.replace(/\./g, ',');
      setTextInput(sanitizedText);

      // Split input into search terms
      const searchTerms = sanitizedText
        .split(',')
        .map(t => t.trim().toLowerCase())
        .filter(t => t);

      const filtered = searchTerms.length > 0
        ? data.filter(item =>
            searchTerms.some(term => item[dropdownNameLabel].toLowerCase().includes(term))
          )
        : data;
      setFilteredData(filtered);
    };


    useEffect(() => {
      if (value && Array.isArray(value)) {
        setSelectedItems(value);
        setSavedSelectedItems(value);
        setTextInput(value.map(v => v[dropdownNameLabel]).join(', '));
      } else {
        setSelectedItems([]);
        setSavedSelectedItems([]);
        setTextInput('');
      }
      setFilteredData(data || []);
    }, [value, data]);


    const toggleSelectHandler = (item) => {
      setSelectedItems(prev => {
        const exists = prev.some(i => i[dropdownIdLabel] === item[dropdownIdLabel]);
        const updated = exists
          ? prev.filter(i => i[dropdownIdLabel] !== item[dropdownIdLabel])
          : [...prev, item];

        setTextInput(updated.map(i => i[dropdownNameLabel]).join(', '));
        onPendingSelectionChange?.(updated);
        if (hideActions) {
          setSavedSelectedItems(updated);
          onItemSelect && onItemSelect(updated);
        }
        return updated;
      });
    };




    const dropDownHandler = () => {
      if (handleDropdown) {
        onDropDownActive(null);
        setActiveDropdownId(null);
        Keyboard.dismiss();
      } else {
        setActiveDropdownId(dropDownLabel);
        onDropDownActive(dropDownLabel);
      }
      handleKeyboardVisibility();
      setFilteredData(data);
      setTextInput(
        savedSelectedItems.map(i => i[dropdownNameLabel]).join(', ') +
        (savedSelectedItems.length > 0 ? '' : '')
      );
      setSelectedItems(savedSelectedItems);
      onPendingSelectionChange?.(savedSelectedItems);
    };

      const dropdownHandlerFromTextField = () => {
        
          if (!handleDropdown) {
            setActiveDropdownId(dropDownLabel);
            onDropDownActive(dropDownLabel);
          }
          handleKeyboardVisibility();
          setFilteredData(data);
          setTextInput(
            savedSelectedItems.map(i => i[dropdownNameLabel]).join(', ') +
            (savedSelectedItems.length > 0 ? '' : '')
          );
          setSelectedItems(savedSelectedItems);
        }
      
      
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

    return (
      <View
        style={[
          styles.container(dropdownMargin),
          // !isLabelRequired && { width: '100%', alignSelf: 'center' },
          handleDropdown && Platform.OS === 'ios' && { zIndex: 999 },
        ]}
        pointerEvents={isDisabled ? 'none' : 'auto'}
        ref={ref}
      >
        {isLabelRequired && (
          <Text style={styles.dropdownLabelStyle(fontSize)}>
            {dropDownLabel}:
            {isRequired && <Text style={{ color: Colors.red }}>{' *'}</Text>}
          </Text>
        )}
        <Pressable
          testID={reusable_component_test_ids.multi_select_dropdown_field(dropDownLabel)}
          accessible={true}
          accessibilityLabel={reusable_component_test_ids.multi_select_dropdown_field(dropDownLabel)}
          style={styles.textInputContainer(isHighlight, handleDropdown, isDisabled,orientation)}
          onPress={dropdownHandlerFromTextField}
          disabled={handleDropdown ? false : pointerEvents}

        >
          <TextInput
            onLayout={onLayout}
            value={textInput}
            onChangeText={textInputHandler}
            style={styles.inputSearchStyle(
              fontSize,
              handleDropdown,
              isLabelRequired,
            )}
            placeholder={placeholder}
            placeholderTextColor={Colors.black}
            ref={textInputRef}
            onPress={handleFocus}
            onFocus={() => {
              setActiveDropdownId(dropDownLabel);
              onDropDownActive(dropDownLabel);
            }}
            // onBlur={() => {
            //   setActiveDropdownId(null);
            //   onDropDownActive(null);
            // }}
            pointerEvents="box-none"
            showSoftInputOnFocus={allowKeyboard}
            editable={allowKeyboard}
            multiline
            maxLength={maxLength}
          />
          <Pressable
            testID={reusable_component_test_ids.multi_select_dropdown_toggle(dropDownLabel)}
            accessible={true}
            accessibilityLabel={reusable_component_test_ids.multi_select_dropdown_toggle(dropDownLabel)}
            onPress={dropDownHandler}
            disabled={activeDropdownId !== dropDownLabel}
             style={{paddingRight:orientation === Varaitions.LANDSCAPE ? 8 : 4}}
          >
            <Icon
              name={handleDropdown ? Strings.ARROWUP : Strings.ARROWDOWN}
              color={Colors.black2}
              size={increaseFontSize(IconSizes.VERYSMALL, iconSize)}
 
            />
          </Pressable>
        </Pressable>
               {/* {maxLength && (textInput?.length ?? 0) >= maxLength && (
                  <Text style={styles.charLimitWarning}>
                    Character limit reached ({maxLength} characters max)
                  </Text>
                )} */}
        {handleDropdown && (
          <View
          style={styles.dropdownWrapper(
  remainingHeight,
  openAbove,
  heightHandlerValues,
  isLabelRequired,
  orientation
)}
          >
            <FlatList
              data={textInput ? filteredData : data}
              renderItem={({ item }) => {
                const isChecked = Array.isArray(selectedItems)
                  ? selectedItems.some(i => i[dropdownIdLabel] === item[dropdownIdLabel])
                  : false;
                return (
                  <Pressable
                    testID={reusable_component_test_ids.multi_select_dropdown_item(dropDownLabel, item[dropdownIdLabel])}
                    accessible={true}
                    accessibilityLabel={reusable_component_test_ids.multi_select_dropdown_item(dropDownLabel, item[dropdownIdLabel])}
                    style={[
                      styles.dropdownItem,
                      { flexDirection: 'row', alignItems: 'center' },
                    ]}
                    onPress={() => toggleSelectHandler(item)}
                  >

                    <View
                      style={{
                        width: 20,
                        height: 20,
                        borderWidth: 1,
                        borderColor: 'black',
                        marginRight: 8,
                        justifyContent: 'center',
                        alignItems: 'center',
                        backgroundColor: isChecked ? 'green' : 'white',
                        borderRadius: 4,
                      }}
                    >
                      {isChecked && (
                        <Text style={styles.checkMark}>✓</Text>
                      )}
                    </View>


                    <View style={{ flex: 1 }}>
                      <Text
                        style={styles.labelDrpDown}
                        numberOfLines={0} 
                      >
                        {item[dropdownNameLabel]}
                        <Text style={styles.DescriptionText}>{item[dropDownDescription]
                          ? ` - ${item[dropDownDescription]}`
                          : ''}</Text>
                      </Text>
                    </View>
                  </Pressable>
                );
              }}
              keyExtractor={(item) => item[dropdownIdLabel]?.toString()}
              contentContainerStyle={{ flexGrow: 1, paddingBottom: hideActions ? 8 : 60 }}
              nestedScrollEnabled={false}
              style={styles.dropdownList}
              maxToRenderPerBatch={20}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={() => EmptyListComponent(filteredData, textInput)}
            />


            {!hideActions && (
              <View style={styles.bottomFixedContainer}>
                <Pressable
                  testID={reusable_component_test_ids.multi_select_dropdown_cancel(dropDownLabel)}
                  accessible={true}
                  accessibilityLabel={reusable_component_test_ids.multi_select_dropdown_cancel(dropDownLabel)}
                  style={[styles.bottomButton]}
                  onPress={() => {
                    setSelectedItems(savedSelectedItems);
                    setTextInput(
                      savedSelectedItems.map(i => i[dropdownNameLabel]).join(', ') +
                      (savedSelectedItems.length > 0 ? '' : '')
                    );
                    onPendingSelectionChange?.(savedSelectedItems);
                    setActiveDropdownId(null);
                    onDropDownActive(null);
                    Keyboard.dismiss();
                  }}
                >
                  <View style={styles.iconStyle}>
                    <Text style={styles.bottomButtonText}>Cancel</Text>
                    <CloseMainIcon width={iconSizeValue} height={iconSizeValue} style={styles.saveClose} />
                  </View>
                </Pressable>

                <Pressable
                  testID={reusable_component_test_ids.multi_select_dropdown_save(dropDownLabel)}
                  accessible={true}
                  accessibilityLabel={reusable_component_test_ids.multi_select_dropdown_save(dropDownLabel)}
                  style={[styles.bottomButton]}
                  onPress={() => {
                    setSavedSelectedItems(selectedItems);
                    setTextInput(selectedItems.map(i => i[dropdownNameLabel]).join(', '));
                    setFilteredData(data);
                    onItemSelect && onItemSelect(selectedItems);
                    setActiveDropdownId(null);
                    onDropDownActive(null);
                    Keyboard.dismiss();
                  }}
                >
                  <View style={styles.iconStyle}>
                    <Text style={styles.bottomButtonText}>Save</Text>
                    <SaveIcon width={iconSizeValue} height={iconSizeValue} style={styles.saveClose} />
                  </View>
                </Pressable>
              </View>
            )}
          </View>
        )}
      </View>
    );
  },
);

export default MultiSelectDropDown;

const styles = StyleSheet.create({
  container: (margin = 8) => ({
    // marginHorizontal: margin,
    marginTop: 4,
  }),
  labelDrpDown:{ color: 'black', fontFamily: FontsFamily.SOFIAPRO },
  iconStyle: { flexDirection: 'row' },
  saveClose: { marginLeft: 4 },
  dropdownLabelStyle: (fontSize) => ({
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.5,
    color: Colors.black,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
  }),
  textInputContainer: (isHighlight, handleDropdown, isDisabled,orientation) => ({
   
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: isHighlight ? Colors.requiredRed : Colors.TXTINPT,
    borderRadius: 8,
minHeight:Platform.OS === 'ios' && 40,
    paddingHorizontal: 4,
    backgroundColor: handleDropdown ? '#fff' : isDisabled ? Colors.gray5 : undefined,
  }),
  inputSearchStyle: (fontSize, handleDropdown, isLabelRequired) => ({
    flex: 1,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    letterSpacing: 0.5,
    backgroundColor: handleDropdown ? '#fff' : undefined,
    textAlignVertical: 'center',
    paddingVertical:10,
    minHeight:40
  }),

  dropdownItem: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 4,
    width: '100%',
    alignSelf: 'center',
    borderRadius: 5,
  },
dropdownWrapper:
  (remainingHeight, openAbove, heightHandlerValues, isLabelRequired, orientation) => {
    const isLandscape = orientation === Varaitions.LANDSCAPE;
    const LANDSCAPE_OFFSET = IS_TABLET ? 500 : 550;
    const LANDSCAPE_MIN   = IS_TABLET ? 500 : 200;  // ⬆ was 160

    const PORTRAIT_OFFSET = IS_TABLET ? 300 : 220;
    const PORTRAIT_MIN    = IS_TABLET ? 100 : 300;  // ⬆ was 260

    const maxHeight = isLandscape
      ? Math.max(remainingHeight - LANDSCAPE_OFFSET, LANDSCAPE_MIN)
      : Math.max(remainingHeight - PORTRAIT_OFFSET, PORTRAIT_MIN);

    return {
      maxHeight,
      borderWidth: 1,
      borderColor: '#ccc',
      borderRadius: 8,
      backgroundColor: '#fff',
      overflow: 'hidden',
      position: 'relative',
    };
  },
  bottomButton: {
    flex: 1,
    marginHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: Colors.gray4
  },

  bottomButtonText: {
    color: 'black',
    fontWeight: '600',
    fontSize: 15,
  },
  dropdownList: {
    flexGrow: 1,
  },

  dropdownItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  checkMark:{ color: 'white', fontSize: 12 },
  bottomFixedContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    paddingVertical: 10,
    alignItems: 'center',
    zIndex: 10,
  },
DescriptionText:{color:Colors.INGRAY, fontSize: 11},
  charLimitWarning: {
    color: Colors.red,
    fontSize: 13,
    marginTop: 2,
    marginLeft: 4,
  },
});
