import React, {useState, useEffect, forwardRef} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {useFontSize} from '../components/FontSizeContext';
import db from '../sqlDatabase/SqliteMainDb';
import {Dropdown} from 'react-native-element-dropdown';
import Colors from './Colors';
import {
  alignProps,
  FontsFamily,
  FontsValues,
  increaseFontSize,
  JustifyContentProps,
} from './Values';
import EquipmentInfoStyles from '../screens/equipment/info/EquipmentInfoStyles';
import {HandleModeChange} from './OrientationChange';
import {Varaitions, WINDOWWIDTH} from './constants';
import CustomSearchDropdown from '../components/CustomSearchDropdown';

const BrowseDropdown = forwardRef(({
  browseData,
  validationError,
  handleDropdownChange,
  onChangeTextUpdate,
   activeDropdownId,
  setActiveDropdownId,
  onDropDownActive,
}, ref) => {
  const {fontSize} = useFontSize();
  const [dropdownData, setDropdownData] = useState([]);
  const [selectedValue, setSelectedValue] = useState({});

  const orientation = HandleModeChange();

  const fetchData = async (browseId) => {
    try {
      const sql = `SELECT * FROM browse WHERE browse_id = ?`;
      const params = [browseId];
      db.transaction(tx => {
        tx.executeSql(
          sql,
          params,
          (_tx, result) => {
            if (result.rows.length > 0) {
              const data = result.rows.item(0);
              const parsedData = JSON.parse(data.browse_details);

              setDropdownData(parsedData);
            } else {
              /* empty */
            }
          },
          (_tx, _error) => {},
        );
      });
    } catch (error) {}
  };

  useEffect(() => {
    if (browseData) {
      fetchData(browseData?.browse);
    }
  }, []);

  const handleChange = value => {
    setSelectedValue(value);
    handleDropdownChange(value);
    onChangeTextUpdate(value.name, browseData);
  };

  const renderItemDrop = (item, index, isSelected) => {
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
          {item?.name}
        </Text>
      </View>
    );
  };

  return (
    // <View style={styles.container}>
    //   <Dropdown
    //     containerStyle={{
    //       // flex: 1,

    //       width:
    //         orientation === Varaitions.LANDSCAPE
    //           ? '50%'
    //           : (WINDOWWIDTH * 63) / 100,
    //       // alignSelf: 'center',
    //     }}
    //     style={styles.dropdown(validationError)}
    //     placeholderStyle={styles.placeholderStyle(fontSize)}
    //     selectedTextStyle={styles.selectedTextStyle(fontSize)}
    //     data={dropdownData}
    //     labelField="name"
    //     valueField="field_id"
    //     value={selectedValue || (browseData.value ? browseData.value : null)}
    //     onChange={handleChange}
    //     renderItem={renderItemDrop}
    //     placeholder={browseData.value ? browseData.value : 'Select an option'}
    //   />
    // </View>

  

  
  
    //           isHighlight={highlightedFields.includes(equipementUI_keys.Equipment_Manufacturer)}

    //           value={manufactureID["manufacturer_name"]}

    //           onItemSelect={(item)=>{
    //             const higlitField = highlightedFields.filter(value => value !== equipementUI_keys.Equipment_Manufacturer);
    //             setHighlightedFields(higlitField);
    //             setManfactureID(item)}
                
    //           }


    
    <CustomSearchDropdown
    ref={ref}
    isLabelRequired={false}
    data={dropdownData}
    dropDownLabel={browseData?.name}
    dropdownIdLabel={"field_id"}
    dropdownNameLabel={"name"}
    isHighlight={validationError}
    isRequired={browseData?.required}
    Value={selectedValue["name"]}
    placeholder={"Select an option"}
    activeDropdownId={activeDropdownId}
    setActiveDropdownId={setActiveDropdownId} 
    onDropDownActive={onDropDownActive}
    onItemSelect={(item)=>{
      setSelectedValue(item);
      onChangeTextUpdate(browseData, item["name"],)
        console.log(item, "Test____")
    }}
    />
    // <></>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  placeholderStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    alignSelf: alignProps.SELFCENTER,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPRO,
    marginHorizontal: 8,
    alignItems: 'center',
    color: Colors.black,
  }),
  selectedTextStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    alignSelf: alignProps.SELFCENTER,
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPRO,
    marginHorizontal: 15,
  }),
  dropdown: dropdownError => ({
    height: 36,
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    borderRadius: 7,
    alignItems: alignProps.ITEMSCENTER,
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
