import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Image,
  StyleSheet,
  FlatList,
  ToastAndroid,
  Alert,
} from 'react-native';
import React, {useEffect, useState} from 'react';
import EquipmentInfoStyles from './info/EquipmentInfoStyles';
import moment from 'moment';
import {
  FilterDate,
  WINDOWHEIGHT,
  WINDOWWIDTH,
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
import {
  getEquipmentTypesAsync,
  getManufactorTypesAsync,
} from './components/EquipDropDownAPI';
import useIsConnected from '../../components/atoms/useIsConnected';
import {Uuid} from '../../services/Uuid';
import {RNCamera} from 'react-native-camera';
import CameraModal from '../workflow/CameraModal';
import CustomDropdown from './CustomDropDown';
import {HandleModeChange} from '../../utils/OrientationChange';
import Strings from '../../utils/Strings';
import CreateWoUiStyles from '../workorder/workorder/createWo/CreateWoUiStyles';
import {DateTimePickerAndroid} from '@react-native-community/datetimepicker';
import {WorkOrderUseContext} from '../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';

const EquipementUI = ({
  data,
  params,
  parametersFun,
  highlightedFields,
  setHighlightedFields,
  emptyRequiredFields,
  setEmptyRequiredFields,
  clientId,
  editable,
  handleScanDataFun,
  openCamera,
  handleclose,
}) => {
  const ContextData = WorkOrderUseContext();
  const {handleAddFieldDateModal, addfieldsDatePickerStatus} = ContextData;
  const {fontSize, iconSize} = useFontSize();
  const [getData, setGetData] = React.useState({});
  const equipObject = data?.equipObj && CommonEquipObj(data?.equipObj);
  // const equipObject = React.useMemo(() => {
  //   if (data?.equipObj) {
  //     const Obj = CommonEquipObj(data?.equipObj);
  //     setGetData(data?.equipObj);
  //     return Obj;
  //   } else {
  //     setGetData({});
  //     return {};
  //   }
  // }, [data?.equipObj]);
  const waran_date =
    equipObject?.warranty_date &&
    moment(equipObject?.warranty_date).format('YYYY-MM-DD');
  const paramsObj = params;
  const [EWDate, setEWDate] = React.useState(waran_date || '');
  const [isDatePickerVisibleEW, setDatePickerVisibilityEW] = useState(false);
  const [equipID, setEquipID] = useState(0);
  const [equipLoc, setEquipLoc] = useState('');
  const [equipModel, setEquipModel] = useState('');
  const [equipSeqNo, setEquipSeqNo] = useState('');
  const [addtionalFields, setAdditionalFields] = useState([]);
  const [equipTypeArr, setEquipTypeArr] = useState([]);
  const [manfArr, setManfArr] = useState([]);
  const [equipNote, setEquipNote] = useState(equipObject?.note || '');
  const [InfoViewExpanded, setInfoViewExpanded] = React.useState(true);
  const [AddfieldsExpanded, setAddfieldsExpanded] = React.useState(true);
  const [equipType, setEquipType] = useState({});
  const [manufactureID, setManfactureID] = useState({});
  const [selectedStatus, setselectedStatus] = useState({});
  const [inputHeight, setInputHeight] = useState(0); // initial height
  const IsConnected = useIsConnected();
  const [cameraVisible, setCameraVisible] = React.useState(false);
  const [image, setImage] = React.useState(false);
  const [text, setText] = React.useState('');
  const [scandata, setscanData] = React.useState('');
  const [model, setModel] = React.useState('');
  const [serial, setSerial] = React.useState('');
  const [installDate, setInstallDate] = useState('');
  const [datePickerModalVisible, setDatePicketModalVisible] = useState(false);
  const [warrantyDatePickerModalVisible, setWarrantyDatePicketModalVisible] =
    useState(false);
  const [warrantyDate, setWarrantyDate] = useState('');
  const [selectedAddFieldDate, setSelectedAddFieldDate] = React.useState({});
  const uuid = Uuid();
  const showDatePickerEW = () => {
    setDatePickerVisibilityEW(true);
  };

  const statusArray = [
    {status: 'Active', statusId: 1},
    {status: 'InActive', statusId: 0},
  ];

  let orientation = HandleModeChange();

  const handleDateConfirm = dateVal => {
    const date = new Date(dateVal);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0'); // getMonth() returns 0-11, so adding 1
    const day = String(date.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;
    setInstallDate(formattedDate);
    handleDatePickerModal();
    const higlitField = highlightedFields.filter(
      it => it !== equipementUI_keys.Install_Date,
    );

    setHighlightedFields(higlitField);
  };

  const handleDateConfirmWarranty = dateVal => {
    const date = new Date(dateVal);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0'); // getMonth() returns 0-11, so adding 1
    const day = String(date.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;
    setWarrantyDate(formattedDate);
    handleDatePickerModalWarranty();
    const higlitField = highlightedFields.filter(
      it => it !== equipementUI_keys.Warranty_Date,
    );

    setHighlightedFields(higlitField);
  };

  const handleDatePickerModal = () => {
    setDatePicketModalVisible(!datePickerModalVisible);
  };

  const handleDatePickerModalWarranty = () => {
    setWarrantyDatePicketModalVisible(!warrantyDatePickerModalVisible);
  };

  // useEffect(()=>{
  //   if (IsConnected === true && params.type === 'Add') {
  //     setEquipID(0);
  //   } else if (IsConnected === false && params.type === 'Add') {
  //     setEquipID(uuid);
  //   } else {
  //     setEquipID(params.equipment_id);
  //   }
  // },[IsConnected, equipID, params, uuid]);

  // useEffect(() => {
  //   if (IsConnected === true && params?.type === 'Add') {
  //     setEquipID(0);
  //   } else if (
  //     IsConnected === false &&
  //     params?.type === 'Add' &&
  //     params?.equipObj?.equipment_id === undefined
  //   ) {
  //     setEquipID(uuid);
  //   } else if (IsConnected === false && params?.equipObj?.equipment_id !== '') {
  //     setEquipID(params?.equipObj?.equipment_id);
  //   } else if (
  //     IsConnected === false &&
  //     clientId !== '' &&
  //     params?.type === 'Edit'
  //   ) {
  //     setEquipID(clientId);
  //   } else if (
  //     IsConnected === true &&
  //     data?.equipObj?.equipment_id !== '' &&
  //     params?.type === 'Edit'
  //   ) {
  //     setEquipID(data?.equipObj?.equipment_id);
  //   } else {
  //     setEquipID(params?.equipment_id);
  //   }
  // }, [
  //   IsConnected,
  //   clientId,
  //   data?.equipObj?.equipment_id,
  //   equipID,
  //   params,
  //   uuid,
  // ]);

  useEffect(() => {
    if (IsConnected === true && params?.type === 'Add') {
      setEquipID(0);
    } else if (
      IsConnected === false &&
      params?.type === 'Add' &&
      params?.equipObj?.equipment_id === undefined
    ) {
      setEquipID(uuid);
    } else if (IsConnected === false && params?.equipObj?.equipment_id !== '') {
      setEquipID(params?.equipObj?.equipment_id);
    } else if (
      IsConnected === false &&
      clientId !== '' &&
      params?.type === 'Edit'
    ) {
      setEquipID(clientId);
    } else if (
      IsConnected === true &&
      data?.equipObj?.equipment_id !== '' &&
      params?.type === 'Edit'
    ) {
      setEquipID(data?.equipObj?.equipment_id);
    } else {
      setEquipID(params?.equipment_id);
    }
  }, [
    IsConnected,
    clientId,
    data?.equipObj?.equipment_id,
    equipID,
    params,
    uuid,
  ]);

  console.log(equipID, '<<<<<<<<9999t');

  // const handleDropdownChange = value => {
  //   // const higlitField = highlightedFields.filter(it => it !== equipment_code);
  //   // setHighlightedFields(higlitField);
  //   setEquipType(value);
  // };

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
        equipment_id: !isNaN(equipID) ? Math.trunc(equipID) : equipID,
        customer_id: custNo !== undefined ? custNo : equipObject?.customer_id,
        equipment_type: equipType?.equipment_code || undefined,
        // equipment_type_name: equipType?.equipment_type_name || 0,
        location: equipLoc,
        manufacturer_code: manufactureID?.manufacturer_code
          ? manufactureID?.manufacturer_code
          : equipObject?.manufacturer_code
          ? equipObject?.manufacturer_code
          : null,
        model_number: equipModel,
        note: equipNote,
        sequence_id: 0,
        serial_number: equipSeqNo,
        install_date: installDate,
        warranty_date: warrantyDate,
        active: selectedStatus?.statusId,
        unit_reference: '1',
        equipmentAdditionalField: addtionalFields,
        IsConnected: IsConnected,
      };
      console.log(inpObj, 'lotus999tt');
      parametersFun(inpObj);
    }
  }, [
    IsConnected,
    addtionalFields,
    equipID,
    equipLoc,
    equipModel,
    equipNote,
    equipObject?.customer_id,
    equipObject?.manufacturer_code,
    equipSeqNo,
    equipType?.equipment_code,
    installDate,
    manufactureID?.manufacturer_code,
    parametersFun,
    paramsObj,
    warrantyDate,
    selectedStatus.statusId,
  ]);

  React.useEffect(() => {
    setInputObject();
  }, [setInputObject]);

  const getEquipTypeandManufacture = React.useCallback(async () => {
    setEquipTypeArr(equipement_type);
    setManfArr(manufacture_type);

    if (data?.equipObj) {
      setGetData(data?.equipObj);
      setEquipID(equipObject?.equipment_id);
      setEquipLoc(equipObject?.location);
      setEquipModel(equipObject?.model_number);
      setEquipSeqNo(equipObject?.serial_number);
      setEquipNote(equipObject?.note);
      setManfactureID(equipObject?.manufacturer);
      setEquipType(equipObject?.name);
      setWarrantyDate(equipObject?.warranty_date);
      setInstallDate(equipObject?.installed_date);
      setselectedStatus(equipObject?.active);
    }
  }, [
    data?.equipObj,
    equipObject?.equipment_id,
    equipObject?.location,
    equipObject?.model_number,
    equipObject?.serial_number,
    equipObject?.note,
    equipObject?.manufacturer,
    equipObject?.name,
    equipObject?.warranty_date,
    equipObject?.installed_date,
    equipObject?.active,
  ]);

  const getAdditionalFieldsFun = React.useCallback(async () => {
    const res = await equipAdditionalFieldFun();

    if (Object.keys(getData)?.length === 0) {
      try {
        const filteredRes = res.filter(item => item?.name?.length > 0);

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
      const filteredRes = res.filter(item => item?.name?.length > 0);
      setAdditionalFields(filteredRes);
    }
  }, [getData]);

  React.useEffect(() => {
    getEquipTypeandManufacture();
    getAdditionalFieldsFun();
  }, [getAdditionalFieldsFun, getEquipTypeandManufacture]);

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
      const higlitField = emptyRequiredFields.filter(
        it => it !== item?.field_id,
      );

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
          {item.equipment_type_name}
        </Text>
      </View>
    );
  };

  const showDatePicker = (index, field_id, item) => {
    setSelectedAddFieldDate({index: index, field_id: field_id, item: item});

    handleAddFieldDateModal();
    // DateTimePickerAndroid.open({
    //   value: new Date(),
    //   onChange: (event, date) => {
    //     if (event.type === 'set' && date) {
    //       // 'set' indicates the user selected a date
    //       const formattedDate = date.toLocaleDateString(); // Format the date if needed
    //       // setSelectedDate(formattedDate);
    //       setAdditionalFields(prevValues => {
    //         const updatedFields = prevValues.map(field => {
    //           if (field.field_id === item?.field_id) {
    //             return {
    //               ...field,
    //               value: formattedDate,
    //             };
    //           }
    //           return field;
    //         });
    //         const higlitField = emptyRequiredFields.filter(
    //           it => it !== item?.field_id,
    //         );

    //         setEmptyRequiredFields(higlitField);
    //         return updatedFields;
    //       });
    //       // setgetAddFields(updatedFields);
    //     } else if (event.type === 'dismissed') {
    //     }
    //   },
    //   mode: 'date',
    // });
  };

  const handleAddDateConfirm = date => {
    const formattedDate = date.toLocaleDateString(); // Format the date if needed
    setAdditionalFields(prevValues => {
      const updatedFields = prevValues.map(field => {
        if (field.field_id === selectedAddFieldDate?.item?.field_id) {
          return {
            ...field,
            value: formattedDate,
          };
        }
        return field;
      });
      const higlitField = emptyRequiredFields.filter(
        it => it !== selectedAddFieldDate?.item?.field_id,
      );

      setEmptyRequiredFields(higlitField);
      handleAddFieldDateModal();
      return updatedFields;
    });
  };

  const renderItemFun = ({item, index}) => {
    return (
      <View style={styles.addItemViewStyle}>
        <View
          style={{flexDirection: 'row', paddingHorizontal: 10, width: '30%'}}>
          <View style={{width: 100, marginLeft: 4, flexDirection: 'row'}}>
            <Text>{item?.name}: </Text>
            <View>
              {item?.required ? (
                <Text style={{color: 'red'}}>*</Text>
              ) : (
                <Text>{'  '}</Text>
              )}
            </View>
          </View>
        </View>
        {item.control_type !== 'date' ? (
          <TextInput
            style={styles.addInputStyle(
              emptyRequiredFields,
              item?.field_id,
              fontSize,
            )}
            placeholder={
              item.control_type === 'numeric'
                ? 'Enter Numeric Value'
                : item.control_type === 'integer'
                ? 'Enter Numbers'
                : item.control_type === 'string'
                ? 'Enter Text'
                : item.control_type === 'date'
                ? 'Select Date'
                : 'Enter Value'
            }
            keyboardType={
              item.control_type === 'numeric'
                ? 'numeric'
                : item.control_type === 'integer'
                ? 'phone-pad'
                : 'default'
            }
            value={item?.value}
            onChangeText={text => onChangeTextHandler(text, item)}
          />
        ) : (
          <View>
            <TouchableOpacity
              onPress={() =>
                showDatePicker(
                  index,
                  item.field_id,
                  // text,
                  item,
                )
              }
              style={styles.addInputStyle(
                emptyRequiredFields,
                item?.field_id,
                fontSize,
              )}>
              <View
                style={{
                  flexDirection: 'row', // Align items horizontally
                  // justifyContent: 'center',
                  // alignItems: 'center',
                  height: 36,
                  marginTop: 5,
                  width: (WINDOWWIDTH * 95) / 100,
                }}>
                <Icon name="calendar" size={18} color="gray" />
                <Text style={{marginRight: 8}}>
                  {' '}
                  {/* Add margin for spacing */}
                  {item?.value ? item.value : 'Select Date'}
                </Text>

                {/* Adjust icon size and color */}
              </View>
              {/* <View
                                            style={{
                                              justifyContent: 'center',
                                              alignItems: 'center',
                                              height: 36,
                                            }}>
                                            <Text>
                                              {item?.value
                                                ? item.value
                                                : 'Select Date'}
                                            </Text>
                                          </View> */}
            </TouchableOpacity>
          </View>
        )}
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
          {item.manufacturer_name}
        </Text>
      </View>
    );
  };

  // renderStatusitem

  const renderStatusitem = (item, index, isSelected) => {
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem}>
        <Text
          style={
            isSelected
              ? EquipmentInfoStyles.selectedItemText
              : EquipmentInfoStyles.itemText
          }>
          {item.status}
        </Text>
      </View>
    );
  };

  const takePicture = async camera => {
    try {
      const options = {quality: 0.5, base64: true};
      const dataI = await camera.takePictureAsync(options);

      setImage(true);
      setscanData(dataI.uri);
      handleclose();
      return (
        <View>
          <Image source={{uri: data.uri}} />
        </View>
      );
    } catch (error) {}
  };
  const convertToDateFormat = date => {
    if (!date) return ''; // Handle null/undefined

    // Adjust parsing based on the actual format
    const parsedDate = moment(
      date,
      ['YYYY/MM/DD', 'YYYY-MM-DD', 'MM/DD/YYYY'],
      true,
    ); // Try multiple formats

    return parsedDate.isValid() ? parsedDate.format('MM/DD/YY') : ''; // Return formatted date or fallback
  };
  // const recognizeText = async imageUri => {
  //   try {
  //     const result = await TextRecognition.recognize(imageUri);

  //     const recognizedText = result.blocks.map(block => block.text).join('\n');
  //     setText(recognizedText);
  //     const modelMatch = result.text.match(
  //       /(?:MODEL|MODEL #|MODEL NUM|MODEL N|MODEL NM|MODEL NO|MODEL NUMBER|M\/N|M -|M :|M |M\/NUM)\s*[:\-]?\s*(.*)/i,
  //     );
  //     if (modelMatch && modelMatch[1]) {
  //       const modelValue = modelMatch[1].trim();

  //       setModel(modelValue);
  //     } else {
  //     }
  //     const serialMatch = result.text.match(
  //       /(?:Serial\s*No\.?|S(?:I|N)?No\.?)\s*[:\-\.]?\s*([A-Z0-9\-]+)/i,
  //     );
  //     if (serialMatch && serialMatch[1]) {
  //       const serialValue = serialMatch[1].trim();

  //       setSerial(serialValue);
  //     } else {
  //     }
  //     // ToastAndroid.show('Text: ' + recognizedText, ToastAndroid.LONG);
  //     // ToastAndroid.show('Text: Additional', ToastAndroid.LONG);
  //   } catch (error) {
  //     // ToastAndroid.show('text...', ToastAndroid.SHORT);
  //   }
  // };

  return (
    <View style={EquipmentInfoStyles.container}>
      <ScrollView automaticallyAdjustKeyboardInsets={true}>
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
                <View style={EquipmentUiStyles.EquipView(orientation)}>
                  <View>
                    <Text style={EquipmentUiStyles.headingText(fontSize)}>
                      {equipementUI_keys.Equipment_ID}
                      <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                        {' '}
                        *
                      </Text>
                    </Text>
                  </View>

                  <View
                    style={EquipmentUiStyles.custnameInputView(orientation)}>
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
                <View style={EquipmentUiStyles.EquipView(orientation)}>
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
                    {/* <Dropdown
                      style={styles.dropdown(
                        highlightedFields,
                        equipementUI_keys.Equipment_Type,
                      )}
                      placeholderStyle={styles.placeholderStyle(fontSize)}
                      selectedTextStyle={styles.selectedTextStyle(fontSize)}
                      labelField={equipementUI_keys.EquipDropdownlabel}
                      valueField={equipementUI_keys.EquipDropdownvalue}
                      iconStyle={styles.iconStyle}
                      data={equipTypeArr}
                      value={equipType}
                      maxHeight={180}
                      placeholder={'Please select type'}
                      onChange={handleDropdownChange}
                      renderItem={renderItemPartNum}
                    /> */}

                    <Dropdown
                      style={styles.dropdown(
                        highlightedFields,
                        equipementUI_keys.Equipment_Type,
                      )}
                      placeholderStyle={styles.placeholderStyle(fontSize)}
                      selectedTextStyle={styles.selectedTextStyle(fontSize)}
                      inputSearchStyle={styles.inputSearchStyle}
                      iconStyle={styles.iconStyle}
                      data={equipTypeArr}
                      value={equipType}
                      search
                      maxHeight={300}
                      labelField={equipementUI_keys.EquipDropdownlabel}
                      valueField={equipementUI_keys.EquipDropdownvalue}
                      placeholder={'Please select type'}
                      searchPlaceholder="Search..."
                      onChange={handleDropdownChange}
                      renderItem={renderItemPartNum}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <View>
                <View style={EquipmentUiStyles.EquipView(orientation)}>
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
                        orientation,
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
                <View style={EquipmentUiStyles.EquipView(orientation)}>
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
                    {/* <Dropdown
                      style={styles.dropdown(
                        highlightedFields,
                        equipementUI_keys.Equipment_Manufacturer_Code,
                      )}
                      placeholderStyle={styles.placeholderStyle(fontSize)}
                      selectedTextStyle={styles.selectedTextStyle(fontSize)}
                      iconStyle={styles.iconStyle}
                      data={manfArr}
                      maxHeight={180}
                      labelField={equipementUI_keys.Manufacturelabel}
                      valueField={equipementUI_keys.Manufacturevalue}
                      value={manufactureID}
                      placeholder={equipementUI_keys.Manufacturer_Placeholder}
                      onChange={item => {
                        const higlitField = highlightedFields.filter(
                          it =>
                            it !==
                            equipementUI_keys.Equipment_Manufacturer_Code,
                        );
                        setHighlightedFields(higlitField);
                        setManfactureID(item);
                      }}
                      renderItem={renderManufactureitem}
                    /> */}

                    <Dropdown
                      style={styles.dropdown(
                        highlightedFields,
                        equipementUI_keys.Equipment_Manufacturer,
                      )}
                      placeholderStyle={styles.placeholderStyle(fontSize)}
                      selectedTextStyle={styles.selectedTextStyle(fontSize)}
                      inputSearchStyle={styles.inputSearchStyle}
                      iconStyle={styles.iconStyle}
                      data={manfArr}
                      search
                      maxHeight={300}
                      labelField={equipementUI_keys.Manufacturelabel}
                      valueField={equipementUI_keys.Manufacturevalue}
                      placeholder={equipementUI_keys.Manufacturer_Placeholder}
                      searchPlaceholder="Search..."
                      value={manufactureID}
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

              {openCamera && (
                // <CameraModal
                //   handleCameraModal={() => openCamera}
                //   handleCameraCloseModal={openCamera}
                //   // navigation={navigation}
                //   // route={route}
                //   scandata={true}
                //   takePicture={takePicture}
                //   // switchCameraFun={switchCameraFun}
                //   // cameraFlip={cameraSwitch}
                // />
                <RNCamera
                  style={styles.fullScreenCamera}
                  type={RNCamera.Constants.Type.back}
                  captureAudio={false}>
                  {({camera, status}) => {
                    if (status !== 'READY') return <View />;
                    return (
                      <View style={styles.cameraButtonContainer}>
                        <TouchableOpacity
                          onPress={() => takePicture(camera)}
                          style={styles.cameraButton}>
                          <Text>Scan</Text>
                        </TouchableOpacity>

                        {/* <TouchableOpacity
                          onPress={handleclose}
                          // onPress={() => takePicture(camera)}
                          style={styles.cameraButton}>
                          <Text>close</Text>
                        </TouchableOpacity> */}
                      </View>
                    );
                  }}
                </RNCamera>
              )}
              {/* <TouchableOpacity onPress={() => setCameraVisible(true)}>
                <View
                  style={{
                    height: 30,
                    width: (WINDOWWIDTH * 90) / 100,
                    borderWidth: 1,
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginLeft: 20,
                    marginTop: 20,
                    // paddingHorizontal: 20,
                  }}>
                  <Text>Camera</Text>
                </View>
              </TouchableOpacity> */}

              <View>
                <View style={EquipmentUiStyles.EquipView(orientation)}>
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
                    style={EquipmentUiStyles.custnamescanInputView(
                      highlightedFields,
                      equipementUI_keys.Model_Number,
                      model,
                    )}>
                    <View style={EquipmentUiStyles.textinputIcon}>
                      <TextInput
                        style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                        placeholder={equipementUI_keys.ModelNumber_Placeholder}
                        value={model ? model : String(equipModel)}
                        onChangeText={text => {
                          const higlitField = highlightedFields.filter(
                            it => it !== equipementUI_keys.Model_Number,
                          );
                          setHighlightedFields(higlitField);
                          setEquipModel(text);
                          setModel(text);
                        }}
                      />
                    </View>
                  </View>
                </View>
              </View>

              <View>
                <View style={EquipmentUiStyles.EquipView(orientation)}>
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
                    style={EquipmentUiStyles.custserialnameInputView(
                      highlightedFields,
                      equipementUI_keys.Serial_Number,
                      serial,
                    )}>
                    <View style={EquipmentUiStyles.textinputIcon}>
                      <TextInput
                        style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                        placeholder={equipementUI_keys.SerialNumber_Placeholder}
                        value={serial ? serial : String(equipSeqNo)}
                        onChangeText={text => {
                          const higlitField = highlightedFields.filter(
                            it => it !== equipementUI_keys.Serial_Number,
                          );
                          setHighlightedFields(higlitField);
                          setEquipSeqNo(text);
                          setSerial(text);
                        }}
                      />
                    </View>
                  </View>
                </View>
              </View>
              <View>
                <View style={EquipmentUiStyles.EquipView(orientation)}>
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
                      {/* <TextInput
                        style={[
                          EquipmentUiStyles.eqptIdView(fontSize),
                          {height: equipNote.length > 0 ? 18+inputHeight : 36},
                        ]}
                        placeholder={equipementUI_keys.Note_Placeholder}
                        value={equipNote}
                        multiline={true}
                        onContentSizeChange={e =>
                          setInputHeight(e.nativeEvent.contentSize.height)
                        }
                        onChangeText={text => {
                          const higlitField = highlightedFields.filter(
                            it => it !== equipementUI_keys.Note,
                          );
                          setHighlightedFields(higlitField);
                          setEquipNote(text);
                        }}
                      /> */}
                      <TextInput
                        style={[
                          EquipmentUiStyles.eqptIdView(fontSize),
                          {
                            height: equipNote.length > 0 ? inputHeight : 36,
                          },
                        ]}
                        placeholder={equipementUI_keys.Note_Placeholder}
                        value={equipNote}
                        multiline={true}
                        onContentSizeChange={e =>
                          setInputHeight(e.nativeEvent.contentSize.height)
                        }
                        onChangeText={text => {
                          if (text.length > 480) {
                            Alert.alert(
                              'Character Limit Exceeded',
                              'You can only enter up to 500 characters.',
                            );
                          } else {
                            const higlitField = highlightedFields.filter(
                              it => it !== equipementUI_keys.Note,
                            );
                            setHighlightedFields(higlitField);
                            setEquipNote(text);
                          }
                        }}
                        maxLength={480} // Optional: Can still use this as a soft limit
                      />
                    </View>
                  </View>
                </View>
              </View>

              <View>
                <View style={EquipmentUiStyles.EquipView(orientation)}>
                  <View>
                    <Text style={EquipmentUiStyles.headingText(fontSize)}>
                      Install Date :
                      <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                        {' '}
                        *
                      </Text>
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => {
                      handleDatePickerModal();
                    }}
                    style={EquipmentUiStyles.custnameInputView(
                      highlightedFields,
                      equipementUI_keys.Install_Date,
                      orientation,
                    )}>
                    <View
                      pointerEvents="none"
                      style={{...EquipmentUiStyles.textinputIcon}}>
                      <TextInput
                        style={EquipmentUiStyles.eqptIdView(fontSize)}
                        editable={false}
                        placeholder={'Select Install Date'}
                        // value={String(installDate)}
                        value={convertToDateFormat(String(installDate))}
                        onChangeText={text => {
                          const higlitField = highlightedFields.filter(
                            it => it !== equipementUI_keys.Install_Date,
                          );

                          setHighlightedFields(higlitField);
                        }}
                      />
                      <View style={CreateWoUiStyles.edgeiconStyle}>
                        <Icon
                          name={'calendar'}
                          size={increaseIconSize(
                            IconSizes.LITTLESMALL,
                            iconSize,
                          )}
                          color={'gray'}
                        />
                      </View>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              <View>
                <View style={EquipmentUiStyles.EquipView(orientation)}>
                  <View>
                    <Text style={EquipmentUiStyles.headingText(fontSize)}>
                      Warranty Date :
                      <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                        {' '}
                        *
                      </Text>
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => {
                      handleDatePickerModalWarranty();
                    }}
                    style={EquipmentUiStyles.custnameInputView(
                      highlightedFields,
                      equipementUI_keys.Warranty_Date,
                      orientation,
                    )}>
                    <View
                      pointerEvents="none"
                      style={EquipmentUiStyles.textinputIcon}>
                      <TextInput
                        style={EquipmentUiStyles.eqptIdView(fontSize)}
                        editable={false}
                        placeholder={'Select Warranty Date'}
                        // value={String(warrantyDate)}
                        value={convertToDateFormat(String(warrantyDate))}
                        onChangeText={text => {
                          const higlitField = highlightedFields.filter(
                            it => it !== equipementUI_keys.Warranty_Date,
                          );

                          setHighlightedFields(higlitField);
                        }}
                      />
                      <View style={CreateWoUiStyles.edgeiconStyle}>
                        <Icon
                          name={'calendar'}
                          size={increaseIconSize(
                            IconSizes.LITTLESMALL,
                            iconSize,
                          )}
                          color={'gray'}
                        />
                      </View>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              <View>
                <View style={EquipmentUiStyles.EquipView(orientation)}>
                  <View>
                    <Text style={EquipmentUiStyles.headingText(fontSize)}>
                      Status :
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
                        equipementUI_keys.Equipment_Status,
                      )}
                      placeholderStyle={styles.placeholderStyle(fontSize)}
                      selectedTextStyle={styles.selectedTextStyle(fontSize)}
                      iconStyle={styles.iconStyle}
                      data={statusArray}
                      maxHeight={180}
                      labelField={'status'}
                      valueField={'status'}
                      value={selectedStatus}
                      placeholder={'status'}
                      onChange={item => {
                        const higlitField = highlightedFields.filter(
                          it => it !== equipementUI_keys.Equipment_Status,
                        );
                        setHighlightedFields(higlitField);
                        setselectedStatus(item);
                      }}
                      renderItem={renderStatusitem}
                    />
                  </TouchableOpacity>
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
              initialNumToRender={addtionalFields?.length}
              keyExtractor={item => item?.field_id}
              renderItem={renderItemFun}
            />
          )}
          <View style={EquipmentInfoStyles.buttonSubView} />
        </View>
        <DateTimePickerModal
          isVisible={datePickerModalVisible}
          mode={Strings.DATEE}
          onConfirm={handleDateConfirm}
          // maximumDate={maxDate}
          onCancel={() => handleDatePickerModal()}
        />

        <DateTimePickerModal
          isVisible={warrantyDatePickerModalVisible}
          mode={Strings.DATEE}
          onConfirm={handleDateConfirmWarranty}
          // maximumDate={maxDate}
          onCancel={() => handleDatePickerModalWarranty()}
        />
        <DateTimePickerModal
          isVisible={addfieldsDatePickerStatus}
          mode={Strings.DATEE}
          // date={new Date()} // Set the current time as default
          onConfirm={handleAddDateConfirm}
          onCancel={() => handleAddFieldDateModal()}
        />
      </ScrollView>
    </View>
  );
};

