import React, {useState, useEffect} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {useFontSize} from '../components/FontSizeContext';
import db from '../sqlDatabase/SqliteMainDb';
import {Dropdown} from 'react-native-element-dropdown';
import Colors from './Colors';
import {alignProps, FontsFamily, FontsValues, increaseFontSize} from './Values';
import EquipmentInfoStyles from '../screens/equipment/info/EquipmentInfoStyles';

const BrowseDropdown = ({
  browseData,
  validationError,
  handleDropdownChange,
  onChangeTextUpdate,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [dropdownData, setDropdownData] = useState([]);
  const [selectedValue, setSelectedValue] = useState(null);

  const fetchData = async () => {
    try {
      const sql = `SELECT * FROM browse`;
      const params = [];
      db.transaction(tx => {
        tx.executeSql(
          sql,
          params,
          (tx, result) => {
            if (result.rows.length > 0) {
              const data = result.rows.item(0);

              const parsedData = JSON.parse(data.browse_details);

              setDropdownData(parsedData);
            } else {
              console.log('No data found');
            }
          },
          (tx, error) => {
            console.error('Error executing SQL:', error);
          },
        );
      });
    } catch (error) {
      console.error('Error fetching data from local DB:', error);
    }
  };

  useEffect(() => {
    if (browseData) {
      fetchData();
    }
  }, []);

  const handleChange = value => {
    setSelectedValue(value);
    handleDropdownChange(value);
    onChangeTextUpdate(value.name, browseData);
  };

  const renderItemDrop = (item, index, isSelected) => {
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem}>
        <Text
          style={
            isSelected
              ? EquipmentInfoStyles.selectedItemText(fontSize)
              : EquipmentInfoStyles.itemText(fontSize)
          }>
          {item?.name}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Dropdown
        style={styles.dropdown(validationError)}
        placeholderStyle={styles.placeholderStyle(fontSize)}
        selectedTextStyle={styles.selectedTextStyle(fontSize)}
        data={dropdownData}
        labelField="name"
        valueField="field_id"
        value={selectedValue || (browseData.value ? browseData.value : null)}
        onChange={handleChange}
        renderItem={renderItemDrop}
        placeholder={browseData.value ? browseData.value : 'Select an option'}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  placeholderStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    alignSelf: alignProps.SELFCENTER,
    // color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPRO,
    marginHorizontal: 8,
  }),
  selectedText: {
    fontSize: 16,
    marginTop: 10,
    color: '#333',
  },
  selectedTextStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    alignSelf: 'center',
    color: 'black',
    letterSpacing: 0.5,
    fontFamily: 'SofiaPro',
    marginHorizontal: 15,
  }),
  dropdown: dropdownError => ({
    height: 36,
    flex: 1,
    justifyContent: 'center',
    borderRadius: 7,
    alignItems: 'center',
    marginTop: 5,
    borderWidth: 1,
    width: '100%',
    borderColor: dropdownError ? Colors.requiredRed : Colors.TXTINPT,
  }),
  iconStyle: {
    width: 23,
    height: 23,
    marginRight: 10,
  },
});

export default BrowseDropdown;
