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
  KeyBoardTypes,
  Status,
  equipementUI_keys,
  equipement_type,
  manufacture_type,
} from '../../utils/constants';
import Colors from '../../utils/Colors';
import {equipAdditionalFieldFun} from '../../services/EquipmentServices';
import {FlexProps} from '../../utils/Values';

const EquipementUI = ({
  data,
  showSaveBtn,
  params,
  createEquipFun,
  parametersFun,
  highlightField,
}) => {
  const equipObject = React.useMemo(() => data?.equipObj || {}, [data]);
  const paramsObj = params;
  const [LSDate, setLSDate] = React.useState(equipObject?.warranty_date || '');
  const [createdBy, setCreatedBy] = React.useState(
    equipObject?.created_by || '',
  );
  const CDate =
    moment(equipObject?.created_date).format(FilterDate) ||
    moment().format(FilterDate);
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
  const [highlightedFields, setHighlightedFields] = useState(highlightField);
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

  React.useEffect(() => {
    if (paramsObj !== undefined) {
      const {custNo} = paramsObj;
      const additionalFieldsObj = addtionalFields?.reduce((acc, field) => {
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
      parametersFun(inpObj);
    }
  }, [
    EWDate,
    LSDate,
    addtionalFields,
    equipLoc,
    equipModel,
    equipNote,
    equipSeqNo,
    equipType.key,
    isActive,
    manufactureID.key,
    parametersFun,
    paramsObj,
  ]);

  const getAdditionalFieldsFun = React.useCallback(async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);

    if (!equipObject || !equipObject.created_by) {
      setCreatedBy(user);
    }

    if (equipObject && equipObject.equipmentAdditionalField) {
      setAdditionalFields(equipObject.equipmentAdditionalField);
    } else {
      try {
        const res = await equipAdditionalFieldFun();
        setAdditionalFields(res.data);
      } catch (error) {}
    }
  }, [equipObject]);

  React.useEffect(() => {
    setHighlightedFields(highlightField);
    getAdditionalFieldsFun();
  }, [getAdditionalFieldsFun, highlightField]);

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
        <View
          style={EquipmentInfoStyles.custEquipNbrInputView(
            highlightedFields,
            item.name,
          )}>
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

    const additionalFieldsObj = addtionalFields?.reduce((acc, field) => {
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
    createEquipFun(inpObj, user, sono, work_order_workflow_id);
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
                        <View
                          style={EquipmentInfoStyles.custEquipNbrInputView(
                            highlightedFields,
                            equipementUI_keys.Equipment_ID,
                          )}>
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
                          <Text style={EquipmentInfoStyles.required}>*</Text>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Equipment_Type}
                          </Text>
                        </View>
                        <Dropdown
                          style={EquipmentInfoStyles.dropdown(
                            highlightedFields,
                            equipementUI_keys.Equipment_Type,
                          )}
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
                            const higlitField = highlightedFields.filter(
                              it => it !== equipementUI_keys.Equipment_Type,
                            );
                            setHighlightedFields(higlitField);
                            setEquipType(item);
                          }}
                          renderItem={renderItemPartNum}
                        />
                      </View>
                      <View style={EquipmentInfoStyles.partNbrView}>
                        <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                          <Text style={EquipmentInfoStyles.required}>*</Text>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Equipment_Loacation}
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.custEquipNbrInputView(
                            highlightedFields,
                            equipementUI_keys.Equipment_Loacation,
                          )}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.EquipLocation_Placeholder
                            }
                            value={equipLoc}
                            onChangeText={text => {
                              const higlitField = highlightedFields.filter(
                                item =>
                                  item !==
                                  equipementUI_keys.Equipment_Loacation,
                              );
                              setHighlightedFields(higlitField);
                              setEquipLoc(text);
                            }}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.manuView}>
                        <View style={EquipmentInfoStyles.manuSubView}>
                          <Text style={EquipmentInfoStyles.required}>*</Text>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Equipment_Manufacturer}
                          </Text>
                        </View>
                        <Dropdown
                          style={EquipmentInfoStyles.dropdown(
                            highlightedFields,
                            equipementUI_keys.Equipment_Manufacturer,
                          )}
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
                            const higlitField = highlightedFields.filter(
                              it =>
                                it !== equipementUI_keys.Equipment_Manufacturer,
                            );
                            setHighlightedFields(higlitField);
                            setManfactureID(item);
                          }}
                          renderItem={renderManufactureitem}
                        />
                      </View>
                      <View style={EquipmentInfoStyles.eqModalView}>
                        <View style={EquipmentInfoStyles.eqModalSubView}>
                          <Text style={EquipmentInfoStyles.required}>*</Text>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Model_Number}
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.custEquipNbrInputView(
                            highlightedFields,
                            equipementUI_keys.Model_Number,
                          )}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.ModelNumber_Placeholder
                            }
                            value={equipModel}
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
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.required}>*</Text>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Serial_Number}
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.custEquipNbrInputView(
                            highlightedFields,
                            equipementUI_keys.Serial_Number,
                          )}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={
                              equipementUI_keys.SerialNumber_Placeholder
                            }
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
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            {equipementUI_keys.Created_By}
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.custEquipNbrInputView(
                            highlightedFields,
                            equipementUI_keys.Created_By,
                          )}>
                          <TextInput
                            editable={false}
                            keyboardType={KeyBoardTypes.Number_Pad}
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder={String(createdBy)}
                            value={String(createdBy)}
                            onChangeText={text => setEquipSeqNo(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.installedView}>
                        <View>
                          <View>
                            <Text style={EquipmentInfoStyles.headingText}>
                              {equipementUI_keys.Created_Date}
                            </Text>
                          </View>
                          <TouchableOpacity
                            disabled
                            style={EquipmentInfoStyles.callenderTuch(
                              highlightedFields,
                              equipementUI_keys.Created_Date,
                            )}>
                            <View style={EquipmentInfoStyles.callenderIconView}>
                              <Icon
                                name={equipementUI_keys.Calendar_Icon}
                                size={22}
                                style={EquipmentInfoStyles.callender}
                                color={Colors.black}
                              />
                              <Text style={EquipmentInfoStyles.installWarr}>
                                {CDate}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        </View>
                        <View style={EquipmentInfoStyles.serialNbrView}>
                          <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                            <Text style={EquipmentInfoStyles.required}>*</Text>
                            <Text style={EquipmentInfoStyles.headingText}>
                              {equipementUI_keys.Install_Date}
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={showDatePickerEW}
                            style={EquipmentInfoStyles.callenderTuch(
                              highlightedFields,
                              equipementUI_keys.Install_Date,
                            )}>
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
                            onConfirm={() => {
                              const higlitField = highlightedFields.filter(
                                it => it !== equipementUI_keys.Install_Date,
                              );
                              setHighlightedFields(higlitField);
                              handleConfirmEndofWarnty();
                            }}
                            onCancel={hideDatePickerEW}
                          />
                        </View>
                        <View style={EquipmentInfoStyles.serialNbrView}>
                          <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                            <Text style={EquipmentInfoStyles.required}>*</Text>
                            <Text style={EquipmentInfoStyles.headingText}>
                              {equipementUI_keys.Warranty_Date}
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={showDatePickerLS}
                            style={EquipmentInfoStyles.lastServicedTuch(
                              highlightedFields,
                              equipementUI_keys.Warranty_Date,
                            )}>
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
                            onConfirm={() => {
                              const higlitField = highlightedFields.filter(
                                it => it !== equipementUI_keys.Warranty_Date,
                              );
                              setHighlightedFields(higlitField);
                              handleConfirmLastServd();
                            }}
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
                        <View
                          style={EquipmentInfoStyles.custEquipNbrInputView(
                            highlightedFields,
                            equipementUI_keys.Note,
                          )}>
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
