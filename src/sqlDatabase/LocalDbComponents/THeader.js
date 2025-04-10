import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import React from 'react';
import {SafeAreaView} from 'react-native-safe-area-context';
import Colors from '../../utils/Colors';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import {Dropdown} from 'react-native-element-dropdown';
import {dropdownOptions} from '../../utils/constants';
import EquipmentInfoStyles from '../../screens/equipment/info/EquipmentInfoStyles';
import {useFontSize} from '../../components/FontSizeContext';
import {HandleModeChange} from '../../utils/OrientationChange';

const THeader = ({navigation, handleDropdownChange, selectedOption}) => {
  const {fontSize, iconSize} = useFontSize();
  const handleBackPress = () => {
    navigation.goBack();
  };
  let orientation = HandleModeChange();
  React.useEffect(() => {}, []);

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
    <SafeAreaView>
      <View style={styles.headerContainer}>
        <View style={styles.subView}>
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <Icon
              name={Strings.ARROWBACK}
              size={increaseIconSize(IconSizes.SMALL, iconSize)}
              style={styles.iconSize}
              color={Colors.shadow}
            />
          </TouchableOpacity>
          <Text style={styles.title(fontSize)}>Transactions</Text>
        </View>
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
    </SafeAreaView>
  );
};

export default THeader;

const styles = StyleSheet.create({
  headerContainer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    justifyContent: 'space-between',
  },
  subView: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 10,
  },
  buttonText: {
    fontSize: 16,
    color: 'white',
  },
  title: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontWeight: 'bold',
    color: Colors.black,
  }),
  dropdownContainer: {
    width: 300,
  },
  dropdown: {
    height: 40,
    justifyContent: JustifyContentProps.FLEXSTART,
    borderRadius: 7,
    alignItems: alignProps.ITEMSCENTER,
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    width: '55%',
  },
  placeholderStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    alignSelf: alignProps.SELFCENTER,
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginHorizontal: FontsValues.SMALLSEMI,
  }),
  selectedTextStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    alignSelf: alignProps.SELFCENTER,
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
