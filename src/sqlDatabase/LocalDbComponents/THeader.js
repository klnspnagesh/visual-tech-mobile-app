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
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import {Dropdown} from 'react-native-element-dropdown';
import {dropdownOptions, equipementUI_keys} from '../../utils/constants';
import EquipmentInfoStyles from '../../screens/equipment/info/EquipmentInfoStyles';

const THeader = ({navigation, handleDropdownChange, selectedOption}) => {
  const handleBackPress = () => {
    navigation.goBack();
  };

  React.useEffect(() => {}, []);

  const renderItemPartNum = (item, index, isSelected) => {
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem}>
        <Text
          style={
            isSelected
              ? EquipmentInfoStyles.selectedItemText
              : EquipmentInfoStyles.itemText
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
              size={IconSizes.SMALL}
              style={styles.iconSize}
              color={Colors.shadow}
            />
          </TouchableOpacity>
          <Text style={styles.title}>Transactions</Text>
        </View>
        <Dropdown
          style={styles.dropdown}
          placeholderStyle={styles.placeholderStyle}
          selectedTextStyle={styles.selectedTextStyle}
          inputSearchStyle={styles.inputSearchStyle}
          labelField={equipementUI_keys.EquipDropdownlabel}
          valueField={equipementUI_keys.EquipDropdownvalue}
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
    padding: 10,
    backgroundColor: Colors.white,
    elevation: 5,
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
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.black,
  },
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
    width: '50%',
  },
  placeholderStyle: {
    fontSize: FontsValues.SMALL,
    alignSelf: alignProps.SELFCENTER,
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginHorizontal: FontsValues.SMALLSEMI,
  },
  selectedTextStyle: {
    fontSize: FontsValues.SMALL,
    alignSelf: alignProps.SELFCENTER,
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginHorizontal: FontsValues.SMALLSEMI,
  },
  inputSearchStyle: {
    height: 40,
    fontSize: FontsValues.SEMIMEDIUM,
  },
  iconStyle: {
    width: 30,
    height: 30,
    marginRight: 5,
  },
});
