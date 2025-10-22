import React, { useState, useRef, forwardRef, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  StyleSheet,
  Keyboard,
  TouchableOpacity,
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
    },
    ref,
  ) => {
    const { fontSize, iconSize } = useFontSize();
    const textInputRef = useRef(null);
    const { height } = useWindowDimensions();
    const handleDropdown = activeDropdownId === dropDownLabel;
 
    const [textInput, setTextInput] = useState('');
    const [filteredData, setFilteredData] = useState(data);
    const [allowKeyboard, setAllowKeyboard] = useState(false);
    const [componentHeight, setComponentHeight] = useState(0);
    const [selectedItems, setSelectedItems] = useState([]); // ✅ multiple selected items
 
    // useEffect(() => {
    //   if (value && Array.isArray(value)) {
    //     setSelectedItems(value);
    //     setTextInput(value?.map((v) => v[dropdownNameLabel]).join(', '));
    //   } else {
    //     setTextInput('');
    //   }
    //   setFilteredData(data);
    // }, [value, data]);

      const iconSizeValue = increaseIconSize(20, iconSize);
    useEffect(() => {
  if (value && Array.isArray(value)) {
    setSelectedItems(value);
    setTextInput(value.map((v) => v[dropdownNameLabel]).join(', '));
  } else {
    setSelectedItems([]);   // ✅ fallback to empty array
    setTextInput('');
  }
  setFilteredData(data || []);
}, [value, data]);

 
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
      setTextInput(text);
      const filtered = data.filter((item) =>
        item[dropdownNameLabel].toLowerCase().includes(text.toLowerCase()),
      );
      setFilteredData(filtered);
    };
 
    // ✅ toggle multi-select
    // const toggleSelectHandler = (item) => {
    //   setSelectedItems((prev) => {
    //     const exists = prev.some(
    //       (i) => i[dropdownIdLabel] === item[dropdownIdLabel],
    //     );
    //     let updated;
    //     if (exists) {
    //       updated = prev.filter(
    //         (i) => i[dropdownIdLabel] !== item[dropdownIdLabel],
    //       );
    //     } else {
    //       updated = [...prev, item];
    //     }
    //     setTextInput(updated?.map((i) => i[dropdownNameLabel]).join(', '));
    //     onItemSelect && onItemSelect(updated); // send back full list
    //     return updated;
    //   });
    // };

    const toggleSelectHandler = (item) => {
  setSelectedItems(prev => {
    const safePrev = Array.isArray(prev) ? prev : [];
    const exists = safePrev.some(i => i[dropdownIdLabel] === item[dropdownIdLabel]);
    const updated = exists 
      ? safePrev.filter(i => i[dropdownIdLabel] !== item[dropdownIdLabel])
      : [...safePrev, item];
    
    setTextInput(updated.map(i => i[dropdownNameLabel]).join(', '));
    onItemSelect && onItemSelect(updated);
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
      if (!allowKeyboard) {
        Keyboard.dismiss();
        setAllowKeyboard(true);
      }
    };
 
    const handleFocus = () => {
      if (textInputRef?.current) {
        textInputRef.current?.focus();
      }
    };
 
    return (
      <View
        style={[
          styles.container(dropdownMargin),
          !isLabelRequired && { width: '100%', alignSelf: 'center' },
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
          style={styles.textInputContainer(isHighlight, handleDropdown, isDisabled)}
          onPress={dropDownHandler}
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
            onBlur={() => {
              setActiveDropdownId(null);
              onDropDownActive(null);
            }}
            pointerEvents="box-none"
            showSoftInputOnFocus={allowKeyboard}
            editable={allowKeyboard}
          />
          <Pressable
            onPress={dropDownHandler}
            disabled={activeDropdownId !== dropDownLabel}
            style={{ marginRight: 10 }}
          >
            <Icon
              name={handleDropdown ? Strings.ARROWUP : Strings.ARROWDOWN}
              color={Colors.black2}
              size={increaseFontSize(IconSizes.VERYSMALL, iconSize)}
            />
          </Pressable>
        </Pressable>
 {handleDropdown && (
  <View
    style={styles.dropdownWrapper(
      remainingHeight,
      openAbove,
      heightHandlerValues,
      isLabelRequired,
    )}
  >
    <FlatList
      data={textInput ? filteredData : data}
      renderItem={({ item }) => {
        // const isChecked = selectedItems?.some(
        //   (i) => i[dropdownIdLabel] === item[dropdownIdLabel],
        // );

        const isChecked = Array.isArray(selectedItems)
          ? selectedItems.some(i => i[dropdownIdLabel] === item[dropdownIdLabel])
          : false;
        return (
          <TouchableOpacity
            style={[
              styles.dropdownItem,
              { flexDirection: 'row', alignItems: 'center' },
            ]}
            onPress={() => toggleSelectHandler(item)}
          >
            {/* ✅ Checkbox */}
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
                <Text style={{ color: 'white', fontSize: 12 }}>✓</Text>
              )}
            </View>

            {/* ✅ Code + Description */}
            <View style={{ flexDirection: 'column' }}>
              <Text style={{ color:'black',fontFamily:FontsFamily.SOFIAPRO }}>
                {item[dropdownNameLabel]}
              </Text>
              {item?.manufacturer_description && (
                <Text style={{ color: '#555' }}>
                  {item?.manufacturer_description}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        );
      }}
      keyExtractor={(item) => item[dropdownIdLabel]?.toString()}
      contentContainerStyle={{ flexGrow: 1, paddingBottom: 60 }} // 👈 extra bottom space
      nestedScrollEnabled={false}
      style={styles.dropdownList}
      maxToRenderPerBatch={20}
      keyboardShouldPersistTaps="handled"
      ListEmptyComponent={() => EmptyListComponent(filteredData, textInput)}
    />

    {/* ✅ This will stay fixed at the end (bottom) of the dropdown */}
            <View style={styles.bottomFixedContainer}>
              <TouchableOpacity
                style={[styles.bottomButton]}
                onPress={() => {
                  setSelectedItems(value || []);
                  setTextInput(
                    (Array.isArray(value) ? value : [])
                      .map(v => v[dropdownNameLabel])
                      .join(', ')
                  );
                  setActiveDropdownId(null);
                  onDropDownActive(null);
                }}
              >
                <View style={{ flexDirection: 'row' }}>
                  <Text style={styles.bottomButtonText}>Cancel</Text>
                  <CloseMainIcon width={iconSizeValue} height={iconSizeValue} style={{marginLeft:4,marginTop:2}} />
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.bottomButton]}
                onPress={() => {
                  onItemSelect && onItemSelect(selectedItems);
                  setActiveDropdownId(null);
                  onDropDownActive(null);
                }}
              >
                <View style={{ flexDirection: 'row' }}>
                  <Text style={styles.bottomButtonText}>Save</Text>
                  <SaveIcon width={iconSizeValue} height={iconSizeValue} style={{marginLeft:4,marginTop:2}} />
                </View>
              </TouchableOpacity>
            </View>
  </View>
)}
      </View>
    );
  },
);
 