export default EquipementUI;

const styles = StyleSheet.create({
  placeholderStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    alignSelf: alignProps.SELFCENTER,
    color: Colors.gray6,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPRO,
    paddingLeft: 10,
  }),
  selectedTextStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    alignSelf: alignProps.SELFCENTER,
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPRO,
    paddingLeft: 10,
  }),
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
    // marginLeft: 2,
    paddingHorizontal: 5,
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
    width: '98%',
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 6,
  },
  addItemTextStyle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.14,
    color: Colors.details,
    marginLeft: 8,
    width: '35%',
    // textAlign: 'center',
  }),
  addInputStyle: (emptyRequiredFields, field, fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.14,
    color: Colors.details,
    width: '70%',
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
    // width: (WINDOWWIDTH * 93) / 100,
    height: 40,
    justifyContent: JustifyContentProps.FLEXSTART,
    borderRadius: 7,
    alignItems: alignProps.ITEMSCENTER,
    // alignSelf: 'center',
    marginTop: 5,
    borderWidth: 1,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
  }),

  dropdownmanufacturer: (highlightedFields, field) => ({
    width: '99%',
    height: 40,
    // justifyContent: JustifyContentProps.FLEXSTART,
    borderRadius: 7,
    // alignItems: alignProps.ITEMSCENTER,
    // alignSelf: 'center',
    marginTop: 5,
    borderWidth: 1,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
  }),

  fullScreenCamera: {
    // width: WINDOWWIDTH,
    // height: WINDOWHEIGHT,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  openCameraButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    zIndex: 2,
  },
  cameraIcon: {
    width: 50,
    height: 50,
  },
  cameraButtonContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: 20,
  },
  cameraButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
