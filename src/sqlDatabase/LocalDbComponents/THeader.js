import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import React from 'react';
import {SafeAreaView} from 'react-native-safe-area-context';
import Colors from '../../utils/Colors';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  alignProps,
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
  JustifyContentProps,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import {Dropdown} from 'react-native-element-dropdown';
import {dropdownOptions} from '../../utils/constants';
import {useFontSize} from '../../components/FontSizeContext';

const THeader = ({navigation, handleDropdownChange, selectedOption}) => {
  const {fontSize, iconSize} = useFontSize();
  const handleBackPress = () => {
    navigation.goBack();
  };

  const renderItemPartNum = (item, index, isSelected) => {
    return (
      <View key={index} style={styles.valueStyle}>
        <Text style={{textAlign: 'center',color:Colors.black}}>{item?.value}</Text>
      </View>
    );
  };

  return (
    <View style={{width: '100%'}}>
      <View style={{width: '100%'}}>
        <View style={styles.headerContainer}>
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <Icon
              name={Strings.ARROWBACK}
              size={increaseIconSize(IconSizes.LARGE, iconSize)}
              color={Colors.shadow}
            />
          </TouchableOpacity>

          <View style={styles.titleContainer}>
            <Text style={styles.title(fontSize)}>Logs</Text>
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
      </View>
      <View
        style={{
          marginTop: 5,
          width: '100%',
          height: 2,
          backgroundColor: Colors.blue7,
        }}></View>
    </View>
  );
};

export default THeader;

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: 5,
    height: 40,
    backgroundColor: Colors.white,
  },
  backButton: {
    width: 40,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.FLEXSTART,
  },
  titleContainer: {
    left: 0,
    right: 0,
    alignItems: alignProps.ITEMSCENTER,
  },
  title: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontWeight: 'bold',
    color: Colors.black,
  }),
  valueStyle: {
    height: 30,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 5,
    backgroundColor: 'white',
  },
  dropdown: {
    width: '50%',
    borderRadius: 7,
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderBottomWidth: 3,
    borderBottomColor: 'gray',
    alignItems: alignProps.SELFCENTER,
    marginTop: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: alignProps.SELFCENTER,
  },
  placeholderStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    width: 'auto',
    alignItems: alignProps.ITEMSCENTER,
    marginHorizontal: FontsValues.SMALLSEMI,
  }),
  selectedTextStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    width: '100%',
    textAlign: 'center',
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
