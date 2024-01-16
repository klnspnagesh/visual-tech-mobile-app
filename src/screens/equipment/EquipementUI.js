import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  Image,
  FlatList,
} from 'react-native';
import React, {useState} from 'react';
import EquipmentInfoStyles from './info/EquipmentInfoStyles';
import {Dropdown} from 'react-native-element-dropdown';
import Icon from 'react-native-vector-icons/Ionicons';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import moment from 'moment';
import {Checkbox} from 'react-native-paper';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import {
  FilterDate,
  Status,
  equipRequiredFields,
  equipementUI_keys,
  equipement_type,
  manufacture_type,
} from '../../utils/constants';
import Colors from '../../utils/Colors';
import {equipAdditionalFieldFun} from '../../services/EquipmentServices';

const EquipementUI = ({data, showSaveBtn, params, createEquipFun}) => {
  const equipObject = data?.equipObj || {};
  const paramsObj = params;
  const [LSDate, setLSDate] = React.useState(equipObject?.warranty_date || '');
  const [EWDate, setEWDate] = React.useState(equipObject?.install_date || '');
  const [isDatePickerVisibleEW, setDatePickerVisibilityEW] = useState(false);
  const [isDatePickerVisibleLS, setDatePickerVisibilityLS] = useState(false);
  const [isActive, setIsActive] = useState(
    equipObject?.active === '1' ? true : false || false,
  );
  const [equipID, setEquipID] = useState(equipObject?.equipment_id || 0);
  const [equipLoc, setEquipLoc] = useState(equipObject?.location || '');
  const [equipModel, setEquipModel] = useState(equipObject?.model_number || '');
  const [equipSeqNo, setEquipSeqNo] = useState(
    equipObject?.serial_number || '',
  );
  const [addtionalFields, setAdditionalFields] = useState([]);
  const [equipNote, setEquipNote] = useState(equipObject?.note || '');
  const [equipType, setEquipType] = useState('');
  const [manufactureID, setManfactureID] = useState('');

  const showDatePickerEW = () => {
    setDatePickerVisibilityEW(true);
  };

  const handleConfirmEndofWarnty = date => {
    let FDate = moment(date).format(FilterDate);
    setEWDate(FDate);
    hideDatePickerEW();
  };

  const hideDatePickerEW = () => {
    setDatePickerVisibilityEW(false);
  };

  const showDatePickerLS = () => {
    setDatePickerVisibilityLS(true);
  };

  const handleConfirmLastServd = date => {
    let FDate = moment(date).format(FilterDate);
    setLSDate(FDate);
    hideDatePickerLS();
  };

  const hideDatePickerLS = () => {
    setDatePickerVisibilityLS(false);
  };

  const getAdditionalFieldsFun = React.useCallback(async () => {
    if (equipObject?.equipmentAdditionalField) {
      setAdditionalFields(equipObject?.equipmentAdditionalField);
    } else {
      const res = await equipAdditionalFieldFun();
      setAdditionalFields(res.data);
    }
  }, [equipObject?.equipmentAdditionalField]);

  React.useEffect(() => {
    getAdditionalFieldsFun();
  }, [getAdditionalFieldsFun]);

  const onChangeTextHandler = (text, field_id) => {
    setAdditionalFields(prevValues => {
      const updatedFields = prevValues.map(field => {
        if (field.field_id === field_id) {
          return {
            ...field,
            value: text,
          };
        }
        return field;
      });

      return updatedFields;
    });
  };

  const renderItemFun = ({item, index}) => {
    return (
      <View style={EquipmentInfoStyles.serialNbrView}>
        <View style={EquipmentInfoStyles.serialNbrSubView}>
          <Text style={EquipmentInfoStyles.headingText}>{item.name}</Text>
        </View>
        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
          <TextInput
            style={EquipmentInfoStyles.custEquipNbrInput}
            placeholder={equipementUI_keys.AdditionalField_Placeholder}
            value={item.value}
            onChangeText={text => onChangeTextHandler(text, item.field_id)}
          />
        </View>
      </View>
    );
  };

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

  const handleSaveFun = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const {custNo, sono, work_order_workflow_id} = paramsObj;

    const additionalFieldsObj = addtionalFields.reduce((acc, field) => {
      acc[`extra_field_${field.field_id}`] = field.value;
      return acc;
    }, {});

    const inpObj = {
      equipment_id: 0,
      customer_id: custNo,
      equipment_type: equipType.key,
      location: equipLoc,
      manufacturer_id: manufactureID.key,
      model_number: equipModel,
      note: equipNote,
      sequence_id: 0,
      serial_number: equipSeqNo,
      installed_date: EWDate,
      warranty_date: LSDate,
      active: isActive ? 1 : 0,
      unit_reference: '1',
      ...additionalFieldsObj,
    };
    createEquipFun(
      inpObj,
      equipRequiredFields,
      user,
      sono,
      work_order_workflow_id,
    );
  };

  return (
    <View style={EquipmentInfoStyles.container}>
      <ScrollView>
        <View
          pointerEvents={
            Object?.keys(equipObject ?? {}).length > 0
              ? Status.NONE
              : Status.AUTO
          }>
          <TouchableWithoutFeedback>
            <View>
              <View style={EquipmentInfoStyles.scrollTopView}>
                <ScrollView nestedScrollEnabled={true}>
                  <TouchableWithoutFeedback>
                    <View>
                      <View style={EquipmentInfoStyles.custEquipNbrView}>
                        <View>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Equipment_ID}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            editable={false}
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.EquipName_Placeholder
                            }
                            value={String(equipID)}
                            onChangeText={text => setEquipID(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.eqTypeView}>
                        <View style={EquipmentInfoStyles.eqTypeSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Equipment_Type}
                          </Text>
                        </View>
                        <Dropdown
                          style={EquipmentInfoStyles.dropdown}
                          placeholderStyle={
                            EquipmentInfoStyles.placeholderStyle
                          }
                          selectedTextStyle={
                            EquipmentInfoStyles.selectedTextStyle
                          }
                          inputSearchStyle={
                            EquipmentInfoStyles.inputSearchStyle
                          }
                          labelField={equipementUI_keys.EquipDropdownlabel}
                          valueField={equipementUI_keys.EquipDropdownvalue}
                          iconStyle={EquipmentInfoStyles.iconStyle}
                          data={equipement_type}
                          maxHeight={180}
                          placeholder={
                            equipObject?.equipment_type ||
                            equipementUI_keys.EquipType_Placeholder
                          }
                          onChange={item => {
                            setEquipType(item);
                          }}
                          renderItem={renderItemPartNum}
                        />
                      </View>
                      <View style={EquipmentInfoStyles.partNbrView}>
                        <View>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Equipment_Loacation}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.EquipLocation_Placeholder
                            }
                            value={equipLoc}
                            onChangeText={text => setEquipLoc(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.manuView}>
                        <View style={EquipmentInfoStyles.manuSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Equipment_Manufacturer}
                          </Text>
                        </View>
                        <Dropdown
                          style={EquipmentInfoStyles.dropdown}
                          placeholderStyle={
                            EquipmentInfoStyles.placeholderStyle
                          }
                          selectedTextStyle={
                            EquipmentInfoStyles.selectedTextStyle
                          }
                          inputSearchStyle={
                            EquipmentInfoStyles.inputSearchStyle
                          }
                          iconStyle={EquipmentInfoStyles.iconStyle}
                          data={manufacture_type}
                          maxHeight={180}
                          labelField={equipementUI_keys.EquipDropdownlabel}
                          valueField={equipementUI_keys.EquipDropdownvalue}
                          placeholder={
                            manufacture_type.find(
                              type => type.key === equipObject?.manufacturer_id,
                            )?.value ||
                            equipementUI_keys.Manufacturer_Placeholder
                          }
                          onChange={item => {
                            setManfactureID(item);
                          }}
                          renderItem={renderManufactureitem}
                        />
                      </View>
                      <View style={EquipmentInfoStyles.eqModalView}>
                        <View style={EquipmentInfoStyles.eqModalSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Model_Number}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            keyboardType="number-pad"
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.ModelNumber_Placeholder
                            }
                            value={equipModel}
                            onChangeText={text => setEquipModel(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Serial_Number}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.SerialNumber_Placeholder
                            }
                            value={String(equipSeqNo)}
                            onChangeText={text => setEquipSeqNo(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.installedView}>
                        <View>
                          <View>
                            <Text style={EquipmentInfoStyles.headingText}>
                              {equipementUI_keys.Install_Date}
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={showDatePickerEW}
                            style={EquipmentInfoStyles.callenderTuch}>
                            <View style={EquipmentInfoStyles.callenderIconView}>
                              <Icon
                                name={equipementUI_keys.Calendar_Icon}
                                size={22}
                                style={EquipmentInfoStyles.callender}
                                color={Colors.black}
                              />
                              <Text style={EquipmentInfoStyles.installWarr}>
                                {EWDate !== ''
                                  ? moment(EWDate).format(FilterDate)
                                  : equipementUI_keys.InstallDate_Placeholder}
                              </Text>
                            </View>
                          </TouchableOpacity>
                          <DateTimePickerModal
                            isVisible={isDatePickerVisibleEW}
                            mode={equipementUI_keys.Calendar_Mode}
                            onConfirm={handleConfirmEndofWarnty}
                            onCancel={hideDatePickerEW}
                          />
                        </View>

                        <View>
                          <View>
                            <Text style={EquipmentInfoStyles.headingText}>
                              {equipementUI_keys.Warranty_Date}
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={showDatePickerLS}
                            style={EquipmentInfoStyles.lastServicedTuch}>
                            <View style={EquipmentInfoStyles.iconCalenderView}>
                              <Icon
                                name={equipementUI_keys.Calendar_Icon}
                                size={22}
                                style={EquipmentInfoStyles.iconCalender}
                                color={Colors.black}
                              />
                              <Text style={EquipmentInfoStyles.lastSerDate}>
                                {LSDate !== ''
                                  ? moment(LSDate).format(FilterDate)
                                  : equipementUI_keys.InstallDate_Placeholder}
                              </Text>
                            </View>
                          </TouchableOpacity>
                          <DateTimePickerModal
                            isVisible={isDatePickerVisibleLS}
                            mode={equipementUI_keys.Calendar_Mode}
                            onConfirm={handleConfirmLastServd}
                            onCancel={hideDatePickerLS}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.safeIssueView}>
                        <View style={EquipmentInfoStyles.safeIssueSubView}>
                          <View style={EquipmentInfoStyles.safeIssueBottomView}>
                            <Text style={EquipmentInfoStyles.safeIssue}>
                              {equipementUI_keys.Active}
                            </Text>
                          </View>
                          <View style={EquipmentInfoStyles.safeIssueBox}>
                            <Checkbox
                              status={
                                isActive
                                  ? equipementUI_keys.Checkbox
                                  : equipementUI_keys.UnCheckbox
                              }
                              onPress={() => {
                                setIsActive(!isActive);
                              }}
                            />
                          </View>
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.eqModalView}>
                        <View style={EquipmentInfoStyles.eqModalSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Note}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={equipementUI_keys.Note_Placehokder}
                            value={equipNote}
                            onChangeText={text => setEquipNote(text)}
                          />
                        </View>
                      </View>
                      <FlatList
                        data={addtionalFields}
                        keyExtractor={item => item.field_id}
                        renderItem={renderItemFun}
                      />

                      {/* <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF1}
                            onChangeText={text => setEquipAdF1(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF2}
                            onChangeText={text => setEquipAdF2(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF3}
                            onChangeText={text => setEquipAdF3(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF4}
                            onChangeText={text => setEquipAdF4(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF5}
                            onChangeText={text => setEquipAdF5(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF6}
                            onChangeText={text => setEquipAdF6(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF7}
                            onChangeText={text => setEquipAdF7(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF8}
                            onChangeText={text => setEquipAdF8(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF9}
                            onChangeText={text => setEquipAdF9(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF10}
                            onChangeText={text => setEquipAdF10(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF11}
                            onChangeText={text => setEquipAdF11(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF12}
                            onChangeText={text => setEquipAdF12(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF13}
                            onChangeText={text => setEquipAdF13(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF14}
                            onChangeText={text => setEquipAdF14(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF15}
                            onChangeText={text => setEquipAdF15(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF16}
                            onChangeText={text => setEquipAdF16(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF17}
                            onChangeText={text => setEquipAdF17(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF18}
                            onChangeText={text => setEquipAdF18(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF19}
                            onChangeText={text => setEquipAdF19(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF20}
                            onChangeText={text => setEquipAdF20(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF21}
                            onChangeText={text => setEquipAdF21(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF22}
                            onChangeText={text => setEquipAdF22(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF23}
                            onChangeText={text => setEquipAdF23(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF24}
                            onChangeText={text => setEquipAdF24(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF25}
                            onChangeText={text => setEquipAdF25(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF26}
                            onChangeText={text => setEquipAdF26(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF27}
                            onChangeText={text => setEquipAdF27(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF28}
                            onChangeText={text => setEquipAdF28(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF29}
                            onChangeText={text => setEquipAdF29(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Additional_Field}
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.AdditionalField_Placeholder
                            }
                            value={equipAdF30}
                            onChangeText={text => setEquipAdF30(text)}
                          />
                        </View>
                      </View> */}
                      <View style={EquipmentInfoStyles.bottomView} />
                    </View>
                  </TouchableWithoutFeedback>
                </ScrollView>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>

        <View style={EquipmentInfoStyles.buttonSubView} />
      </ScrollView>
      {showSaveBtn && (
        <TouchableOpacity
          style={EquipmentInfoStyles.saveButton}
          onPress={handleSaveFun}>
          <Text style={EquipmentInfoStyles.saveTxt}>Save</Text>
          <Image
            source={require('../../assets/Images/save.png')}
            style={EquipmentInfoStyles.saveImage}
          />
        </TouchableOpacity>
      )}
    </View>
  );
};

export default EquipementUI;
