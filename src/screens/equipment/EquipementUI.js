import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Image,
  StyleSheet,
  FlatList,
  Alert,
} from 'react-native';
import React, {useEffect, useState} from 'react';
import EquipmentInfoStyles from './info/EquipmentInfoStyles';
import moment from 'moment';
import {
  FilterDate,
  Varaitions,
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

import useIsConnected from '../../components/atoms/useIsConnected';
import {Uuid} from '../../services/Uuid';
// import {RNCamera} from 'react-native-camera';

import {HandleModeChange} from '../../utils/OrientationChange';
import Strings from '../../utils/Strings';
import CreateWoUiStyles from '../workorder/workorder/createWo/CreateWoUiStyles';

import {WorkOrderUseContext} from '../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import BrowseDropdown from '../../utils/BrowseDropdown';
import RNFS from 'react-native-fs';
import {
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
} from '@google/generative-ai';
import DocumentScanner from 'react-native-document-scanner-plugin';

let previousDate = new Date();
let previousWarrentyDate = new Date();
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
  console.log(equipObject, 'ajfhwoeusmnoiufh');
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
  const [browseData, setbrowseData] = useState([]);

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

  // const [previousDate, setPreviousDate] = React.useState(new Date());
  // const [previousWarrentyDate, setpreviousWarrentyDate] = React.useState(
  //   new Date(),
  // );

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
    // setPreviousDate(dateVal);
    previousDate = dateVal;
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
    previousWarrentyDate = dateVal;
    // setpreviousWarrentyDate(dateVal);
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

  useEffect(() => {
    if (
      IsConnected === true &&
      params?.type === 'Add' &&
      params?.screen !== 'Duplicate_Equipment'
    ) {
      setEquipID(0);
    } else if (
      IsConnected === false &&
      params?.type === 'Add' &&
      params?.equipObj?.equipment_id === undefined &&
      params?.screen !== 'Duplicate_Equipment'
    ) {
      setEquipID(uuid);
    } else if (
      IsConnected === false &&
      params?.equipObj?.equipment_id !== '' &&
      params?.screen !== 'Duplicate_Equipment'
    ) {
      setEquipID(params?.equipObj?.equipment_id);
    } else if (
      IsConnected === false &&
      clientId !== '' &&
      params?.type === 'Edit' &&
      params?.screen !== 'Duplicate_Equipment'
    ) {
      setEquipID(clientId);
    } else if (
      IsConnected === true &&
      data?.equipObj?.equipment_id !== '' &&
      params?.type === 'Edit' &&
      params?.screen !== 'Duplicate_Equipment'
    ) {
      setEquipID(data?.equipObj?.equipment_id);
    } else if (
      params?.screen === 'Duplicate_Equipment' &&
      params?.type === 'Add' &&
      IsConnected === false
    ) {
      setEquipID(uuid);
    } else if (
      params?.screen === 'Duplicate_Equipment' &&
      params?.type === 'Add' &&
      IsConnected === true
    ) {
      setEquipID(0);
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

  const handleDropdownChange = value => {
    const higlitField = highlightedFields.filter(
      it => it !== equipementUI_keys.Equipment_Type,
    );
    setHighlightedFields(higlitField);
    setEquipType(value);
  };

  const handleBrowseDropdown = value => {
    const higlitField = highlightedFields.filter(
      it => it !== equipementUI_keys.Browse,
    );
    setHighlightedFields(higlitField);
    setbrowseData(value);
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
        equipment_id:
          params?.type === 'Add'
            ? IsConnected
              ? 0
              : equipID
            : !isNaN(equipID)
            ? Math.trunc(equipID)
            : equipID,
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
        // browse: browseData.name,
      };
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
    return () => {
      // This function is called when the component unmounts or re-renders
      previousDate = new Date();
      previousWarrentyDate = new Date();
    };
  }, [setInputObject]);

  const getEquipTypeandManufacture = React.useCallback(async () => {
    setEquipTypeArr(equipement_type);
    setManfArr(manufacture_type);

    if (data?.equipObj) {
      setGetData(data?.equipObj);
      // setEquipID(equipObject?.equipment_id);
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
      if (emptyRequiredFields.length > 0) {
        const higlitField = emptyRequiredFields.filter(
          it => it !== item?.field_id,
        );
        setEmptyRequiredFields(higlitField);
      }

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
    setTimeout(() => handleAddFieldDateModal(), 100);
    // handleAddFieldDateModal();
  };

  const handleAddDateConfirm = date => {
    const formattedDate = new Intl.DateTimeFormat('en-US').format(date);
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
          item?.active === true && item?.browsecheck === true ? (
            <View
              style={{
                marginLeft: 10,
                marginTop: 4,
                width:
                  orientation === Varaitions.LANDSCAPE
                    ? (WINDOWHEIGHT * 55) / 100
                    : (WINDOWWIDTH * 64) / 100,
              }}>
              <BrowseDropdown
                browseData={item}
                validationError={emptyRequiredFields?.includes(item?.field_id)}
                handleDropdownChange={handleBrowseDropdown}
                onChangeTextUpdate={onChangeTextHandler}
              />
            </View>
          ) : (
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
                  : item.control_type === 'Character'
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
          )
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
                  flexDirection: 'row',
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
              </View>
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
    if (!date) return '';

    const parsedDate = moment(
      date,
      ['YYYY/MM/DD', 'YYYY-MM-DD', 'MM/DD/YYYY'],
      true,
    );

    return parsedDate.isValid() ? parsedDate.format('MM/DD/YY') : '';
  };

  /*START OCR IMPLEMENTATION */

  const [scannedImage, setScannedImage] = useState();
  React.useEffect(() => {
    const processScanner = async () => {
      try {
        const {scannedImages} = await DocumentScanner.scanDocument();

        // let scannedImages=["asfasdf","dsfadfasdfas"]
        if (
          scannedImages &&
          scannedImages.length > 0 &&
          typeof scannedImages[0] === 'string'
        ) {

          const base64Image = await RNFS.readFile(scannedImages[0], 'base64');
          await RNFS.unlink(scannedImages[0]);
          openCamera = false;
          await recognizeText(base64Image, scannedImages[0]);
        } else {
          Alert.alert('No documents found');
        }
      } catch (error) {
        console.error('Scanner Error:', error);
        Alert.alert('Scanner Error', error.message || 'ERROR.');
      } finally {
        openCamera = false;
      }
    };

    if (openCamera) {
      processScanner();
    }
  }, [openCamera]);
  const recognizeText = async (base64Image, uri) => {
    try {
      console.log('scanning');
      const serialNumberRegex =
        /\b(?:S\/N|SERIAL\s*(?:NO\.?|NUMBER|#)?|SERIAL\s*#?)\s*[:\-]?\s*([A-Z0-9\-]+)/i;
 
      const modelRegex =
        /\b(?:MODEL|MODEL\s*NO\.?|MODEL\s*NUMBER|MOD\.?\s*NO\.?|M\/N)\s*[:\-]?\s*([A-Z0-9\-]+)/i;
 
      const locationRegex =
        /\b(?:Location|LOC|Manufactured\s*In|Assembled\s*In|Made\s*In)\s*[:\-]?\s*([A-Za-z0-9\s\-.,]+)/i;
      //     const serialNumberRegex =
      // /(?:\bSerial(?:\s*(?:No\.?|Number)?)|S\/N|Serial\s*#|SER\s*NO\.?|SERIAL\s*ID|SN\s*[:\-]?|S\s*[-:]?\s?(?![A-Z]))\s*[:\-]?\s*([A-Z0-9\-]+)/i;
 
      // const modelRegex = /\b(?:MODEL\b|MODEL\s*#|MODEL\s*NUM|MODEL\s*N(?![^\s])|MODEL\s*NM|MODEL\s*NO|MODEL\s*NUMBER|MOD\.?\s*NO\.?|MOD\.?NO\.?|M\/N\b|M\s*[-:]?\s?(?!FR|OT|OT\.|FR\.|T))\s*[:\-]?\s*([A-Z0-9\-]+)/i;
      const safetySettings = [
        {
          category: HarmCategory.HARM_CATEGORY_HARASSMENT,
          threshold: HarmBlockThreshold.BLOCK_NONE,
        },
        {
          category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
          threshold: HarmBlockThreshold.BLOCK_NONE,
        },
        // { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
        {
          category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
          threshold: HarmBlockThreshold.BLOCK_NONE,
        },
        // { category: HarmCategory.HARM_CATEGORY_CIVIC_INTEGRITY, threshold: HarmBlockThreshold.BLOCK_NONE }
      ];
      const genAI = new GoogleGenerativeAI(
        'AIzaSyA_sVYR4A8Ffzqu1smTtA1YeCtrzNEVrqM',
      );
      const generativeModel = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        safetySettings: safetySettings,
      });
 
      try {
        const imageData = {
          inlineData: {
            data: base64Image,
            mimeType: 'image/jpg',
          },
        };
 
        // const prompt =
        //   'Inspect the equipment label plate to extract the features and specifications. ' +
        //   'Provide the extracted information for each identified feature or specification ' +
        //   'in an json array of objects with the key value pairs.  Only return a valid json response ' +
        //   'without code block markers';
        const prompt =
          'Extract the following details from the equipment label plate: **Model Number, Serial Number, Location, and Manufacturer**. ' +
          'The **Location** refers to any mention of where the equipment is installed, stored, or used (e.g., city, state, facility name, or address). ' +
          'The **Manufacturer** refers to the company that produced the equipment. ' +
          'Return the extracted information as a **valid JSON object** with these exact keys: ' +
          '{"Model Number": "<value>", "Serial Number": "<value>", "Location": "<value>", "Manufacturer": "<value>"}. ' +
          'If any value is missing, attempt to infer it from nearby text. If still not found, set it as "". ' +
          'Do not include any extra text, explanations, or code block markers.';
 
        const result = await generativeModel.generateContent([
          prompt,
          imageData,
        ]);
 
        const resultJsonString = await result.response.text();
        const cleanedJsonString = resultJsonString
          .trim()
          .replace(/^```json|```$/g, '');
        // const resultObject = JSON.parse(cleanedJsonString);
        const resultObject = JSON.parse(cleanedJsonString);
        console.log(resultJsonString, 'resultJsonString', resultObject);
        Object.entries(resultObject).forEach(([key, value]) => {
          if (modelRegex.test(key)) {
            setEquipModel(value);
            setModel(value);
          }
 
          if (serialNumberRegex.test(key)) {
            setEquipSeqNo(value);
            setSerial(value);
          }
          if (locationRegex.test(key)) {
            setEquipLoc(value);
          }
        });
        // setExtractedText(resultJsonString);
      } catch (error) {
        console.error('Error analyzing image:', error);
      }
 
      // const pickImageGallery = async () => {
      //   const options = {
      //     mediaType: 'photo',
      //     quality: 1,
      //     selectionLimit: 1,
      //     includeBase64: true,
      //   };
 
      //   return new Promise((resolve, reject) => {
      //     launchImageLibrary(options, response => {
      //       if (response.didCancel) {
      //         reject('User cancelled image picker');
      //       } else if (response.error) {
      //         reject(response.error);
      //       } else if (response.assets) {
      //         const asset = response.assets[0];
      //         performTextRecognition(asset.uri);
 
      //         // setImages(asset.uri);
      //         // resolve(asset.uri);
      //       }
      //     });
      //   });
      // };
 
      // const pickImageCamera = async () => {
      //   const options = {
      //     mediaType: 'photo',
      //     quality: 1,
      //     includeBase64: true,
      //   };
 
      //   return new Promise((resolve, reject) => {
      //     launchCamera(options, response => {
      //       if (response.didCancel) {
      //         reject('User cancelled camera picker');
      //       } else if (response.error) {
      //         reject(response.error);
      //       } else if (response.assets) {
      //         const asset = response.assets[0];
      //         // performTextRecognition(asset.uri);
      //         callGoogleVisionApi(asset.base64);
      //         // setImages(asset.uri);
      //         // resolve(asset.uri);
      //       }
      //     });
      //   });
      // };
 
      // const callGoogleVisionApi = async base64Data => {
      //   try {
      //     const imageData = {
      //       inlineData: {
      //         data: base64Data,
      //         mimeType: 'image/jpg',
      //       },
      //     };
 
      //     const prompt =
      //       'Inspect the equipment label plate to extract the features and specifications. ' +
      //       'Provide the extracted information for each identified feature or specification ' +
      //       'in an json array of objects with the key value pairs.  Only return a valid json response ' +
      //       'without code block markers.';
 
      //     const result = await generativeModel.generateContent([
      //       prompt,
      //       imageData,
      //     ]);
 
      //     const resultJsonString = result.response.text();
 
      //     const resultObject = JSON.parse(resultJsonString);
      //     setExtractedText(resultJsonString);
      //   } catch (error) {
      //     console.error('Error analyzing image:', error);
      //   }
      // };
 
      // const performTextRecognition = async imageUri => {
      //   const textReconResult = await TextRecognition.recognize(imageUri);
 
      //   const result = {
      //     serialNumber: 'not found',
      //     modelNumber: 'not found',
      //   };
 
      //   const modelMatch = textReconResult.text.match(modelRegex);
      //   if (modelMatch && modelMatch[1]) {
      //     const modelValue = modelMatch[1].trim();
      //     console.log(`The model is: ${modelValue}`);
      //     result.modelNumber = modelValue;
      //   } else {
      //     console.log('Model Number Not Found');
      //   }
 
      //   const serialMatch = textReconResult.text.match(serialNumberRegex);
      //   if (serialMatch && serialMatch[1]) {
      //     const serialValue = serialMatch[1].trim();
 
      //     result.serialNumber = serialValue;
      //   } else {
      //   }
 
      //   setExtractedText(JSON.stringify(result));
      // };
    } catch (error) {
      console.log(error);
      // ToastAndroid.show('text...', ToastAndroid.SHORT);
    }
  };

  /*END OCR IMPLEMENTATION */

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
                      search={equipTypeArr.length > 5}
                      maxHeight={260}
                      labelField={equipementUI_keys.EquipDropdownlabel}
                      valueField={equipementUI_keys.EquipDropdownvalue}
                      placeholder={'Please select type'}
                      searchPlaceholder="Search type"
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
                      search={manfArr?.length > 5}
                      maxHeight={260}
                      labelField={equipementUI_keys.Manufacturelabel}
                      valueField={equipementUI_keys.Manufacturevalue}
                      placeholder={equipementUI_keys.Manufacturer_Placeholder}
                      searchPlaceholder="Search Manufacturer"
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

              {openCamera &&
                // <RNCamera
                //   style={styles.fullScreenCamera}
                //   type={RNCamera.Constants.Type.back}
                //   captureAudio={false}>
                //   {({camera, status}) => {
                //     if (status !== 'READY') return <View />;
                //     return (
                //       <View style={styles.cameraButtonContainer}>
                //         <TouchableOpacity
                //           onPress={() => takePicture(camera)}
                //           style={styles.cameraButton}>
                //           <Text>Scan</Text>
                //         </TouchableOpacity>

                //         {/* <TouchableOpacity
                //           onPress={handleclose}
                //           // onPress={() => takePicture(camera)}
                //           style={styles.cameraButton}>
                //           <Text>close</Text>
                //         </TouchableOpacity> */}
                //       </View>
                //     );
                //   }}
                // </RNCamera>
                null}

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
                      <TextInput
                        style={[
                          EquipmentUiStyles.eqptIdView(fontSize),
                          {
                            height:
                              equipNote?.length > 0 ? 18 + inputHeight : 36,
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
                        maxLength={480}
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
                      Status:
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
                Additional Fields:
              </Text>
              <View style={styles.MarginProp}>
                <Text style={styles.StarMandate}> *</Text>
              </View>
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
          date={new Date(previousDate)}
              display="inline"
          // maximumDate={maxDate}
          onCancel={() => handleDatePickerModal()}
        />

        <DateTimePickerModal
          isVisible={warrantyDatePickerModalVisible}
          mode={Strings.DATEE}
          onConfirm={handleDateConfirmWarranty}
              display="inline"
          // maximumDate={maxDate}
          date={new Date(previousWarrentyDate)}
          onCancel={() => handleDatePickerModalWarranty()}
        />
        <DateTimePickerModal
          isVisible={addfieldsDatePickerStatus}
          mode={Strings.DATEE}
              display="inline"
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
    width: '45%',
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
    width: '65%',
    height: 36,
    marginLeft: 10,
    // paddingHorizontal: 30,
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
    // justifyContent: JustifyContentProps.FLEXSTART,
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
  MarginProp: {
    marginRight: 5,
  },
  StarMandate: {
    color: 'red',
    marginTop: 3,
  },
});
