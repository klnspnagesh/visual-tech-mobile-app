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
import {theme} from '../theme';

import { useFontSize } from './FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../utils/Strings';
import CloseMainIcon from '../assets/Images/CloseMain.svg';
import SaveIcon from '../assets/Images/save.svg';
import { HandleModeChange } from '../utils/OrientationChange';
import { Varaitions } from '../utils/constants';
import { Dimensions } from 'react-native';
import { reusable_component_test_ids } from '../utils/AutomationTestId';
import DynamicButton from './DynamicButton';
import EmptyListView from './molecules/EmptyListView';
import DynamicButtonGroup from './molecules/DynamicButtonGroup';

const { width, height: screenHeight } = Dimensions.get('screen');
const IS_TABLET = Math.min(width, screenHeight) >= 768; // iPads & Android tablets
const EmptyListComponent = (filteredData, textInput) => {
  if (filteredData?.length === 0 && textInput?.length > 0) {
    return <EmptyListView message={Strings.NO_MATCH_FOUND} />;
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
      // Inside another scroll view (e.g. a sheet), let the list scroll within its
      // own height so every item can be reached (Android needs this). Off by default.
      nestedScroll = false,
      // Extra style for the open list (e.g. a gap below the input). Off by default.
      listStyle,
    },
    ref,
  ) => {
    const { fontSize } = useFontSize();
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
    const iconSizeValue = 20;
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
            // An item without a name doesn't match (and doesn't crash the search).
            searchTerms.some(term => String(item?.[dropdownNameLabel] ?? '').toLowerCase().includes(term))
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

    // The parent is told outside the state update: calling its setState from
    // inside setSelectedItems' updater made React warn ("Cannot update a
    // component while rendering a different component").
    const toggleSelectHandler = (item) => {
      const exists = selectedItems.some(i => i[dropdownIdLabel] === item[dropdownIdLabel]);
      const updated = exists
        ? selectedItems.filter(i => i[dropdownIdLabel] !== item[dropdownIdLabel])
        : [...selectedItems, item];

      setSelectedItems(updated);
      setTextInput(updated.map(i => i[dropdownNameLabel]).join(', '));
      onPendingSelectionChange?.(updated);
      if (hideActions) {
        setSavedSelectedItems(updated);
        onItemSelect && onItemSelect(updated);
      }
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

    // Bail out after the hooks above have run: an early return before them
    // changes the hook order when preferancesVisibilty flips.
    if (!preferancesVisibilty) {
      return null;
    }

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
            testID={reusable_component_test_ids.multi_select_dropdown_input(dropDownLabel)}
            accessible={true}
            accessibilityLabel={reusable_component_test_ids.multi_select_dropdown_input(dropDownLabel)}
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
          <View
          style={[
            styles.dropdownWrapper(
              remainingHeight,
              openAbove,
              heightHandlerValues,
              isLabelRequired,
              orientation,
            ),
            listStyle,
          ]}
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
                        <Text allowFontScaling={false} style={styles.checkMark}>✓</Text>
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
              contentContainerStyle={{ flexGrow: 1, paddingBottom: 8 }}
              nestedScrollEnabled={nestedScroll}
              style={styles.dropdownList}
              maxToRenderPerBatch={20}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={() => EmptyListComponent(filteredData, textInput)}
            />

            {!hideActions && (
              <DynamicButtonGroup style={styles.bottomFixedContainer}>
                <DynamicButton
                  testID={reusable_component_test_ids.multi_select_dropdown_cancel(dropDownLabel)}
                  title={Strings.CANCEL}
                  Icon={CloseMainIcon}
                  btnSizeValue={iconSizeValue}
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
                />

                <DynamicButton
                  testID={reusable_component_test_ids.multi_select_dropdown_save(dropDownLabel)}
                  title={Strings.SAVE}
                  Icon={SaveIcon}
                  btnSizeValue={iconSizeValue}
                  onPress={() => {
                    setSavedSelectedItems(selectedItems);
                    setTextInput(selectedItems.map(i => i[dropdownNameLabel]).join(', '));
                    setFilteredData(data);
                    onItemSelect && onItemSelect(selectedItems);
                    setActiveDropdownId(null);
                    onDropDownActive(null);
                    Keyboard.dismiss();
                  }}
                />
              </DynamicButtonGroup>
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
  labelDrpDown:{ color: 'black', fontFamily: theme.fontFamily.regular },
  dropdownLabelStyle: (fontSize) => ({
    fontFamily: theme.fontFamily.regular,
    letterSpacing: 0.5,
    color: Colors.black,
    fontSize: theme.fontSize.base,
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
    fontSize: theme.fontSize.sm,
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
  dropdownList: {
    flexGrow: 1,
  },

  dropdownItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  checkMark:{ color: 'white', fontSize: theme.fontSize.xs },

  bottomFixedContainer: {
    backgroundColor: 'white',
    padding: 10,
    zIndex: 10,
  },
DescriptionText:{color:Colors.INGRAY, fontSize: theme.fontSize.px11},
  charLimitWarning: {
    color: Colors.red,
    fontSize: theme.fontSize.px13,
    marginTop: 2,
    marginLeft: 4,
  },
});
