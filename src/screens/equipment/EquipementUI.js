import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  Image,
  ToastAndroid,
} from 'react-native';
import React, {useState} from 'react';
import EquipmentInfoStyles from './info/EquipmentInfoStyles';
import {Dropdown} from 'react-native-element-dropdown';
import Icon from 'react-native-vector-icons/Ionicons';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import moment from 'moment';
import {Checkbox} from 'react-native-paper';
import {YEARMONTHDATE} from '../../utils/Values';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import {equipement_type, manufacture_type} from '../../utils/constants';
import {addEquipmentFun} from '../../services/EquipmentServices';

const EquipementUI = ({data, navigation, showSaveBtn, params}) => {
  const equipObject = data?.equipObj;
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
  const [equipNote, setEquipNote] = useState(equipObject?.note || '');
  const [equipType, setEquipType] = useState('');
  const [manufactureID, setManfactureID] = useState('');
  const [equipAdF1, setEquipAdF1] = useState(equipObject?.extra_field_1 || '');
  const [equipAdF2, setEquipAdF2] = useState(equipObject?.extra_field_2 || '');
  const [equipAdF3, setEquipAdF3] = useState(equipObject?.extra_field_3 || '');
  const [equipAdF4, setEquipAdF4] = useState(equipObject?.extra_field_4 || '');
  const [equipAdF5, setEquipAdF5] = useState(equipObject?.extra_field_5 || '');
  const [equipAdF6, setEquipAdF6] = useState(equipObject?.extra_field_6 || '');
  const [equipAdF7, setEquipAdF7] = useState(equipObject?.extra_field_7 || '');
  const [equipAdF8, setEquipAdF8] = useState(equipObject?.extra_field_8 || '');
  const [equipAdF9, setEquipAdF9] = useState(equipObject?.extra_field_9 || '');
  const [equipAdF10, setEquipAdF10] = useState(
    equipObject?.extra_field_10 || '',
  );
  const [equipAdF11, setEquipAdF11] = useState(
    equipObject?.extra_field_11 || '',
  );
  const [equipAdF12, setEquipAdF12] = useState(
    equipObject?.extra_field_12 || '',
  );
  const [equipAdF13, setEquipAdF13] = useState(
    equipObject?.extra_field_13 || '',
  );
  const [equipAdF14, setEquipAdF14] = useState(
    equipObject?.extra_field_14 || '',
  );
  const [equipAdF15, setEquipAdF15] = useState(
    equipObject?.extra_field_15 || '',
  );
  const [equipAdF16, setEquipAdF16] = useState(
    equipObject?.extra_field_16 || '',
  );
  const [equipAdF17, setEquipAdF17] = useState(
    equipObject?.extra_field_17 || '',
  );
  const [equipAdF18, setEquipAdF18] = useState(
    equipObject?.extra_field_18 || '',
  );
  const [equipAdF19, setEquipAdF19] = useState(
    equipObject?.extra_field_19 || '',
  );
  const [equipAdF20, setEquipAdF20] = useState(
    equipObject?.extra_field_20 || '',
  );
  const [equipAdF21, setEquipAdF21] = useState(
    equipObject?.extra_field_21 || '',
  );
  const [equipAdF22, setEquipAdF22] = useState(
    equipObject?.extra_field_22 || '',
  );
  const [equipAdF23, setEquipAdF23] = useState(
    equipObject?.extra_field_23 || '',
  );
  const [equipAdF24, setEquipAdF24] = useState(
    equipObject?.extra_field_24 || '',
  );
  const [equipAdF25, setEquipAdF25] = useState(
    equipObject?.extra_field_25 || '',
  );
  const [equipAdF26, setEquipAdF26] = useState(
    equipObject?.extra_field_26 || '',
  );
  const [equipAdF27, setEquipAdF27] = useState(
    equipObject?.extra_field_27 || '',
  );
  const [equipAdF28, setEquipAdF28] = useState(
    equipObject?.extra_field_28 || '',
  );
  const [equipAdF29, setEquipAdF29] = useState(
    equipObject?.extra_field_29 || '',
  );
  const [equipAdF30, setEquipAdF30] = useState(
    equipObject?.extra_field_30 || '',
  );
  const showDatePickerEW = () => {
    setDatePickerVisibilityEW(true);
  };

  const handleConfirmEndofWarnty = date => {
    let FDate = moment(date).format('MM/DD/YYYY');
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
    let FDate = moment(date).format('MM/DD/YYYY');
    setLSDate(FDate);
    hideDatePickerLS();
  };

  const hideDatePickerLS = () => {
    setDatePickerVisibilityLS(false);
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

  const validateNotNull = (obj, requiredFields) => {
    for (const field of requiredFields) {
      if (!obj[field]) {
        // Validation failed
        const errorMessage = `Validation failed: Field ${field} is empty`;
        ToastAndroid.showWithGravity(
          errorMessage,
          ToastAndroid.SHORT,
          ToastAndroid.CENTER,
        );
        return false;
      }
    }

    return true; // Validation passed
  };

  const handleSaveFun = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const {custNo, sono, work_order_workflow_id} = paramsObj;
    const requiredFields = [
      'equipment_type',
      'location',
      'manufacturer_id',
      'model_number',
      'serial_number',
      'installed_date',
      'warranty_date',
    ];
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
      extra_field_1: equipAdF1,
      extra_field_2: equipAdF2,
      extra_field_3: equipAdF3,
      extra_field_4: equipAdF4,
      extra_field_5: equipAdF5,
      extra_field_6: equipAdF6,
      extra_field_7: equipAdF7,
      extra_field_8: equipAdF8,
      extra_field_9: equipAdF9,
      extra_field_10: equipAdF10,
      extra_field_11: equipAdF11,
      extra_field_12: equipAdF12,
      extra_field_13: equipAdF13,
      extra_field_14: equipAdF14,
      extra_field_15: equipAdF15,
      extra_field_16: equipAdF16,
      extra_field_17: equipAdF17,
      extra_field_18: equipAdF18,
      extra_field_19: equipAdF19,
      extra_field_20: equipAdF20,
      extra_field_21: equipAdF21,
      extra_field_22: equipAdF22,
      extra_field_23: equipAdF23,
      extra_field_24: equipAdF24,
      extra_field_25: equipAdF25,
      extra_field_26: equipAdF26,
      extra_field_27: equipAdF27,
      extra_field_28: equipAdF28,
      extra_field_29: equipAdF29,
      extra_field_30: equipAdF30,
    };
    console.log(
      inpObj,
      'equipment Request Object',
      user,
      sono,
      work_order_workflow_id,
      custNo,
    );
    const isValidationPassed = validateNotNull(inpObj, requiredFields);
    if (isValidationPassed) {
      const resOfAddEquip = await addEquipmentFun(
        user,
        sono,
        work_order_workflow_id,
        inpObj,
      );
      console.log(resOfAddEquip, 'resOfAddEquip');
      if (resOfAddEquip.success) {
        console.log('success');
        navigation.goBack();
      } else {
        console.log('failed');
      }
    }
  };

  return (
    <View style={EquipmentInfoStyles.container}>
      <ScrollView>
        <View
          pointerEvents={
            Object?.keys(equipObject ?? {}).length > 0 ? 'none' : 'auto'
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
                            Equipment ID
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            editable={false}
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Equipment Name"
                            value={String(equipID)}
                            onChangeText={text => setEquipID(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.eqTypeView}>
                        <View style={EquipmentInfoStyles.eqTypeSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Equipment Type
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
                          labelField={'value'}
                          valueField={'key'}
                          iconStyle={EquipmentInfoStyles.iconStyle}
                          data={equipement_type}
                          maxHeight={180}
                          placeholder={
                            equipement_type.find(
                              type => type.key === equipObject?.equipment_type,
                            )?.value || 'Select Equipment Type'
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
                            Location
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Enter Location"
                            value={equipLoc}
                            onChangeText={text => setEquipLoc(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.manuView}>
                        <View style={EquipmentInfoStyles.manuSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Manufacturer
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
                          labelField="value"
                          valueField="key"
                          placeholder={
                            manufacture_type.find(
                              type => type.key === equipObject?.manufacturer_id,
                            )?.value || 'Select Manufacturer'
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
                            Model Number
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Equipment Model"
                            value={equipModel}
                            onChangeText={text => setEquipModel(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Serial Number
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Write in Serial Number"
                            value={String(equipSeqNo)}
                            onChangeText={text => setEquipSeqNo(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.installedView}>
                        <View>
                          <View>
                            <Text style={EquipmentInfoStyles.headingText}>
                              Install Date
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={showDatePickerEW}
                            style={EquipmentInfoStyles.callenderTuch}>
                            <View style={EquipmentInfoStyles.callenderIconView}>
                              <Icon
                                name="calendar"
                                size={22}
                                style={EquipmentInfoStyles.callender}
                                color={'#000'}
                              />
                              <Text style={EquipmentInfoStyles.installWarr}>
                                {EWDate !== ''
                                  ? moment(EWDate).format(
                                      YEARMONTHDATE.MMDDYYYY,
                                    )
                                  : 'Select Date'}
                              </Text>
                            </View>
                          </TouchableOpacity>
                          <DateTimePickerModal
                            isVisible={isDatePickerVisibleEW}
                            mode="date"
                            onConfirm={handleConfirmEndofWarnty}
                            onCancel={hideDatePickerEW}
                          />
                        </View>

                        <View>
                          <View>
                            <Text style={EquipmentInfoStyles.headingText}>
                              Warranty Date
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={showDatePickerLS}
                            style={EquipmentInfoStyles.lastServicedTuch}>
                            <View style={EquipmentInfoStyles.iconCalenderView}>
                              <Icon
                                name="calendar"
                                size={22}
                                style={EquipmentInfoStyles.iconCalender}
                                color={'#000'}
                              />
                              <Text style={EquipmentInfoStyles.lastSerDate}>
                                {LSDate !== ''
                                  ? moment(LSDate).format(
                                      YEARMONTHDATE.MMDDYYYY,
                                    )
                                  : 'Select Date'}
                              </Text>
                            </View>
                          </TouchableOpacity>
                          <DateTimePickerModal
                            isVisible={isDatePickerVisibleLS}
                            mode="date"
                            onConfirm={handleConfirmLastServd}
                            onCancel={hideDatePickerLS}
                          />
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.safeIssueView}>
                        <View style={EquipmentInfoStyles.safeIssueSubView}>
                          <View style={EquipmentInfoStyles.safeIssueBottomView}>
                            <Text style={EquipmentInfoStyles.safeIssue}>
                              Active?
                            </Text>
                          </View>
                          <View style={EquipmentInfoStyles.safeIssueBox}>
                            <Checkbox
                              status={isActive ? 'checked' : 'unchecked'}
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
                            Note
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input any additional notes."
                            value={equipNote}
                            onChangeText={text => setEquipNote(text)}
                          />
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF1}
                            onChangeText={text => setEquipAdF1(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF2}
                            onChangeText={text => setEquipAdF2(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF3}
                            onChangeText={text => setEquipAdF3(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF4}
                            onChangeText={text => setEquipAdF4(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF5}
                            onChangeText={text => setEquipAdF5(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF6}
                            onChangeText={text => setEquipAdF6(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF7}
                            onChangeText={text => setEquipAdF7(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF8}
                            onChangeText={text => setEquipAdF8(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF9}
                            onChangeText={text => setEquipAdF9(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF10}
                            onChangeText={text => setEquipAdF10(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF11}
                            onChangeText={text => setEquipAdF11(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF12}
                            onChangeText={text => setEquipAdF12(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF13}
                            onChangeText={text => setEquipAdF13(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF14}
                            onChangeText={text => setEquipAdF14(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF15}
                            onChangeText={text => setEquipAdF15(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF16}
                            onChangeText={text => setEquipAdF16(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF17}
                            onChangeText={text => setEquipAdF17(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF18}
                            onChangeText={text => setEquipAdF18(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF19}
                            onChangeText={text => setEquipAdF19(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF20}
                            onChangeText={text => setEquipAdF20(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF21}
                            onChangeText={text => setEquipAdF21(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF22}
                            onChangeText={text => setEquipAdF22(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF23}
                            onChangeText={text => setEquipAdF23(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF24}
                            onChangeText={text => setEquipAdF24(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF25}
                            onChangeText={text => setEquipAdF25(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF26}
                            onChangeText={text => setEquipAdF26(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF27}
                            onChangeText={text => setEquipAdF27(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF28}
                            onChangeText={text => setEquipAdF28(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF29}
                            onChangeText={text => setEquipAdF29(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text style={EquipmentInfoStyles.headingText}>
                            Additional Field
                          </Text>
                        </View>
                        <View style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Input Additional Field"
                            value={equipAdF30}
                            onChangeText={text => setEquipAdF30(text)}
                          />
                        </View>
                      </View>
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
