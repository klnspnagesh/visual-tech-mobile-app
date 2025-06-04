import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import React from 'react';
import {SafeAreaView} from 'react-native-safe-area-context';
import Colors from '../../utils/Colors';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import {Dropdown} from 'react-native-element-dropdown';
import {dropdownOptions, WINDOWWIDTH} from '../../utils/constants';
import EquipmentInfoStyles from '../../screens/equipment/info/EquipmentInfoStyles';
import {useFontSize} from '../../components/FontSizeContext';
import {HandleModeChange} from '../../utils/OrientationChange';

const THeader = ({navigation, handleDropdownChange, selectedOption}) => {
  const {fontSize, iconSize} = useFontSize();
  const handleBackPress = () => {
    navigation.goBack();
  };
  let orientation = HandleModeChange();

  const renderItemPartNum = (item, index, isSelected) => {
    return (
      <View
        key={index}
        style={EquipmentInfoStyles.browsedropdownItem(orientation)}>
        <Text
          style={
            isSelected
              ? EquipmentInfoStyles.selectedItemText(fontSize)
              : EquipmentInfoStyles.itemText(fontSize)
          }>
          {item.value}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={{width: '100%'}}>
      <View style={{width: '100%', padding: 10}}>
        <View style={styles.headerContainer}>
          {/* Back Icon (Start) */}
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <Icon
              name={Strings.ARROWBACK}
              size={increaseIconSize(IconSizes.LARGE, iconSize)}
              color={Colors.shadow}
            />
          </TouchableOpacity>

          {/* Centered Title */}
          <View style={styles.titleContainer}>
            <Text style={styles.title(fontSize)}>Logs</Text>
          </View>

          {/* Dropdown (End) */}
          <Dropdown
            style={styles.dropdown}
            placeholderStyle={styles.placeholderStyle(fontSize)}
            selectedTextStyle={styles.selectedTextStyle(fontSize)}
            inputSearchStyle={styles.inputSearchStyle(fontSize)}
            labelField={'value'}
            valueField={'key'}
            iconStyle={styles.iconStyle}
            data={dropdownOptions}
            value={selectedOption}
            maxHeight={180}
            placeholder={'Select an Option'}
            onChange={handleDropdownChange}
            renderItem={renderItemPartNum}
          />
        </View>
      </View>
      <View style={{borderBottomColor: Colors.blue7, borderBottomWidth: 2}}>
        {/* <Text>hi</Text> */}
      </View>
    </SafeAreaView>
  );
};

export default THeader;

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // paddingHorizontal: 5,
    height: 25,
    // width: '100%',
    backgroundColor: Colors.white,
  },
  backButton: {
    width: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  titleContainer: {
    // position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    // zIndex: -1, // Ensures it doesn’t block touches to back/dropdown
  },
  title: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontWeight: 'bold',
    color: Colors.black,
  }),
  dropdown: {
    height: 30,
    width: '50%',
    borderRadius: 7,
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
  },
  placeholderStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginHorizontal: FontsValues.SMALLSEMI,
  }),
  selectedTextStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginHorizontal: FontsValues.SMALLSEMI,
  }),
  inputSearchStyle: fontSize => ({
    height: 40,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
  }),
  iconStyle: {
    width: 30,
    height: 30,
    marginRight: 5,
  },
});
