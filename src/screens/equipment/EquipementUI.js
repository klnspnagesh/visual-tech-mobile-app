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
  ActivityIndicator,
  Modal,
} from 'react-native';
import React, {useEffect, useState} from 'react';
import EquipmentInfoStyles from './info/EquipmentInfoStyles';
import moment from 'moment';
import {
  GEMINI_VERSION,
  GoogleGenerativeAI_KEY,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  equipementUI_keys,
  equipement_type,
  manufacture_type,
  notesTagsTypes,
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
  LibraryCategories,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';

import {useFontSize} from '../../components/FontSizeContext';
import CommonEquipObj from './CommonEquipObj';

import useIsConnected from '../../components/atoms/useIsConnected';
import {generateUuidGlobal, Uuid} from '../../services/Uuid';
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
import {saveUserInLocalStorageAsync} from '../../services/LocalStorage';
import LibraryStyles from '../library/LibraryStyles';
import ImageFilled from '../../assets/Images/Galleryimg.png';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import db from '../../sqlDatabase/SqliteMainDb';
import {
  ReadFilesFromLocalStorage,
  storeLocalDeviceAttachments,
} from '../../services/LocalDeviceStorage';
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';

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
  openCamera,
}) => {
  const ContextData = WorkOrderUseContext();
  const {handleAddFieldDateModal, addfieldsDatePickerStatus} = ContextData;
  const {fontSize, iconSize} = useFontSize();
  const [getData, setGetData] = React.useState({});
  const equipObject = data?.equipObj && CommonEquipObj(data?.equipObj);
  const paramsObj = params;
  const [equipID, setEquipID] = useState(0);
  const [equipLoc, setEquipLoc] = useState('');
  const [equipModel, setEquipModel] = useState('');
  const [equipSeqNo, setEquipSeqNo] = useState('');
  const [addtionalFields, setAdditionalFields] = useState([]);
  const [equipTypeArr, setEquipTypeArr] = useState([]);
  const [previousDate, setPreviousDate] = useState(new Date());
  const [previousWarrentyDate, setPreviousWarrentyDate] = useState(new Date());
  const [showEqTypeDropdown, setshowEqTypeDropdown] = useState(false);
  const [showManufactureDropdown, setshowManufactureDropdown] = useState(false);
  const [galleryAttachments, setGalleryAttachments] = React.useState([]);
  const [manfArr, setManfArr] = useState([]);
  const [equipNote, setEquipNote] = useState(equipObject?.note || '');
  const [InfoViewExpanded, setInfoViewExpanded] = React.useState(true);
  const [AddfieldsExpanded, setAddfieldsExpanded] = React.useState(true);
  const [Loading, setLoading] = React.useState(false);
  const [equipType, setEquipType] = useState({});
  const [manufactureID, setManfactureID] = useState({});
  const IsConnected = useIsConnected();
  const [model, setModel] = React.useState('');
  const [serial, setSerial] = React.useState('');
  const [installDate, setInstallDate] = useState('');
  const [datePickerModalVisible, setDatePicketModalVisible] = useState(false);
  const [filteredManufacturers, setFilteredManufacturers] = useState([]);
  const [filteredEquipTypes, setFilteredEquipTypes] = useState([]);
  const [warrantyDatePickerModalVisible, setWarrantyDatePicketModalVisible] =
    useState(false);
  const [GalleryExpanded, setGalleryExpanded] = React.useState(true);
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [warrantyDate, setWarrantyDate] = useState('');
  const [selectedAddFieldDate, setSelectedAddFieldDate] = React.useState({});
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [imageindex, setImageindex] = React.useState(0);
  const [WoImage, SetWoImage] = React.useState('');
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});
  const uuid = Uuid();

  const statusArray = [
    {status: 'Active', statusId: 1},
    {status: 'Inactive', statusId: 0},
  ];
  const [selectedStatus, setselectedStatus] = useState(statusArray[0]);
  const [equipmentLocationHeights, setEquipmentLocationHeights] =
    React.useState(equipLoc?.length ?? 36);
  const [inputHeight, setInputHeight] = useState(0);
  const [equipmentModelHeights, setEquipmentModelHeights] = React.useState(
    equipModel?.length ?? 36,
  );
  const [equipmentSerialHeights, setEquipmentSerialHeights] = React.useState(
    equipSeqNo?.length ?? 36,
  );
  const orientation = HandleModeChange();
  const [modalVisible, setModalVisible] = useState(false);

  const getWoEquipmentAttachments = React.useCallback(async () => {
    console.log(
      data?.equipObj?.equipment_id,
      notesTagsTypes.equipment,
      'aklfnasifjadlkjf',
    );
    if (data?.equipObj?.equipment_id !== undefined) {
      try {
        db.transaction(
          tx => {
            tx.executeSql(
              'SELECT * FROM attachment WHERE reference_id=? AND reference_type=?',
              [
                Math.trunc(data?.equipObj?.equipment_id),
                notesTagsTypes.equipment,
              ],
              async (_, results) => {
                if (results.rows.length > 0) {
                  let woEqptAttachments = [];

                  for (let i = 0; i < results.rows.length; i++) {
                    let rowItem = results.rows.item(i);
                    const content_type_compressed =
                      await ReadFilesFromLocalStorage(rowItem.path_url);
                    console.log(rowItem, 'adfjdfkdf???');
                    woEqptAttachments.push({
                      attachment_name: rowItem?.file_name,
                      attachment_type: rowItem?.file_type,
                      company_id: rowItem?.sponsor_id,
                      customer_id: rowItem?.customer_id,
                      equipment_id: rowItem?.reference_id,
                      file_type: rowItem?.file_type,
                      id: rowItem?.id,
                      reference_type: rowItem?.reference_type,
                      reference_id: rowItem?.reference_id,
                      technician_id: rowItem?.technician_id,
                      thumbnail: `data:${rowItem.file_type};base64,${content_type_compressed}`,
                      file_path: rowItem?.path_url,
                      original_file_path: rowItem?.original_path_url,
                      workorder_id: rowItem?.work_order_id,
                      workorder_step_id: rowItem?.workorder_step_id,
                      workorder_workflow_id: rowItem?.workorder_workflow_id,
                    });
                  }
                  console.log(woEqptAttachments, 'dslkfjsldkfj');
                  setGalleryAttachments(woEqptAttachments);
                } else {
                  console.log('No equipment attachments found.');
                }
              },
              (_, error) => {
                console.error('SQL execution error:', error);
                return true; // Signal that the error was handled
              },
            );
          },
          transactionError => {
            console.error('Transaction error:', transactionError);
          },
        );
      } catch (err) {
        console.error('Unexpected error in getWoEquipmentAttachments:', err);
      }
    } else {
      setGalleryAttachments([]);
    }
  }, [equipObject?.equipment_id]);

  const handleDateConfirm = dateVal => {
    const date = new Date(dateVal);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;
    setInstallDate(formattedDate);
    setPreviousDate(dateVal);
    handleDatePickerModal();
    const higlitField = highlightedFields.filter(
      it => it !== equipementUI_keys.Install_Date,
    );

    setHighlightedFields(higlitField);
  };

  const handleDateConfirmWarranty = dateVal => {
    const date = new Date(dateVal);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;
    setWarrantyDate(formattedDate);
    setPreviousWarrentyDate(dateVal);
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

  const handleBrowseDropdown = () => {
    const higlitField = highlightedFields.filter(
      it => it !== equipementUI_keys.Browse,
    );
    setHighlightedFields(higlitField);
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
      let equipment_id;

      if (params?.type === 'Add') {
        equipment_id = IsConnected ? 0 : equipID;
      } else if (!isNaN(equipID)) {
        equipment_id = Math.trunc(equipID);
      } else {
        equipment_id = equipID;
      }
      const inpObj = {
        equipment_id: equipment_id,

        customer_id: custNo !== undefined ? custNo : equipObject?.customer_id,
        equipment_type: equipType?.equipment_code || undefined,
        location: equipLoc,
        manufacturer_code: manufactureID?.manufacturer_code || undefined,
        //need to check add also offline need to check
        model_number: equipModel,
        note: equipNote,
        sequence_id: 0,
        serial_number: equipSeqNo,
        install_date: installDate,
        warranty_date: warrantyDate,
        active: selectedStatus?.statusId,
        unit_reference: equipObject?.unit_reference || 0,
        equipmentAdditionalField: addtionalFields,
        IsConnected: IsConnected,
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
    selectedStatus?.statusId,
  ]);

  React.useEffect(() => {
    setInputObject();
  }, [setInputObject]);

  const getEquipTypeandManufacture = React.useCallback(async () => {
    setEquipTypeArr(equipement_type);
    setManfArr(manufacture_type);
    setFilteredManufacturers(manufacture_type);
    setFilteredEquipTypes(equipement_type);

    if (data?.equipObj) {
      setGetData(data?.equipObj);
      setEquipLoc(equipObject?.location);
      setEquipModel(equipObject?.model_number);
      setEquipSeqNo(equipObject?.serial_number);
      setEquipNote(equipObject?.note);
      setManfactureID(equipObject?.manufacturer);
      setEquipType(equipObject?.name);
      setWarrantyDate(equipObject?.warranty_date);
      setInstallDate(equipObject?.installed_date);
      if (typeof equipObject?.active === 'object') {
        const val = statusArray?.find(
          it =>
            it?.status === equipObject?.active?.status ||
            it?.statusId === equipObject?.active?.statusId,
        );
        setselectedStatus(val);
      } else {
        Number(equipObject?.active) === 1
          ? setselectedStatus(statusArray[0])
          : setselectedStatus(statusArray[1]);
      }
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
    getWoEquipmentAttachments();
  }, [
    getAdditionalFieldsFun,
    getEquipTypeandManufacture,
    getWoEquipmentAttachments,
  ]);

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

  const showDatePicker = (index, field_id, item) => {
    setSelectedAddFieldDate({index: index, field_id: field_id, item: item});
    setTimeout(() => handleAddFieldDateModal(), 100);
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
            <Text
              style={{
                fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                color: Colors.black,
              }}>
              {item?.name}:{' '}
            </Text>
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
                width: orientation === Varaitions.LANDSCAPE ? '65%' : '65%',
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
              blurOnSubmit={true}
              multiline={true}
              paddingVertical={6}
              textAlign="left"
              textAlignVertical="top"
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
              placeholderTextColor={Colors.black}
              keyboardType={
                item.control_type === 'numeric'
                  ? 'numeric'
                  : item.control_type === 'integer'
                  ? 'phone-pad'
                  : 'default'
              }
              returnKeyType={
                item.control_type === 'numeric' ? 'done' : 'default'
              }
              value={item?.value}
              onChangeText={text => onChangeTextHandler(text, item)}
            />
          )
        ) : (
          <View
            style={{
              width: '65%',
              // backgroundColor: 'red',
              alignItems: 'center',
            }}>
            <TouchableOpacity
              onPress={() => showDatePicker(index, item.field_id, item)}
              style={styles.addInputdateStyle(
                emptyRequiredFields,
                item?.field_id,
                fontSize,
              )}>
              <View
                style={{
                  flexDirection: 'row',
                  height: 'auto',
                  alignItems: 'center',
                  // marginTop: 5,
                  // backgroundColor: 'red',
                  width: '100%',
                  // width: orientation === Varaitions.LANDSCAPE ? '98%' : '98%',
                }}>
                <Icon
                  name="calendar"
                  size={increaseIconSize(IconSizes.LITTLESMALL, iconSize)}
                  color="gray"
                />
                <Text
                  style={{
                    marginRight: 8,
                    color: Colors.black,
                    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                  }}>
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

  const renderStatusitem = (item, index, isSelected) => {
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem(orientation)}>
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

  const convertToDateFormat = date => {
    if (!date) return '';

    const parsedDate = moment(
      date,
      ['YYYY/MM/DD', 'YYYY-MM-DD', 'MM/DD/YYYY'],
      true,
    );

    return parsedDate.isValid() ? parsedDate.format('MM/DD/YY') : '';
  };

  React.useEffect(() => {
    const processScanner = async () => {
      setLoading(true);
      try {
        setLoading(true);
        const {scannedImages} = await DocumentScanner.scanDocument();
        if (
          scannedImages &&
          scannedImages.length > 0 &&
          typeof scannedImages[0] === 'string'
        ) {
          const base64Image = await RNFS.readFile(scannedImages[0], 'base64');

          openCamera = false;
          await recognizeText(base64Image, scannedImages[0]);
        } else {
          Alert.alert('No documents found');
        }
      } catch (error) {
        Alert.alert('Scanner Error', error.message || 'ERROR.');
      } finally {
        openCamera = false;
        setLoading(false);
      }
    };

    if (openCamera) {
      processScanner();
    }
  }, [openCamera]);
  const recognizeText = async (base64Image, _uri) => {
    try {
      const typeRegex =
        /\b(?:Type|Equipment\s*Type|Device\s*Type)\s*[:\-]?\s*([A-Za-z0-9\s\-]+)/i;

      const modelRegex =
        /\b(?:Model|Model\s*No\.?|Model\s*Number|Mod\.?\s*No\.?|M\/N)\s*[:\-]?\s*([A-Z0-9\-]+)/i;

      const serialNumberRegex =
        /\b(?:S\/N|Serial\s*(?:No\.?|Number|#)?|Serial\s*#?)\s*[:\-]?\s*([A-Z0-9\-]+)/i;

      const locationRegex =
        /\b(?:Location|LOC|Installed\s*At|Manufactured\s*In|Assembled\s*In|Made\s*In)\s*[:\-]?\s*([A-Za-z0-9\s\-.,]+)/i;

      const manufacturerRegex =
        /\b(?:Manufacturer|MFR|Produced\s*By|Made\s*By)\s*[:\-]?\s*([A-Za-z0-9\s\-.,&]+)/i;

      const installDateRegex =
        /\b(?:Install\s*Date|Installed\s*On|Installation\s*Date)\s*[:\-]?\s*(\d{2,4}[-/]\d{1,2}[-/]\d{1,4})/i;

      const warrantyDateRegex =
        /\b(?:Warranty\s*(?:Until|End|Expiry\s*Date|Expires\s*On)?)\s*[:\-]?\s*(\d{2,4}[-/]\d{1,2}[-/]\d{1,4})/i;

      const noteRegex =
        /\b(?:Note|Remarks|Comments?)\s*[:\-]?\s*([A-Za-z0-9\s\-.,]+)/i;

      const extraFieldRegexes = [
        /\b(?:Extra\s*Field\s*1|Field\s*1)\s*[:\-]?\s*([A-Za-z0-9\s\-.,]+)/i,
        /\b(?:Extra\s*Field\s*2|Field\s*2)\s*[:\-]?\s*([A-Za-z0-9\s\-.,]+)/i,
        /\b(?:Extra\s*Field\s*3|Field\s*3)\s*[:\-]?\s*([A-Za-z0-9\s\-.,]+)/i,
        /\b(?:Extra\s*Field\s*4|Field\s*4)\s*[:\-]?\s*([A-Za-z0-9\s\-.,]+)/i,
      ];
      const safetySettings = [
        {
          category: HarmCategory.HARM_CATEGORY_HARASSMENT,
          threshold: HarmBlockThreshold.BLOCK_NONE,
        },
        {
          category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
          threshold: HarmBlockThreshold.BLOCK_NONE,
        },
        {
          category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
          threshold: HarmBlockThreshold.BLOCK_NONE,
        },
      ];
      const genAI = new GoogleGenerativeAI(GoogleGenerativeAI_KEY);
      const generativeModel = genAI.getGenerativeModel({
        model: GEMINI_VERSION,
        safetySettings: safetySettings,
      });
      try {
        const imageData = {
          inlineData: {
            data: base64Image,
            mimeType: 'image/jpg',
          },
        };

        // Construct the full prompt with the formatted additionalFields
        // Step 1: Generate prompt based on dynamic additional fields
        const additionalFieldNames = addtionalFields
          .map(
            field =>
              `- ${field.name}: Search for this value even if labeled differently on the plate (e.g., abbreviation, unit, or synonym). In the output, always use this exact string for the 'name' field.`,
          )
          .join('\n');

        const dynamicPrompt = `
Extract the following details from the equipment label plate:
 
**Primary Fields to Extract:**
- Type (e.g., Air Conditioner, Generator, etc.)
- Model Number
- Serial Number
- Location (exactly where the equipment is manufactured, installed, stored, or used, e.g., city, room number, building, etc.)
- Manufacturer
- Install Date (if no Install Date is found, but a Manufacture Date is present, use it instead)
- Warranty Date (when the warranty expires)
- Note (any relevant extra information)
 
**Additional Fields to Search and Extract (if available):**
${additionalFieldNames}
 
**Format Dates as MM/DD/YYYY.**
If only month and year are provided (e.g., 03/2004), assume the first day of the month (e.g., 03/01/2004).
If only a year is provided (e.g., 2022), assume January 1st (e.g., 01/01/2022).
 
If any field is missing or undetected, return it as an empty string '""' instead of 'null'.
 
Return the extracted data as a JSON object with this exact structure:
 
{
  "Type": "<value>",
  "Model Number": "<value>",
  "Serial Number": "<value>",
  "Location": "<value>",
  "Manufacturer": "<value>",
  "Install Date": "<value>",
  "Warranty Date": "<value>",
  "Note": "<value>",
  "AdditionalFields": [
    {
      "field_id": 1,
      "control_type": "Character" | "Numeric" | "Text",
      "name": "extra_field_1",
      "value": "<value or preserved value>",
      "required": false,
      "order": 1,
      "active": true,
      "browse": 0 | 90,
      "browsecheck": false | true,
      "packcolumn": "<normalized_field_label>"
    }
  ]
}
`;

        const result = await generativeModel.generateContent([
          dynamicPrompt,
          imageData,
        ]);

        const resultJsonString = result.response.text();
        const cleanedJsonString = resultJsonString
          .trim()
          .replace(/^```json|```$/g, '');
        const resultObject = JSON.parse(cleanedJsonString);

        setEquipNote(resultObject['Note']);

        setEquipLoc(resultObject['Location']);
        const keysToRemove = [];

        if (resultObject['Note'].length > 0) {
          keysToRemove.push(equipementUI_keys.Note);
        }

        if (resultObject['Location'].length > 0) {
          keysToRemove.push(equipementUI_keys.Equipment_Loacation);
        }

        if (keysToRemove.length > 0) {
          const updatedHighlightedFields = highlightedFields.filter(
            it => !keysToRemove?.includes(it),
          );
          setHighlightedFields(updatedHighlightedFields);
        }
        // Step 4.1: Build extracted map
        const extractedMap = {};
        resultObject['AdditionalFields'].forEach(field => {
          const key = (field?.name || '').toLowerCase();
          const value = (field.value || '').trim();
          if (value) {
            extractedMap[key] = value;
          }
        });

        // Step 4.2: Merge into existing additionalFields
        // Step 4.2: Merge into existing additionalFields with control_type condition
        const mergedAdditionalFields = addtionalFields.map(field => {
          const key = (field?.name || '').toLowerCase();
          const matchedValue = extractedMap.hasOwnProperty(key)
            ? extractedMap[key]
            : '';

          // Only update if control_type is "Character" or "Numeric"
          if (
            extractedMap.hasOwnProperty(key) &&
            (field.control_type === 'Character' ||
              field.control_type === 'Numeric')
          ) {
            return {
              ...field,
              value: matchedValue,
            };
          }

          // If field wasn't found in scanned data, still return with empty string if it's of allowed type
          if (
            !extractedMap.hasOwnProperty(key) &&
            (field.control_type === 'Character' ||
              field.control_type === 'Numeric')
          ) {
            return {
              ...field,
              value: '',
            };
          }

          // Otherwise preserve the existing field (don't change its value)
          return field;
        });

        if (emptyRequiredFields.length > 0) {
          const updatedEmptyFields = mergedAdditionalFields.reduce(
            (acc, field) => {
              const id = field?.field_id;
              if (field?.required) {
                if (!field?.value || field.value === '') {
                  // Add if it's not already in the list
                  if (!acc?.includes(id)) acc.push(id);
                } else {
                  // Remove if it exists and field has value
                  acc = acc.filter(it => it !== id);
                }
              }
              return acc;
            },
            [...emptyRequiredFields],
          ); // clone to avoid mutating state directly

          setEmptyRequiredFields(updatedEmptyFields);
        }
        setAdditionalFields(mergedAdditionalFields);
        console.log('lksdjflksdjflksdjflkjd');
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
        const uuidNo = await generateUuidGlobal();

        const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
          'original_' +
            data?.equipObj?.equipment_id +
            data?.equipObj?.equipment_type +
            uuidNo +
            '.jpg',
          base64Image,
        );

        const localfileattachmentscompressed =
          await storeLocalDeviceAttachments(
            data?.equipObj?.equipment_id +
              data?.equipObj?.equipment_type +
              uuidNo +
              '.jpg',
            base64Image,
          );

        const EqImageInpObj = {
          file_type: 'image/jpg',
          filename:
            data?.equipObj?.equipment_id +
            data?.equipObj?.equipment_type +
            uuidNo +
            '.jpg',
          content: base64Image,
          work_order_id: 0,
          reference_id: data?.equipObj?.equipment_id,
          reference_type: notesTagsTypes.equipment,
          uuid_uuid: uuidNo,
          id: uuidNo,
          thumbnail: `data:'image/jpg';base64,${base64Image}`,
          'thumbnail-name':
            data?.equipObj?.equipment_id +
            data?.equipObj?.equipment_type +
            uuidNo +
            '.jpg',
          // thumbnail_original: `data:'image/jpg';base64,${EquipmentImage}`,
          attachment_name:
            data?.equipObj?.equipment_id +
            data?.equipObj?.equipment_type +
            uuidNo +
            '.jpg',
          file_path: localfileattachmentscompressed,
          original_file_path: localfileattachmentsoriginal,
        };
        await saveUserInLocalStorageAsync(base64Image, Strings.EQUIPMENTIMAGE);
        setGalleryAttachments(prevAttachs => [...prevAttachs, EqImageInpObj]);

        await RNFS.unlink(scannedImages[0]);
        setLoading(false);
      } catch (error) {
        console.log(error, 'asdkfjsdklfj');
      }
    } catch (error) {}
  };

  const getSelectedFieldDate = () => {
    const rawValue = addtionalFields?.[selectedAddFieldDate?.index]?.value;
    console.log(rawValue, 'rawValuerawValue');
    if (rawValue) {
      const [month, day, year] = rawValue.split('/').map(Number);
      const parsedDate = new Date(year, month - 1, day);

      return isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
    }

    return new Date();
  };

  const NavigateToImage = (it, index) => {
    setImageModalVisible(true);
    setImageindex(index);
    SetWoImage(it);
    setGalleryAttachments(galleryAttachments);
  };

  const handleImageIndex = activeIndex => {
    setImageindex(activeIndex);
    SetWoImage(galleryAttachments[activeIndex]);
    setGalleryAttachments(galleryAttachments);
  };

  const HandleAttachmentDeleteModal = item => {
    setDeleteModal(true);
    setAttachmentItem(item);
  };
  const AttachmentCloseModal = () => {
    setDeleteModal(false);
  };

  const TotalAttachmentsFilter = attachId => {
    try {
      const currentIndex = galleryAttachments.findIndex(
        item =>
          item?.attachment_id?.toString() === attachId.toString() ||
          item?.id?.toString() === attachId.toString(),
      );
      const isLastAttachment = currentIndex === galleryAttachments.length - 1;
      const nextIndex = isLastAttachment ? 0 : currentIndex;

      if (isLastAttachment) {
        handleImageIndex(nextIndex);
      }
      let attachments = galleryAttachments.filter(
        item => item?.id !== attachId,
      );
      if (!attachments.length) {
        setImageModalVisible(false);
      }
      setGalleryAttachments(attachments);
    } catch (error) {}
  };

  return (
    <View style={EquipmentInfoStyles.container}>
      {Loading && (
        <View style={{justifyContent: 'center', alignItems: 'center'}}>
          <ActivityIndicator size="large" color={Colors.blue7} />
        </View>
      )}
      <ScrollView
        automaticallyAdjustKeyboardInsets={true}
        keyboardShouldPersistTaps="always">
        <View pointerEvents={editable === false ? 'none' : 'auto'}>
          {console.log(galleryAttachments, 'asddjfksdjflkjsdf')}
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
                      {equipementUI_keys.Equipment_Type}:
                      <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                        {' '}
                        *
                      </Text>
                    </Text>
                  </View>

                  <View style={{marginTop: 2}}>
                    <TextInput
                      style={[
                        styles.inputSearchStyle(
                          highlightedFields,
                          equipementUI_keys.Equipment_Type,
                        ),
                        {
                          fontSize: increaseFontSize(
                            FontsValues.SMALL,
                            fontSize,
                          ),
                          color: Colors.black,
                          paddingVertical: 0,
                        },
                      ]}
                      placeholder={equipementUI_keys.EquipType_Placeholder}
                      placeholderTextColor={Colors.black}
                      value={equipType?.equipment_type_name || equipType}
                      onChangeText={item => {
                        const higlitField = highlightedFields.filter(
                          it => it !== equipementUI_keys.Equipment_Type,
                        );

                        setHighlightedFields(higlitField);

                        setEquipType(item);
                        setshowEqTypeDropdown(true);
                        const filtered = equipTypeArr.filter(eq =>
                          eq.equipment_type_name
                            ?.toLowerCase()
                            ?.includes(item.toLowerCase()),
                        );
                        setFilteredEquipTypes(filtered);
                      }}
                      onFocus={() => {
                        setshowEqTypeDropdown(true);
                        setFilteredEquipTypes(equipTypeArr);
                      }}
                    />

                    {showEqTypeDropdown && (
                      <View style={[styles.dropdowns]}>
                        <FlatList
                          data={filteredEquipTypes}
                          keyExtractor={(item, index) => index?.toString()}
                          renderItem={({item}) => (
                            <TouchableOpacity
                              style={styles.dropdownItem(orientation)}
                              onPress={() => {
                                const higlitField = highlightedFields.filter(
                                  it => it !== equipementUI_keys.Equipment_Type,
                                );

                                setHighlightedFields(higlitField);
                                setEquipType(item); // Set the object
                                setshowEqTypeDropdown(false);
                              }}>
                              <Text style={{borderBottomColor: Colors.gray4}}>
                                {item.equipment_type_name}
                              </Text>
                            </TouchableOpacity>
                          )}
                          nestedScrollEnabled={true}
                        />
                      </View>
                    )}
                  </View>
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
                          style={[
                            EquipmentUiStyles.eqptIdView(fontSize),
                            {
                              height: equipmentLocationHeights,
                              fontSize: increaseFontSize(
                                FontsValues.SMALL,
                                fontSize,
                              ),
                              color: Colors.black,
                              paddingTop: 10,
                            },
                          ]}
                          multiline={true}
                          placeholder={
                            equipementUI_keys.EquipLocation_Placeholder
                          }
                          placeholderTextColor={Colors.black}
                          value={equipLoc}
                          onChangeText={text => {
                            const higlitField = highlightedFields.filter(
                              item =>
                                item !== equipementUI_keys.Equipment_Loacation,
                            );
                            setHighlightedFields(higlitField);
                            setEquipLoc(text);
                          }}
                          onContentSizeChange={e => {
                            if (equipLoc?.length > 40) {
                              setEquipmentLocationHeights(
                                0 + e.nativeEvent.contentSize.height,
                              );
                            } else {
                              setEquipmentLocationHeights(36);
                            }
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

                  <View style={{marginTop: 2}}>
                    <TextInput
                      style={[
                        styles.inputSearchStyle(
                          highlightedFields,
                          equipementUI_keys.Equipment_Manufacturer,
                        ),
                        {
                          fontSize: increaseFontSize(
                            FontsValues.SMALL,
                            fontSize,
                          ),
                          color: Colors.black,
                        },
                      ]}
                      placeholder={equipementUI_keys.Manufacturer_Placeholder}
                      placeholderTextColor={Colors.black}
                      value={manufactureID?.manufacturer_name || manufactureID}
                      onChangeText={item => {
                        const higlitField = highlightedFields.filter(
                          it => it !== equipementUI_keys.Equipment_Manufacturer,
                        );

                        setHighlightedFields(higlitField);
                        setManfactureID(item);
                        setshowManufactureDropdown(true);
                        const filtered = manfArr.filter(manufacturer =>
                          manufacturer.manufacturer_name
                            ?.toLowerCase()
                            ?.includes(item.toLowerCase()),
                        );
                        setFilteredManufacturers(filtered);
                      }}
                      onFocus={() => {
                        setshowManufactureDropdown(true);
                        setFilteredManufacturers(manfArr);
                      }}
                      multiline={false}
                      scrollEnabled={false}
                      numberOfLines={1} // 👈 Add this
                      ellipsizeMode="tail" // 👈 Add this
                    />

                    {showManufactureDropdown && (
                      <View style={styles.dropdowns}>
                        <FlatList
                          data={filteredManufacturers}
                          keyExtractor={(item, index) => index?.toString()}
                          renderItem={({item}) => (
                            <TouchableOpacity
                              style={styles.dropdownItem(orientation)}
                              onPress={() => {
                                const higlitField = highlightedFields.filter(
                                  it =>
                                    it !==
                                    equipementUI_keys.Equipment_Manufacturer,
                                );
                                setHighlightedFields(higlitField);
                                setManfactureID(item); // set full object
                                setshowManufactureDropdown(false);
                              }}>
                              <Text style={{borderBottomColor: Colors.gray4}}>
                                {item.manufacturer_name}
                              </Text>
                            </TouchableOpacity>
                          )}
                          nestedScrollEnabled={true}
                        />
                      </View>
                    )}
                  </View>
                </View>
              </View>

              {openCamera && null}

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
                        style={[
                          EquipmentUiStyles.eqptIdView(fontSize),
                          {height: equipmentModelHeights},
                          {
                            fontSize: increaseFontSize(
                              FontsValues.SMALL,
                              fontSize,
                            ),
                            color: Colors.black,
                          },
                        ]}
                        multiline={true}
                        maxLength={50}
                        placeholder={equipementUI_keys.ModelNumber_Placeholder}
                        placeholderTextColor={Colors.black}
                        value={model || String(equipModel)}
                        onChangeText={text => {
                          const higlitField = highlightedFields.filter(
                            it => it !== equipementUI_keys.Model_Number,
                          );
                          setHighlightedFields(higlitField);
                          setEquipModel(text);
                          setModel(text);
                        }}
                        onContentSizeChange={e => {
                          if (equipModel?.length > 40) {
                            setEquipmentModelHeights(
                              0 + e.nativeEvent.contentSize.height,
                            );
                          } else {
                            setEquipmentModelHeights(36);
                          }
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
                        style={[
                          EquipmentUiStyles.eqptIdView(fontSize),
                          {height: equipmentSerialHeights},
                          {
                            fontSize: increaseFontSize(
                              FontsValues.SMALL,
                              fontSize,
                            ),
                            color: Colors.black,
                          },
                        ]}
                        multiline={true}
                        maxLength={50}
                        placeholder={equipementUI_keys.SerialNumber_Placeholder}
                        placeholderTextColor={Colors.black}
                        value={serial || String(equipSeqNo)}
                        onChangeText={text => {
                          const higlitField = highlightedFields.filter(
                            it => it !== equipementUI_keys.Serial_Number,
                          );
                          setHighlightedFields(higlitField);
                          setEquipSeqNo(text);
                          setSerial(text);
                        }}
                        onContentSizeChange={e => {
                          if (equipSeqNo?.length > 40) {
                            setEquipmentSerialHeights(
                              0 + e.nativeEvent.contentSize.height,
                            );
                          } else {
                            setEquipmentSerialHeights(36);
                          }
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

                            fontSize: increaseFontSize(
                              FontsValues.SMALL,
                              fontSize,
                            ),
                            color: Colors.black,
                          },
                        ]}
                        placeholder={equipementUI_keys.Note_Placeholder}
                        placeholderTextColor={Colors.black}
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
                        style={[
                          EquipmentUiStyles.eqptIdView(fontSize),
                          {paddingVertical: 0},
                        ]}
                        editable={false}
                        placeholder={'Select Install Date'}
                        placeholderTextColor={Colors.black}
                        value={convertToDateFormat(String(installDate))}
                        onChangeText={() => {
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
                        style={[
                          EquipmentUiStyles.eqptIdView(fontSize),
                          {paddingVertical: 0},
                        ]}
                        editable={false}
                        placeholder={'Select Warranty Date'}
                        placeholderTextColor={Colors.black}
                        value={convertToDateFormat(String(warrantyDate))}
                        onChangeText={() => {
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
                      containerStyle={{height: 'auto'}}
                      placeholderStyle={styles.placeholderStyle(fontSize)}
                      selectedTextStyle={styles.selectedTextStyle(fontSize)}
                      iconStyle={styles.iconStyle}
                      data={statusArray}
                      maxHeight={180}
                      labelField={'status'}
                      valueField={'status'}
                      value={selectedStatus}
                      placeholder={'status'}
                      placeholderTextColor={Colors.black}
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
              data={addtionalFields?.sort((a, b) => a.field_id - b.field_id)}
              initialNumToRender={addtionalFields?.length}
              keyExtractor={item => item?.field_id}
              renderItem={renderItemFun}
            />
          )}
          <TouchableOpacity
            onPress={() => funExpand(LibraryCategories.GALLERY)}>
            <View style={styles.addViewStyle}>
              <Image
                source={ImageFilled}
                resizeMode="contain"
                style={styles.addGalleryStyle(iconSize)}
              />
              <Text style={styles.addTextStyles(fontSize)}>
                {Strings.GALLERY} ({galleryAttachments?.length})
              </Text>
            </View>
          </TouchableOpacity>
          <View style={Workorderstyles.newViewTop}>
            {GalleryExpanded && (
              <View style={Workorderstyles.imagesView}>
                {galleryAttachments?.map((data, index) => (
                  <View style={Workorderstyles.mediaimageLeft} key={index}>
                    <TouchableOpacity
                      onPress={() => NavigateToImage(data, index)}
                      // onLongPress={() => HandleAttachmentDeleteModal(data)}
                    >
                      {data?.file_type?.startsWith('image/') ? (
                        <Image
                          key={data.id}
                          source={
                            data?.thumbnail?.includes(Strings.BASE64)
                              ? {uri: data?.thumbnail}
                              : {
                                  uri: `data:${data?.file_type};base64,${data?.thumbnail}`,
                                }
                          }
                          style={[
                            Workorderstyles.mediaImageStyle(iconSize), // Remove the extra comma here
                            {
                              transform: [
                                {
                                  rotate:
                                    data?.attachment_name?.includes(
                                      'undefined',
                                    ) ||
                                    data?.attachment_name?.includes(
                                      'Screenshot',
                                    )
                                      ? '0deg'
                                      : '0deg',
                                },
                              ],
                            },
                          ]}
                        />
                      ) : data?.file_type?.startsWith('audio/') ? (
                        <Image
                          key={data.id}
                          source={require('../../assets/Images/audio.png')}
                          style={[
                            Workorderstyles.mediaImageStyle(iconSize), // Remove the extra comma here
                            {
                              transform: [
                                {
                                  rotate:
                                    data?.attachment_name?.includes(
                                      'undefined',
                                    ) ||
                                    data?.attachment_name?.includes(
                                      'Screenshot',
                                    )
                                      ? '0deg'
                                      : '0deg',
                                },
                              ],
                            },
                          ]}
                        />
                      ) : (
                        <Image
                          source={require('../../assets/Images/videoimage.png')}
                          style={[
                            Workorderstyles.mediaImageStyle(iconSize), // Remove the extra comma here
                            {
                              transform: [
                                {
                                  rotate:
                                    data?.attachment_name?.includes(
                                      'undefined',
                                    ) ||
                                    data?.attachment_name?.includes(
                                      'Screenshot',
                                    )
                                      ? '0deg'
                                      : '0deg',
                                },
                              ],
                            },
                          ]}
                        />
                      )}
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
            {imageViewExpanded && galleryAttachments?.length > 5 && (
              <View style={Workorderstyles.expandimagetagView}>
                {chunkArray(galleryAttachments?.slice(5), 5).map(
                  (chunk, rowIndex) => {
                    const startIndex = 5 + rowIndex * 5;

                    return (
                      <View
                        key={rowIndex}
                        style={Workorderstyles.secondimgExpanded}>
                        {chunk.map((it, index) => (
                          <View style={Workorderstyles.newSubView} key={it.ID}>
                            <TouchableOpacity
                              onPress={() =>
                                NavigateToImage(it, startIndex + index)
                              }
                              onLongPress={() =>
                                HandleAttachmentDeleteModal(it)
                              }>
                              {it.file_type.startsWith('image/') ? ( // Check if the file type starts with 'image/'
                                <Image
                                  key={it.id}
                                  source={
                                    it?.thumbnail?.includes(Strings.BASE64)
                                      ? {uri: it?.thumbnail}
                                      : {
                                          uri: `data:${it.file_type};base64,${it.thumbnail}`,
                                        }
                                  }
                                  style={Workorderstyles.mediaImageStyle(
                                    iconSize,
                                  )}
                                />
                              ) : (
                                <Image
                                  source={require('../../assets/Images/videoimage.png')}
                                  style={Workorderstyles.mediaImageStyle(
                                    iconSize,
                                  )}
                                />
                              )}
                            </TouchableOpacity>
                          </View>
                        ))}
                      </View>
                    );
                  },
                )}

                {imageViewExpanded === true && (
                  <TouchableOpacity
                    onPress={() => setimageViewExpanded(false)}
                    style={Workorderstyles.newView}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <Icon
                      name={IconNames.CHEVRONUPOUTLINE}
                      size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                      color={Colors.black2}
                      style={Workorderstyles.imgLstIcon}
                    />
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
          <View style={EquipmentInfoStyles.buttonSubView} />
        </View>
        <DateTimePickerModal
          isVisible={datePickerModalVisible}
          modalPropsIOS={{supportedOrientations: ['portrait', 'landscape']}}
          pickerStyleIOS={{
            alignSelf: 'center',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          pickerContainerStyleIOS={{
            flexDirection:
              orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
            alignItems: 'center',
            justifyContent: 'space-evenly',
          }}
          pickerComponentStyleIOS={{
            height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          mode={Strings.DATEE}
          onConfirm={handleDateConfirm}
          date={new Date(previousDate)}
          display="inline"
          onCancel={() => handleDatePickerModal()}
          onReset={() => handleDateConfirm(new Date())} // Your reset function
          clearTextIOS="Reset" // Optionally customize the button text
        />

        <DateTimePickerModal
          isVisible={warrantyDatePickerModalVisible}
          modalPropsIOS={{supportedOrientations: ['portrait', 'landscape']}}
          pickerStyleIOS={{
            alignSelf: 'center',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          pickerContainerStyleIOS={{
            flexDirection:
              orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
            alignItems: 'center',
            justifyContent: 'space-evenly',
          }}
          pickerComponentStyleIOS={{
            height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          mode={Strings.DATEE}
          onConfirm={handleDateConfirmWarranty}
          display="inline"
          date={new Date(previousWarrentyDate)}
          onCancel={() => handleDatePickerModalWarranty()}
          onReset={() => handleDateConfirmWarranty(new Date())} // Your reset function
          clearTextIOS="Reset" // Optionally customize the button text
        />
        <DateTimePickerModal
          isVisible={addfieldsDatePickerStatus}
          modalPropsIOS={{supportedOrientations: ['portrait', 'landscape']}}
          pickerStyleIOS={{
            alignSelf: 'center',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          pickerContainerStyleIOS={{
            flexDirection:
              orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
            alignItems: 'center',
            justifyContent: 'space-evenly',
          }}
          pickerComponentStyleIOS={{
            height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          date={getSelectedFieldDate()}
          mode={Strings.DATEE}
          display="inline"
          onConfirm={handleAddDateConfirm}
          onCancel={() => handleAddFieldDateModal()}
          onReset={() => handleAddDateConfirm(new Date())} // Your reset function
          clearTextIOS="Reset" // Optionally customize the button text
        />
        <WoListImageModal
          ImageModal={() => setImageModalVisible(false)}
          handleImage={ImageModalVisible}
          activeObject={WoImage}
          SetActiveObject={SetWoImage}
          Index={imageindex}
          handleImageIndex={handleImageIndex}
          workOrderAttachments={galleryAttachments}
          HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
          AttachmentCloseModal={AttachmentCloseModal}
          deleteModal={deleteModal}
          attachmentItem={attachmentItem}
          TotalAttachmentsFilter={TotalAttachmentsFilter}
          specificStepItem={attachmentItem?.reference_id}
        />
      </ScrollView>
    </View>
  );
};

export default EquipementUI;

const styles = StyleSheet.create({
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)', // Semi-transparent black background
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999, // Ensures it appears above everything
  },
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
    // width: '45%',
    alignItems: 'center',
    justifyContent: JustifyContentProps.FLEXSTART,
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
  addGalleryStyle: iconSize => ({
    width: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    height: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    resizeMode: 'contain',
    marginLeft: 2,
  }),
  addItemViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '98%',
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 6,
    justifyContent: 'space-between',
  },
  addItemTextStyle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.14,
    color: Colors.details,
    marginLeft: 8,
    width: '35%',
  }),
  dropdownItem: orientation => ({
    padding: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    marginTop: 4,
    // width: (WINDOWWIDTH * 92) / 100,
    width: '100%',
    height: 38,
    // orientation === Varaitions.LANDSCAPE
    //   ? (WINDOWHEIGHT * 40) / 100
    //   : (WINDOWWIDTH * 92) / 100,
    alignSelf: 'center',
    borderRadius: 5,
    borderColor: Colors.TXTINPT,

    // justifyContent: 'center',
    // alignItems: 'center',
    // borderBottomWidth: 1,
    borderBottomColor: Colors.TXTINPT,
  }),
  funLnline: {flexDirection: FlexProps.DIRECTIONROW},
  addInputStyle: (emptyRequiredFields, field, fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.14,
    color: Colors.details,
    width: '65%',
    height: 'auto',
    marginLeft: 10,
    borderRadius: 8,
    paddingLeft: 10,
    paddingVertical: 0,
    borderWidth: 1,
    borderColor: emptyRequiredFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
    minHeight: 34,
    flexWrap: 'wrap',
  }),

  addInputdateStyle: (emptyRequiredFields, field, fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.14,
    color: Colors.details,
    width: '100%',
    height: 'auto',
    // marginLeft: 10,
    borderRadius: 8,
    paddingLeft: 10,
    paddingVertical: 0,
    borderWidth: 1,
    borderColor: emptyRequiredFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
    minHeight: 34,
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
  }),

  dropdown: (highlightedFields, field) => ({
    height: 40,
    borderRadius: 7,
    alignItems: alignProps.ITEMSCENTER,
    // marginTop: 5,
    borderWidth: 1,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
    // backgroundColor: 'red',
  }),
  dropdowns: {
    position: 'relative',
    // marginTop: 40,
    // top: 60 + 12 + 5, // adjust if needed based on your layout
    // left: 16,
    // right: 16,
    maxHeight: 200,
    width: '100%',
    borderRadius: 8,
    backgroundColor: '#fff',
    overflow: 'hidden',
    // borderColor: '#ccc',
    // borderWidth: 1,
    zIndex: 999, // 💡 make sure it’s above other elements
    // elevation: 10, // 💡 Android support
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#fff',
  },

  dropdownmanufacturer: (highlightedFields, field) => ({
    width: '99%',
    height: 40,
    borderRadius: 7,
    marginTop: 5,
    borderWidth: 1,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
  }),

  inputSearchStyle: (highlightedFields, field) => ({
    height: 38,
    borderRadius: 5,
    borderWidth: 1,
    paddingHorizontal: 5,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
    paddingVertical: 0,
    // fontSize: 16, // 👈 Increase font size for both text and placeholder
    // textAlignVertical: 'center', // 👈 Make sure text is vertically centered
  }),

  fullScreenCamera: {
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