export default MultiSelectDropDown;
 
const styles = StyleSheet.create({
  container: (margin = 8) => ({
    marginHorizontal: margin,
    marginTop: 4,
  }),
  dropdownLabelStyle: (fontSize) => ({
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.5,
    color: Colors.black,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
  }),
  textInputContainer: (isHighlight, handleDropdown, isDisabled) => ({
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: isHighlight ? Colors.requiredRed : Colors.TXTINPT,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: handleDropdown ? '#fff' : isDisabled ? Colors.gray5 : undefined,
  }),
  inputSearchStyle: (fontSize, handleDropdown, isLabelRequired) => ({
    height: 36,
    flex: 1,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    letterSpacing: 0.5,
    backgroundColor: handleDropdown ? '#fff' : undefined,
    textAlignVertical: 'center',
    paddingVertical: Platform.OS === 'ios' ? 6 : 2,
  }),
  dropdownContainer: (
    screenHeight,
    openAbove,
    heightHandlerValues,
    isLabelRequired,
  ) => {
    const calulatedHeight = openAbove
      ? isLabelRequired
        ? screenHeight - 200
        : heightHandlerValues?.spaceAbove - 120 ?? screenHeight - 200
      : isLabelRequired
      ? screenHeight - 150
      : heightHandlerValues?.spaceBelow - 130 ?? screenHeight - 120;
    return {
      maxHeight: calulatedHeight,
      position: 'absolute',
      top: openAbove ? 'auto' : '100%',
      bottom: openAbove ? '100%' : 'auto',
      overflow: 'scroll',
      left: 0,
      right: 0,
      zIndex: 999,
      backgroundColor: '#fff',
      borderRadius: 8,
      marginTop: openAbove ? 0 : 4,
      marginBottom: openAbove ? 44 : 0,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      elevation: 5,
    };
  },
  dropdownItem: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 4,
    width: '100%',
    alignSelf: 'center',
    borderRadius: 5,
  },
   dropdownWrapper:
    (remainingHeight, openAbove, heightHandlerValues, isLabelRequired) => ({
    //   maxHeight: remainingHeight || 300,
     maxHeight: remainingHeight-220 || 300,
      borderWidth: 1,
      borderColor: '#ccc',
      borderRadius: 8,
      backgroundColor: '#fff',
      overflow: 'hidden',
      position: 'relative',
    }),
  bottomButton: {
    flex: 1,
    marginHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    alignItems: 'center',
    borderWidth:1,
    borderBottomWidth:3,
    borderColor:Colors.gray4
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

  bottomFixedContainer: {
    flexDirection:'row',
    justifyContent:'center',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    paddingVertical: 10,
    alignItems: 'center',
    zIndex: 10,
  },

  bottomText: {
    color: 'black',
    fontWeight: 'bold',
  },
});
 