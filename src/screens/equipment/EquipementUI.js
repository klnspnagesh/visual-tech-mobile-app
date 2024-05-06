import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Image,
  StyleSheet,
  FlatList,
} from 'react-native';
import React, {useState} from 'react';
import EquipmentInfoStyles from './info/EquipmentInfoStyles';
import moment from 'moment';
import {
  FilterDate,
  equipRequiredFields,
  equipementUI_keys,
  equipement_type,
  manufacture_type,
} from '../../utils/constants';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import {equipAdditionalFieldFun} from '../../services/EquipmentServices';
import EquipmentUiStyles from './EquipmentUiStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {Dropdown} from 'react-native-element-dropdown';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {useFontSize} from '../../components/FontSizeContext';
import CommonEquipObj from './CommonEquipObj';

const EquipementUI = ({
  data,
  params,
  parametersFun,
  highlightedFields,
  setHighlightedFields,
  emptyRequiredFields,
  setEmptyRequiredFields,
  editable,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [getData, setGetData] = React.useState({});
  const equipObject = React.useMemo(() => {
    if (data?.equipObj) {
      const Obj = CommonEquipObj(data?.equipObj);
      setGetData(data?.equipObj);
      return Obj;
    } else {
      setGetData({});
      return {};
    }
  }, [data?.equipObj]);
  const waran_date =
    equipObject?.warranty_date &&
    moment(equipObject?.warranty_date).format('YYYY-MM-DD');
  const paramsObj = params;
  const [EWDate, setEWDate] = React.useState(waran_date || '');
  const [isDatePickerVisibleEW, setDatePickerVisibilityEW] = useState(false);
  const [equipID, setEquipID] = useState(
    params?.type !== 'Add' ? equipObject?.equipment_id : 0,
  );
  const [equipLoc, setEquipLoc] = useState(equipObject?.location || '');
  const [equipModel, setEquipModel] = useState(equipObject?.model_number || '');
  const [equipSeqNo, setEquipSeqNo] = useState(
    equipObject?.serial_number || '',
  );
  const [addtionalFields, setAdditionalFields] = useState([]);
  const [equipNote, setEquipNote] = useState(equipObject?.note || '');
  const [InfoViewExpanded, setInfoViewExpanded] = React.useState(true);
  const [AddfieldsExpanded, setAddfieldsExpanded] = React.useState(true);

  const getEquipType = value => {
    return equipement_type.find(item => item.value === value);
  };

  const getManufType = key => {
    return manufacture_type.find(item => item.key === key);
  };
  const [equipType, setEquipType] = useState(
    equipObject?.name ? getEquipType(equipObject?.name) : {},
  );
  const [manufactureID, setManfactureID] = useState(
    equipObject?.manufacturer_id
      ? getManufType(equipObject?.manufacturer_id)
      : {},
  );
  const showDatePickerEW = () => {
    setDatePickerVisibilityEW(true);
  };
  const handleDropdownChange = value => {
    const higlitField = highlightedFields.filter(
      it => it !== equipementUI_keys.Equipment_Type,
    );
    setHighlightedFields(higlitField);
    setEquipType(value);
  };

  const handleConfirmEndofWarnty = date => {
    let FDate = moment(date).format(FilterDate);
    setEWDate(FDate);
    hideDatePickerEW();
  };

  const hideDatePickerEW = () => {
    setDatePickerVisibilityEW(false);
  };

  const funExpand = item => {
    switch (item) {
      case 'INFOVIEW':
        setInfoViewExpanded(!InfoViewExpanded);
        break;
      case 'ADDFIELDSVIEW':
        setAddfieldsExpanded(!AddfieldsExpanded);
        break;

      default:
        break;
    }
  };

  const setInputObject = React.useCallback(() => {
    if (paramsObj !== undefined) {
      const {custNo} = paramsObj;
      const inpObj = {
        equipment_id: equipObject?.equipment_id || 0,
        customer_id: custNo !== undefined ? custNo : equipObject?.customer_id,
        equipment_type: equipType?.key || 0,
        location: equipLoc,
        manufacturer_id: manufactureID.key || 0,
        model_number: equipModel,
        note: equipNote,
        sequence_id: 0,
        serial_number: equipSeqNo,
        installed_date: EWDate,
        warranty_date: EWDate,
        active: 1,
        unit_reference: '1',
        equipmentAdditionalField: addtionalFields,
      };

      parametersFun(inpObj);
    }
  }, [
    EWDate,
    addtionalFields,
    equipLoc,
    equipModel,
    equipNote,
    equipObject?.customer_id,
    equipObject?.equipment_id,
    equipSeqNo,
    equipType?.key,
    manufactureID.key,
    parametersFun,
    paramsObj,
  ]);

  React.useEffect(() => {
    setInputObject();
  }, [setInputObject]);

  const getAdditionalFieldsFun = React.useCallback(async () => {
    const res = await equipAdditionalFieldFun();
    if (Object.keys(getData)?.length === 0) {
      try {
        const filteredRes = res.filter(item => item.name.length > 0);
        console.log(filteredRes, 'filteredRes1');
        setAdditionalFields(filteredRes);
      } catch (error) {}
    } else {
      res.forEach(field => {
        const fieldNumber = field.field_id;
        const key = `extra_field_${fieldNumber}`;
        if (key in getData) {
          field.value = getData[key] || '';
        }
      });

      const filteredRes = res.filter(item => item.name.length > 0);
      console.log(filteredRes, 'filteredRes2');
      setAdditionalFields(filteredRes);
    }
  }, [getData]);

  React.useEffect(() => {
    getAdditionalFieldsFun();
  }, [getAdditionalFieldsFun]);

  const onChangeTextHandler = (text, item) => {
    setAdditionalFields(prevValues => {
      const updatedFields = prevValues.map(field => {
        if (field.field_id === item?.field_id) {
          return {
            ...field,
            value: text,
          };
        }
        return field;
      });
      const higlitField = emptyRequiredFields.filter(it => it !== item?.name);

      setEmptyRequiredFields(higlitField);
      return updatedFields;
    });
  };

  const renderItemPartNum = (item, index, isSelected) => {
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem}>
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

  const renderItemFun = ({item, index}) => {
    console.log(item, 'itemitemietm');
    return (
      <View style={styles.addItemViewStyle}>
        <Text style={styles.addItemTextStyle(fontSize)}>
          {item?.name}
          {item?.required && (
            <Text style={EquipmentUiStyles.requiredStyles(fontSize)}> *</Text>
          )}
        </Text>
        <TextInput
          style={styles.addInputStyle(
            emptyRequiredFields,
            item?.name,
            fontSize,
          )}
          placeholder={equipementUI_keys.AdditionalField_Placeholder}
          value={item?.value}
          onChangeText={text => onChangeTextHandler(text, item)}
        />
      </View>
    );
  };

  const renderManufactureitem = (item, index, isSelected) => {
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
    <View style={EquipmentInfoStyles.container}>
      {console.log(addtionalFields, 'addtionalFields')}
      <ScrollView>
        <View pointerEvents={editable === false ? 'none' : 'auto'}>
          <TouchableOpacity onPress={() => funExpand('INFOVIEW')}>
            <View style={styles.addViewStyle}>
              <Image
                source={require('../../assets/Images/Desk_alt_fill.png')}
                style={styles.addImageStyle(iconSize)}
              />
              <Text style={styles.addTextStyles(fontSize)}>Info</Text>
            </View>
          </TouchableOpacity>
          {InfoViewExpanded === true && (
            <View>
              <View>
                <View style={EquipmentUiStyles.EquipView}>
                  <View>
                    <Text style={EquipmentUiStyles.headingText(fontSize)}>
                      {equipementUI_keys.Equipment_ID}
                      <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                        {' '}
                        *
                      </Text>
                    </Text>
                  </View>

                  <View style={EquipmentUiStyles.custnameInputView()}>
                    <View style={EquipmentUiStyles.textinputIcon}>
                      <TextInput
                        style={EquipmentUiStyles.eqptIdView(fontSize)}
                        editable={false}
                        placeholder={equipementUI_keys.EquipID_Placeholder}
                        value={String(equipID)}
                        onChangeText={text => setEquipID(text)}
                      />
                    </View>
                  </View>
                </View>
              </View>

              <View>
                <View style={EquipmentUiStyles.EquipView}>
                  <View>
                    <Text style={EquipmentUiStyles.headingText(fontSize)}>
                      {equipementUI_keys.Equipment_Type}:
                      <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                        {' '}
                        *
                      </Text>
                    </Text>
                  </View>
                  <TouchableOpacity>
                    <Dropdown
                      style={styles.dropdown(
                        highlightedFields,
                        equipementUI_keys.Equipment_Type,
                      )}
                      placeholderStyle={styles.placeholderStyle}
                      selectedTextStyle={styles.selectedTextStyle}
                      labelField={equipementUI_keys.EquipDropdownlabel}
                      valueField={equipementUI_keys.EquipDropdownvalue}
                      iconStyle={styles.iconStyle}
                      data={equipement_type}
                      value={equipType}
                      maxHeight={180}
                      placeholder={'Select type'}
                      onChange={handleDropdownChange}
                      renderItem={renderItemPartNum}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <View>
                <View style={EquipmentUiStyles.EquipView}>
                  <View>
                    <Text style={EquipmentUiStyles.headingText(fontSize)}>
                      {equipementUI_keys.Equipment_Loacation}:
                      <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                        {' '}
                        *
                      </Text>
                    </Text>
                  </View>
                  <TouchableOpacity>
                    <View
                      style={EquipmentUiStyles.custnameInputView(
                        highlightedFields,
                        equipementUI_keys.Equipment_Loacation,
                      )}>
                      <View style={EquipmentUiStyles.textinputIcon}>
                        <TextInput
                          style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                          placeholder={
                            equipementUI_keys.EquipLocation_Placeholder
                          }
                          value={equipLoc}
                          onChangeText={text => {
                            const higlitField = highlightedFields.filter(
                              item =>
                                item !== equipementUI_keys.Equipment_Loacation,
                            );
                            setHighlightedFields(higlitField);
                            setEquipLoc(text);
                          }}
                        />
                      </View>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              <View>
                <View style={EquipmentUiStyles.EquipView}>
                  <View>
                    <Text style={EquipmentUiStyles.headingText(fontSize)}>
                      {equipementUI_keys.Equipment_Manufacturer}:
                      <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                        {' '}
                        *
                      </Text>
                    </Text>
                  </View>
                  <TouchableOpacity>
                    <Dropdown
                      style={styles.dropdown(
                        highlightedFields,
                        equipementUI_keys.Equipment_Manufacturer,
                      )}
                      placeholderStyle={styles.placeholderStyle}
                      selectedTextStyle={styles.selectedTextStyle}
                      iconStyle={styles.iconStyle}
                      data={manufacture_type}
                      maxHeight={180}
                      labelField={equipementUI_keys.EquipDropdownlabel}
                      valueField={equipementUI_keys.EquipDropdownvalue}
                      value={manufactureID}
                      placeholder={
                        manufacture_type.find(
                          type => type.key === equipObject?.manufacturer_id,
                        )?.value || equipementUI_keys.Manufacturer_Placeholder
                      }
                      onChange={item => {
                        const higlitField = highlightedFields.filter(
                          it => it !== equipementUI_keys.Equipment_Manufacturer,
                        );
                        setHighlightedFields(higlitField);
                        setManfactureID(item);
                      }}
                      renderItem={renderManufactureitem}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <View>
                <View style={EquipmentUiStyles.EquipView}>
                  <View>
                    <Text style={EquipmentUiStyles.headingText(fontSize)}>
                      {equipementUI_keys.Model_Number}:
                      <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                        {' '}
                        *
                      </Text>
                    </Text>
                  </View>
                  <View
                    style={EquipmentUiStyles.custnameInputView(
                      highlightedFields,
                      equipementUI_keys.Model_Number,
                    )}>
                    <View style={EquipmentUiStyles.textinputIcon}>
                      <TextInput
                        style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                        placeholder={equipementUI_keys.ModelNumber_Placeholder}
                        value={String(equipModel)}
                        onChangeText={text => {
                          const higlitField = highlightedFields.filter(
                            it => it !== equipementUI_keys.Model_Number,
                          );
                          setHighlightedFields(higlitField);
                          setEquipModel(text);
                        }}
                      />
                    </View>
                  </View>
                </View>
              </View>

              <View>
                <View style={EquipmentUiStyles.EquipView}>
                  <View>
                    <Text style={EquipmentUiStyles.headingText(fontSize)}>
                      {equipementUI_keys.Serial_Number}:
                      <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                        {' '}
                        *
                      </Text>
                    </Text>
                  </View>
                  <View
                    style={EquipmentUiStyles.custnameInputView(
                      highlightedFields,
                      equipementUI_keys.Serial_Number,
                    )}>
                    <View style={EquipmentUiStyles.textinputIcon}>
                      <TextInput
                        style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                        placeholder={equipementUI_keys.SerialNumber_Placeholder}
                        value={String(equipSeqNo)}
                        onChangeText={text => {
                          const higlitField = highlightedFields.filter(
                            it => it !== equipementUI_keys.Serial_Number,
                          );
                          setHighlightedFields(higlitField);
                          setEquipSeqNo(text);
                        }}
                      />
                    </View>
                  </View>
                </View>
              </View>

              {/* <View>
            <View style={EquipmentUiStyles.EquipView}>
              <View>
                <Text style={EquipmentUiStyles.headingText(fontSize)}>
                  {equipementUI_keys.Warranty_Date}:
                  <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                    {' '}
                    *
                  </Text>
                </Text>
              </View>
              <TouchableOpacity onPress={showDatePickerEW}>
                <View
                  style={EquipmentUiStyles.custnameInputView(
                    highlightedFields,
                    equipementUI_keys.Warranty_Date,
                  )}>
                  <View style={EquipmentUiStyles.textinputIcon}>
                    <TextInput
                      style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                      editable={false}
                      placeholder={equipementUI_keys.WarrantyDate_Placeholder}
                      value={EWDate}
                    />
                    <View style={EquipmentUiStyles.edgeiconStyle}>
                      <Icon
                        name={'calendar'}
                        size={increaseIconSize(IconSizes.SEMISMALL, iconSize)}
                        color={'gray'}
                        style={{}}
                      />
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
              <DateTimePickerModal
                isVisible={isDatePickerVisibleEW}
                mode={equipementUI_keys.Calendar_Mode}
                onConfirm={date => {
                  const higlitField = highlightedFields.filter(
                    it => it !== equipementUI_keys.Warranty_Date,
                  );
                  setHighlightedFields(higlitField);
                  handleConfirmEndofWarnty(date);
                }}
                onCancel={hideDatePickerEW}
              />
            </View>
          </View> */}

              <View>
                <View style={EquipmentUiStyles.EquipView}>
                  <View>
                    <Text style={EquipmentUiStyles.headingText(fontSize)}>
                      {equipementUI_keys.Note}:
                      <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                        {' '}
                        *
                      </Text>
                    </Text>
                  </View>
                  <View
                    style={EquipmentUiStyles.custnameInputView(
                      highlightedFields,
                      equipementUI_keys.Note,
                    )}>
                    <View style={EquipmentUiStyles.textinputIcon}>
                      <TextInput
                        style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                        placeholder={equipementUI_keys.Note_Placeholder}
                        value={equipNote}
                        onChangeText={text => {
                          const higlitField = highlightedFields.filter(
                            it => it !== equipementUI_keys.Note,
                          );
                          setHighlightedFields(higlitField);
                          setEquipNote(text);
                        }}
                      />
                    </View>
                  </View>
                </View>
              </View>
            </View>
          )}

          <TouchableOpacity onPress={() => funExpand('ADDFIELDSVIEW')}>
            <View style={styles.addViewStyle}>
              <Image
                source={require('../../assets/Images/Left_Icon.png')}
                style={styles.addImageStyle(iconSize)}
              />
              <Text style={styles.addTextStyles(fontSize)}>
                Additional Fields
              </Text>
            </View>
          </TouchableOpacity>
          {AddfieldsExpanded === true && (
            <FlatList
              data={addtionalFields}
              initialNumToRender={addtionalFields.length}
              keyExtractor={item => item?.field_id}
              renderItem={renderItemFun}
            />
          )}
          <View style={EquipmentInfoStyles.buttonSubView} />
        </View>
      </ScrollView>
    </View>
  );
};

export default EquipementUI;

const styles = StyleSheet.create({
  placeholderStyle: {
    fontSize: FontsValues.SMALL,
    alignSelf: alignProps.SELFCENTER,
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPRO,
    paddingLeft: 10,
  },
  selectedTextStyle: {
    fontSize: FontsValues.SMALL,
    alignSelf: alignProps.SELFCENTER,
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPRO,
    paddingLeft: 10,
  },
  inputSearchStyle: {
    height: 40,
    fontSize: FontsValues.SEMIMEDIUM,
  },
  iconStyle: {
    width: 30,
    height: 30,
    marginRight: 1,
  },
  addViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 8,
    width: '42%',
    alignItems: 'center',
    justifyContent: JustifyContentProps.FLEXSTART,
    marginLeft: 2,
  },
  addTextStyles: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    letterSpacing: 0.18,
    color: Colors.black,
    marginLeft: 4,
  }),
  addImageStyle: iconSize => ({
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
    resizeMode: 'contain',
  }),
  addItemViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '100%',
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 6,
  },
  addItemTextStyle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.14,
    color: Colors.details,
    marginLeft: 4,
    width: '35%',
    textAlign: 'center',
  }),
  addInputStyle: (emptyRequiredFields, field, fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.14,
    color: Colors.details,
    width: '60%',
    height: 36,
    borderRadius: 8,
    paddingLeft: 10,
    paddingVertical: 0,
    borderWidth: 1,
    borderColor: emptyRequiredFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
  }),
  dropdown: (highlightedFields, field) => ({
    width: '100%',
    height: 40,
    justifyContent: JustifyContentProps.FLEXSTART,
    borderRadius: 7,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 5,
    borderWidth: 1,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
  }),
});
