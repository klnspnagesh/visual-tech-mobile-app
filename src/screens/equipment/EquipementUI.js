import {
  ScrollView,
  Text,
  TextInput,
  View,
  Image,
  StyleSheet,
  Alert,
  InteractionManager,
  Keyboard,
  useWindowDimensions,
  Platform,
  Pressable,
} from 'react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import EquipmentInfoStyles from './info/EquipmentInfoStyles';
import FileViewer from 'react-native-file-viewer';
import moment from 'moment';
import {
  EQUIPMENTMODELS,
  GEMINI_VERSION,
  GoogleGenerativeAI_KEY,
  ORIGINALEQPTMASTERFIELDS,
  PREFERENCES,
  Varaitions,
  equipementUI_keys,
  equipement_type,
  manufacture_type,
  notesTagsTypes,
} from '../../utils/constants';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import EquipmentUiStyles from './EquipmentUiStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconNames,
  IconSizes,
  JustifyContentProps,
  LibraryCategories,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import ImageFilled from '../../assets/Images/Galleryimg.png';
import { useFontSize } from '../../components/FontSizeContext';
import CommonEquipObj from './CommonEquipObj';

import useIsConnected from '../../components/atoms/useIsConnected';
import { generateUuidGlobal, Uuid } from '../../services/Uuid';
import { HandleModeChange } from '../../utils/OrientationChange';
import Strings from '../../utils/Strings';
import CreateWoUiStyles from '../workorder/workorder/createWo/CreateWoUiStyles';

import { WorkOrderUseContext } from '../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import BrowseDropdown from '../../utils/BrowseDropdownTemp';
import RNFS from 'react-native-fs';
import {
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
} from '@google/generative-ai';
import DocumentScanner from 'react-native-document-scanner-plugin';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import CustomSearchDropdown from '../../components/CustomSearchDropdown';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import {
  ReadFilesFromLocalStorage,
  storeLocalDeviceAttachments,
} from '../../services/LocalDeviceStorage';
import db from '../../sqlDatabase/SqliteMainDb';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WoListImageModal } from '../workorder/modals/wolistimagemodal/WoListImageModal';
import { getDynamicPreferences } from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';

import ListIcon from '../../assets/Images/list.svg';
import AddFieldsIcon from '../../assets/Images/addFields.svg';
import WorkOrderErrorModal from '../workorder/workorder/modals/WorkOrderErrorModal';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import EquipScanErrorModal from './EquipScanErrorModal';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import EquipAttachmentModal from './modals/EquipAttachmentModal';
import { launchImageLibrary } from 'react-native-image-picker';
import { EquipmentTestIds } from '../../utils/AutomationTestId';
import { isAtleastOneRequiredAdditionalField } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import { getEquipmentAddPreferencesBasedOnEquipType, getEquipmentModelNumers, getManfAndEquipTypesFromDb } from '../../services/EquipmentServices';

const EquipementUI = ({
  data,
  params,
  parametersFun,
  highlightedFields,
  setHighlightedFields,
  emptyRequiredFields,
  setEmptyRequiredFields,
  clientId,
  openCamera,
  handleBgColorForDropDown,
  sono,
  setHasEdited,
  errorModal,
  HandleCloseErrorModal,
  modalErrors,
  closeEqAttachModal,
  handleclose,
  equipAttachModal,
  setCameraVisible,
  openGallery,
  setShowGalleryModal,
  registerScrollToTop
}) => {
  const { eqptScanLoader, eqptScanLoading } = useTabData();
  const ContextData = WorkOrderUseContext();
  const { handleAddFieldDateModal, addfieldsDatePickerStatus } = ContextData;
  const { fontSize, iconSize } = useFontSize();
  const [getData, setGetData] = React.useState({});
  const equipObject = data?.equipObj && CommonEquipObj(data?.equipObj);
  const scrollRef = useRef(null);
  const fieldRefs = useRef({});
  const dropdownRefs = {
    equipmentType: useRef(null),
    manufacturer: useRef(null),
    model: useRef(null),
    status: useRef(null),
    additionalField: useRef(new Map()),
  };
  const hasShownAlertRef = useRef(false);
  const paramsObj = params;
  const [showHideFields, setShowHideFields] = useState([]);
  const [equipID, setEquipID] = useState(0);
  const [equipLoc, setEquipLoc] = useState('');
  const [equipSeqNo, setEquipSeqNo] = useState('');
  const [addtionalFields, setAdditionalFields] = useState([]);
  const [equipTypeArr, setEquipTypeArr] = useState([]);
  const [backupEquipTypeArr, setBackupEquipTypeArr] = useState([]);
  const [previousDate, setPreviousDate] = useState(new Date());
  const [previousWarrentyDate, setPreviousWarrentyDate] = useState(new Date());
  const [galleryAttachments, setGalleryAttachments] = React.useState([]);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [tempScanAttachments, setTempScanAttachments] = useState([]);
  const [manfArr, setManfArr] = useState([]);
  const [backupManfacturerArr, setBackupManfacturerArr] = useState([]);
  const [equipModels, setEquipModels] = useState([]);
  const [backupEquipModels, setBackupEquipModels] = useState([]);
  const [modelNumber, setModelNumber] = useState({});
  const [pageNo, setPageNo] = useState(1);
  const [equipNote, setEquipNote] = useState(equipObject?.note || '');
  const [InfoViewExpanded, setInfoViewExpanded] = React.useState(true);
  const [AddfieldsExpanded, setAddfieldsExpanded] = React.useState(true);
  const [equipType, setEquipType] = useState({});
  const [manufactureID, setManfactureID] = useState({});
  const IsConnected = useIsConnected();
  const [serial, setSerial] = React.useState('');
  const [installDate, setInstallDate] = useState('');
  const [datePickerModalVisible, setDatePicketModalVisible] = useState(false);
  const [warrantyDatePickerModalVisible, setWarrantyDatePicketModalVisible] =
    useState(false);
  const [GalleryExpanded, setGalleryExpanded] = React.useState(true);
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const DimensionsHeight = useWindowDimensions().height;
  const [warrantyDate, setWarrantyDate] = useState('');
  const [selectedAddFieldDate, setSelectedAddFieldDate] = React.useState({});
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [imageindex, setImageindex] = React.useState(0);
  const [WoImage, SetWoImage] = React.useState('');
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});
  const [openAboveMap, setOpenAboveMap] = useState(false);
  const [dropdownZIndex, setDropdownZIndex] = useState(false);
  const [heightHandlerValues, setHeightHandlerValues] = useState({});
  const [equiScanModal, setEquiScanModal] = useState(false);
  const [dropdownScrollDisable, setDropdownScrollDisable] = useState(false);
  const [isPageApiCalling, setIsPageApiCalling] = useState(false);
  const [scanEquipErrors, setScanEquipErrors] = useState({});
  const [shouldLoadAtEnd, setShouldLoadAtEnd] = useState(true);

  const uuid = Uuid();

  const statusArray = [
    { status: 'Active', statusId: 1 },
    { status: 'Inactive', statusId: 0 },
  ];
  const [selectedStatus, setselectedStatus] = useState(statusArray[0]);
  const [equipmentLocationHeights, setEquipmentLocationHeights] =
    React.useState(equipLoc?.length ?? 36);
  const [inputHeight, setInputHeight] = useState(0);
  const [equipmentSerialHeights, setEquipmentSerialHeights] = React.useState(
    equipSeqNo?.length ?? 36,
  );

  const orientation = HandleModeChange();
  const iconSizeValue = increaseIconSize(22, iconSize);

  const getWoEquipmentAttachments = React.useCallback(async () => {
    if (data?.equipObj?.equipment_id !== undefined) {
      try {
        db.transaction(
          tx => {
            tx.executeSql(
              'SELECT * FROM attachment WHERE reference_id=? AND reference_type=?',
              [
                MathTruncHandler(data?.equipObj?.equipment_id),
                notesTagsTypes.equipment,
              ],
              async (_, results) => {
                if (results.rows.length > 0) {
                  let woEqptAttachments = [];

                  for (let i = 0; i < results.rows.length; i++) {
                    let rowItem = results.rows.item(i);
                    const content_type_compressed =
                      await ReadFilesFromLocalStorage(rowItem.path_url);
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
                  setGalleryAttachments(woEqptAttachments);
                } else {
                }
              },
              (_, error) => {
                console.error('SQL execution error:', error);
                return true;
              },
            );
          },
          transactionError => { },
        );
      } catch (err) { }
    } else {
      setGalleryAttachments([]);
    }
  }, []);

  const handleDateConfirm = dateVal => {
    const date = new Date(dateVal);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;
    setHasEdited(true);
    handleDatePickerModal();
    setInstallDate(formattedDate);
    setPreviousDate(dateVal);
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
    setHasEdited(true);
    handleDatePickerModalWarranty();
    setWarrantyDate(formattedDate);
    setPreviousWarrentyDate(dateVal);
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

  const scrollToOriginal = () => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const scrollToTarget = ref => {
    if (
      !ref?.current ||
      !scrollRef?.current ||
      typeof ref?.current?.measureLayout !== 'function'
    )
      return;
    InteractionManager.runAfterInteractions(() => {
      ref?.current?.measureLayout(
        scrollRef.current,
        (x, y) => {
          scrollRef.current.scrollTo({ y, animated: true });
        },
        err => console.warn('measureLayout error', err),
      );
    });
    setDropdownScrollDisable(true)
  };

  const scrollToTargetForAddlitonalDropdown = viewRef => {
    if (!viewRef || !scrollRef?.current) return;

    InteractionManager.runAfterInteractions(() => {
      viewRef.measureLayout(
        scrollRef.current,
        (x, y) => {
          scrollRef.current.scrollTo({ y, animated: true });
        },
        err => console.warn('measureLayout error', err),
      );
    });
    setDropdownScrollDisable(true)
  };

  const handleDropdownOpen = (label, ref) => {
    if (!label || !ref?.current) {
      // scrollToOriginal();
      // setOpenAboveMap(prev => ({ ...prev, [label]: false }));
      return;
    }

    ref.current.measureInWindow?.((x, y, width, height) => {
      const spaceBelow = DimensionsHeight - (y + height);
      const shouldOpenAbove = spaceBelow < 150;

      setOpenAboveMap(prev => ({ ...prev, [label]: shouldOpenAbove }));

      shouldOpenAbove ? setDropdownScrollDisable(true) : scrollToTarget(ref);
    });
  };

  const handleAdditDropdownOpen = (label, ref) => {
    if (!label || !ref) {
      setOpenAboveMap(prev => ({ ...prev, [label]: false }));
      return;
    }

    ref?.measureInWindow?.((x, y, width, height) => {
      const spaceAbove = y;
      const spaceBelow = DimensionsHeight - (y + height);
      const shouldOpenAbove = spaceAbove > spaceBelow;
      setHeightHandlerValues({ spaceAbove, spaceBelow });
      setOpenAboveMap(prev => ({ ...prev, [label]: shouldOpenAbove }));
      setDropdownScrollDisable(true)
      // shouldOpenAbove ? setDropdownScrollDisable(true) : scrollToTargetForAddlitonalDropdown(ref);
    });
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
      (params?.screen === 'Duplicate_Equipment' || params?.type === 'Add') &&
      (params?.screen === 'Duplicate_Equipment' || params?.type === 'Add') &&
      IsConnected === false
    ) {
      setEquipID(uuid);
    } else if (
      (params?.screen === 'Duplicate_Equipment' || params?.type === 'Add') &&
      (params?.screen === 'Duplicate_Equipment' || params?.type === 'Add') &&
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

  useEffect(() => {
    if (registerScrollToTop) {
      registerScrollToTop(scrollToOriginal);
    }
  }, [registerScrollToTop]);
  
  const setInputObject = React.useCallback(() => {
    if (paramsObj !== undefined) {
      const { custNo } = paramsObj;
      let equipment_id;

      if (params?.type === 'Add' || params?.screen === 'Duplicate_Equipment') {
        equipment_id = IsConnected ? 0 : equipID;
      } else if (!isNaN(equipID)) {
        equipment_id = MathTruncHandler(equipID);
      } else {
        equipment_id = equipID;
      }
      const inpObj = {
        equipment_id: equipment_id,

        customer_id: custNo !== undefined ? custNo : equipObject?.customer_id,
        equipment_type: equipType?.equipment_code || undefined,
        location: equipLoc,
        manufacturer_code: manufactureID?.manufacturer_code || undefined,
        model_number: modelNumber?.model,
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
    modelNumber,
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

  const fetchAndSetPreferences = async (
    type,
    setShowHideFields,
    setAdditionalFields,
    data,
    getData,
  ) => {
    try {
      const response = await getDynamicPreferences(PREFERENCES.Equipment);
      const raw = response?.[0]?.equipment_preferences;

      if (!raw) {
        console.warn('No preferences found for equipment.');
        return;
      }

      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        console.error('Failed to parse equipment_preferences JSON:', err);
        return;
      }

      const originalFields = parsed.filter(item => !item?.additional);
      const additionalFields = parsed.filter(item => item?.additional);

      setShowHideFields(originalFields);

      if (type === 'Edit') {
        if (Object.keys(data?.equipObj || {})?.length > 0) {
          const additionalfields = await getEquipmentAddPreferencesBasedOnEquipType(data?.equipObj?.equipment_type);
          const mappedFields = additionalfields.map(item => {
            const key = item?.master_field;
            const value = data?.equipObj?.[key] ?? '';
            return { ...item, value };
          });
          setAdditionalFields(mappedFields);
        } else {
          setAdditionalFields(additionalFields);
        }
      }

      if (type === 'Add') {
        setEquipLoc(
          originalFields?.find(
            i => i?.master_field === ORIGINALEQPTMASTERFIELDS.EQPTLOCATION,
          )?.default_value || '',
        );
        setEquipSeqNo(
          originalFields?.find(
            i => i?.master_field === ORIGINALEQPTMASTERFIELDS.EQPTSERIAL,
          )?.default_value || '',
        );
        setEquipNote(
          originalFields?.find(
            i => i?.master_field === ORIGINALEQPTMASTERFIELDS.EQPTNOTE,
          )?.default_value || '',
        );
        const equipmentTypeValue = originalFields?.find(
          i => i?.master_field === ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE,
        )?.default_value;
        const manufacturerValue = originalFields?.find(
          i => i?.master_field === ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER,
        )?.default_value;
        const matchedEquipType =
          equipement_type?.find(
            it =>
              it?.equipment_code?.toLowerCase() ===
              equipmentTypeValue?.toLowerCase(),
          ) ?? {};
        const matchedManType =
          manufacture_type?.find(
            it =>
              it?.manufacturer_code?.toLowerCase() ===
              manufacturerValue?.toLowerCase(),
          ) ?? {};
        setEquipType(matchedEquipType);
        setManfactureID(matchedManType);
        const installDateValue = originalFields?.find(
          i => i?.master_field === ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE,
        )?.default_value;
        const warrantyDateValue = originalFields?.find(
          i => i?.master_field === ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE,
        )?.default_value;
        const presentDate = moment().format('YYYY-MM-DD');
        if (installDateValue?.trim() !== '') {
          handleDateConfirm(installDateValue);
        } else {
          setInstallDate(presentDate);
        }
        if (warrantyDateValue?.trim() !== '') {
          handleDateConfirmWarranty(warrantyDateValue);
        } else {
          setWarrantyDate('');
        }

        setAdditionalFields(
          additionalFields?.map(item => ({
            ...item,
            value: item?.default_value || '',
          })),
        );
      }
    } catch (err) {
      console.error('Error while fetching preferences:', err);
    }
  };

  React.useEffect(() => {
    if (params?.type === 'Add' || params?.type === 'Edit') {
      fetchAndSetPreferences(
        params.type,
        setShowHideFields,
        setAdditionalFields,
        data,
        getData,
      );
    }
  }, [params?.type]);


const getEquipTypeandManufacture = React.useCallback(async () => {
  try {
    let equipTypesAndManufacturers;
    // if(IsConnected){
      // let equipManApiResponse = await getEquipmentTypesAndManufacturers();
    //   equipTypesAndManufacturers = {
    //     equipTypes: equipManApiResponse?.[1]?.Data,
    //     manufacturers: equipManApiResponse?.[0]?.Data,
    //   }
    // }else{
      equipTypesAndManufacturers = await getManfAndEquipTypesFromDb();
    // }
    const modalsResponse = await getEquipmentModelNumers(EQUIPMENTMODELS);
console.log(modalsResponse,'modalsResponse')
    if (Array.isArray(modalsResponse) && modalsResponse.length > 0) {
      setEquipModels(modalsResponse);
      setBackupEquipModels(modalsResponse);
    } else {
      setEquipModels([]);
      setBackupEquipModels([]);
    }
    setEquipTypeArr(equipTypesAndManufacturers?.equipTypes);
    setBackupEquipTypeArr(equipTypesAndManufacturers?.equipTypes);
    setManfArr(equipTypesAndManufacturers?.manufacturers);
    setBackupManfacturerArr(equipTypesAndManufacturers?.manufacturers);
    if (data?.equipObj) {
      setGetData(data?.equipObj);
      setEquipLoc(equipObject?.location);
      setModelNumber({ model: equipObject?.model_number });
      setEquipSeqNo(equipObject?.serial_number);
      setEquipNote(equipObject?.note);

      setManfactureID(
        equipObject?.manufacturer
          ? equipObject?.manufacturer
          : equipTypesAndManufacturers?.manufacturers?.find(
              item =>
                item.manufacturer_code === equipObject?.manufacturer_code,
            ),
      );

      setEquipType(
        equipObject?.name
          ? equipObject?.name
          : equipTypesAndManufacturers?.equipTypes?.find(
              item =>
                item?.equipment_code === equipObject?.equipment_type,
            ),
      );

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
          ? setselectedStatus(statusArray?.[0])
          : setselectedStatus(statusArray?.[1]);
      }
    }
  } catch (error) {
    console.error(
      'Error in getEquipTypeandManufacture:',
      error,
    );

    // Optional safe fallbacks
    setEquipModels([]);
    setBackupEquipModels([]);
    setEquipTypeArr([]);
    setManfArr([]);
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


  React.useEffect(() => {
    getEquipTypeandManufacture();
    getWoEquipmentAttachments();
  }, [getEquipTypeandManufacture, getWoEquipmentAttachments]);

  const onChangeTextHandler = (text, item) => {

  let formattedText = text.replace(/^\s+/, "");
  
  formattedText = formattedText.replace(/\s{2,}$/, ' ');

    setHasEdited(true);
    setAdditionalFields(prevValues => {
      const updatedFields = prevValues.map(field => {
        if (field.field_id === item?.field_id) {
          return {
            ...field,
            value: formattedText,
          };
        }
        return field;
      });

    // Remove field from emptyRequiredFields if user typed something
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
    setSelectedAddFieldDate({ index: index, field_id: field_id, item: item });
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
      setHasEdited(true);
      handleAddFieldDateModal();
      setEmptyRequiredFields(higlitField);
      return updatedFields;
    });
  };
  const formatViewDate = dateStr => {
    if (!dateStr) return 'Select Date';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const month = parts[1].padStart(2, '0');
      const day = parts[2].padStart(2, '0');
      return `${month}/${day}/${year}`;
    }
    return dateStr;
  };
  const renderItemFun = (item, index) => {
    return (
      <View
        key={index + 'aa'}
        style={[
          Platform.OS === 'ios' && {
            zIndex: item?.name === activeDropdownId ? 999 : 0,
          },
        ]}
        pointerEvents={handleDisabledAdditionalField(item) ? 'none' : 'auto'}
      >
        <View
          ref={ref => {
            fieldRefs.current[item?.name] = ref;
          }}
          style={styles.addItemViewStyle}>
          <View
            style={{
              flexDirection: 'row',
              paddingLeft: 10,
              justifyContent: 'space-between',
              flex: 1,
            }}>
            <Text
              style={{
                fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                color: Colors.black,
              }}>
              {item?.name}
            </Text>
          </View>

          <Text>
            : {!item?.required && '   '}
            {item?.required && <Text style={{ color: 'red' }}> *</Text>}
          </Text>


          {item.control_type !== 'Date' ? (
            item?.additional === true && item?.control_type === 'Browse' ? (
              <View
                style={{
                  marginLeft: 10,
                  marginTop: -6,
                  width: '65%',
                }}>
                <BrowseDropdown
                  ref={el => {
                    if (el)
                      dropdownRefs.additionalField.current.set(
                        item?.field_id,
                        el,
                      );
                  }}
                  browseData={item}
                  validationError={emptyRequiredFields?.includes(
                    item?.field_id,
                  )}
                  onChangeTextUpdate={onChangeTextHandler}
                  activeDropdownId={activeDropdownId}
                  setActiveDropdownId={setActiveDropdownId}
                  openAbove={openAboveMap[item?.name]}
                  heightHandlerValues={heightHandlerValues}
                  onDropDownActive={bool => {
                    setDropdownZIndex(bool);
                    if (!bool) {
                      setDropdownScrollDisable(Boolean(bool))
                    }
                    handleBgColorForDropDown(bool);
                    handleAdditDropdownOpen(
                      bool,
                      dropdownRefs.additionalField.current.get(
                        item?.field_id,
                      ),
                    );
                  }}
                  isDisabled={handleDisabledAdditionalField(item)}
                  setdataChanged={setHasEdited}
                />
              </View>
            ) : (
              <TextInput
                style={[
                  styles.addInputStyle(
                    emptyRequiredFields,
                    item?.field_id,
                    fontSize,
                  ),
                  { paddingTop: 8 },
                  styles.fieldDisable(handleDisabledAdditionalField(item))
                ]}
                multiline={item.control_type === 'Numeric'
                  ? false : true}
                paddingVertical={6}
                editable={!Boolean(activeDropdownId)}
                returnKeyType='done'
                textAlign="left"
                textAlignVertical="top"
                placeholder={
                  item.control_type === 'Numeric'
                    ? 'Enter Numeric Value'
                    : item.control_type === 'integer'
                      ? 'Enter Numbers'
                      : item.control_type === 'Character'
                        ? 'Enter Text'
                        : item.control_type === 'Date'
                          ? 'Select Date'
                          : 'Enter Value'
                }
                placeholderTextColor={Colors.black}
                keyboardType={
                  item.control_type === 'Numeric'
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
            <Pressable
              testID='addFieldsEqpDate'
              onPress={() => {
                showDatePicker(index, item.field_id, item);
                Keyboard.dismiss();
              }}
              disabled={Boolean(activeDropdownId)}
              style={[styles.addInputdateStyle(
                emptyRequiredFields,
                item?.field_id,
                fontSize,
              ),
              styles.fieldDisable(handleDisabledAdditionalField(item))
              ]}>
              <View
                style={{
                  flexDirection: 'row',
                  height: 'auto',
                  marginTop: 5,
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
                  {formatViewDate(item?.value)}
                </Text>
              </View>
            </Pressable>
          )}
        </View>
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
      eqptScanLoader(true);
      try {
       if(openCamera)
        { const { scannedImages } = await DocumentScanner.scanDocument();
        if (
          scannedImages &&
          scannedImages.length > 0 &&
          typeof scannedImages[0] === 'string'
        ) {
          const lastImage = scannedImages[scannedImages.length - 1];
          const base64Image = await RNFS.readFile(lastImage, 'base64');
          openCamera = false;
          handleclose();
          HandleCloseErrorModal()
          closeEqAttachModal();
          await recognizeText(base64Image, lastImage);
        } else {
          setEquiScanModal(true);
        }}
        else if(openGallery){
          const result = await launchImageLibrary({
            mediaType: 'photo',
            includeBase64: true,
            quality: 0.8,
          });
          if (result.assets && result.assets.length > 0) {
            const asset = result.assets[0];
            if (asset.base64) {
              const base64Image = asset.base64;
              setShowGalleryModal(false);
               closeEqAttachModal();
              HandleCloseErrorModal();             
              await recognizeText(base64Image, asset);
            }
          }

        }
      } catch (error) {
        Alert.alert('Scanner Error', error.message || 'ERROR.');
      } finally {
        openCamera = false;
        handleclose();
        setShowGalleryModal(false);
        closeEqAttachModal();
        eqptScanLoader(false);
      }
    };

    if (openCamera || openGallery) {
      processScanner();
    }
   
  }, [openCamera,openGallery]);


  const normalizeAIDate = (dateStr) => {
  if (!dateStr) return '';

  // Handles MM/DD/YYYY
  const parts = dateStr.split('/');
  if (parts.length !== 3) return '';

  const [month, day, year] = parts.map(Number);
  if (!month || !day || !year) return '';

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

  const recognizeText = async (base64Image, _uri) => {
    try {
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

      const imageData = {
        inlineData: {
          data: base64Image,
          mimeType: 'image/jpg',
        },
      };

  //     const additionalFieldNames = addtionalFields
  //       .map(
  //         field => `{
  //   "field_id": ${field.field_id},
  //   "control_type": "${field.control_type}",
  //   "name": "${field.name}",
  //   "required": ${field.required},
  //   "order": ${field.order},
  //   "active": ${field.active},
  //   "browse": ${field.browse},
  //   "browsecheck": ${field.browsecheck},
  //   "packcolumn": "${field.packcolumn}"
  // }`,
  //       )
  //       .join(',\n');

      const dynamicPrompt = `
  Extract structured information from the equipment plate image provided.
  
  **Main Fields to Extract:**
  - Type (e.g., Generator, HVAC, etc.)
  - Model Number
  - Serial Number
  - Location (manufactured/installed/stored)
  - Manufacturer
  - Install Date
  - Warranty Date
  - Note (comments or additional info)
  
  
  **Date Rules:**
  - Format all dates as MM/DD/YYYY
  - If only month/year: use MM/01/YYYY
  - If only year: use 01/01/YYYY
  
  **Return format:**
  {
    "Type": "",
    "Model Number": "",
    "Serial Number": "",
    "Location": "",
    "Manufacturer": "",
    "Install Date": "",
    "Warranty Date": "",
    "Note": "",
  }`;

      const result = await generativeModel.generateContent([
        dynamicPrompt,
        imageData,
      ]);
      const resultJsonString = result.response
        .text()
        .trim()
        .replace(/^```json|```$/g, '');
      const resultObject = JSON.parse(resultJsonString);

      const keysToRemove = [];
      if (resultObject['Note']?.length > 0)
        keysToRemove.push(equipementUI_keys.Note);
      if (resultObject['Location']?.length > 0)
        keysToRemove.push(equipementUI_keys.Equipment_Loacation);

      if (keysToRemove.length > 0) {
        setHighlightedFields(
          highlightedFields.filter(it => !keysToRemove.includes(it)),
        );
      }

      // const extractedMap = {};
      // resultObject['AdditionalFields']?.forEach(field => {
      //   const key = (field?.name || '').toLowerCase();
      //   const value = (field.value || '').trim();
      //   if (value) extractedMap[key] = value;
      // });

      // const mergedAdditionalFields = addtionalFields.map(field => {
      //   const key = (field?.name || '').toLowerCase();
      //   const matchedValue = extractedMap[key] || '';

      //   if (
      //     field.control_type === 'Character' ||
      //     field.control_type === 'Numeric'
      //   ) {
      //     return { ...field, value: matchedValue };
      //   }

      //   return field;
      // });

      // if (emptyRequiredFields.length > 0) {
      //   const updatedEmptyFields = mergedAdditionalFields.reduce(
      //     (acc, field) => {
      //       const id = field?.field_id;
      //       if (field?.required) {
      //         if (!field?.value) {
      //           if (!acc.includes(id)) acc.push(id);
      //         } else {
      //           acc = acc.filter(it => it !== id);
      //         }
      //       }
      //       return acc;
      //     },
      //     [...emptyRequiredFields],
      //   );

      //   setEmptyRequiredFields(updatedEmptyFields);
      // }

      // setAdditionalFields(mergedAdditionalFields);

      setEquipSeqNo(resultObject['Serial Number'] || '');
      setSerial(resultObject['Serial Number'] || '');
      // setEquipLoc(resultObject['Location'] || '');

      // Match AI extracted data with dropdown options using LIKE operator logic
      const aiManufacturer = resultObject['Manufacturer'] || '';
      const aiEquipmentType = resultObject['Type'] || '';
      const aiModelNumber = resultObject['Model Number'] || '';
      setEquipNote(resultObject['Note']|| '');
      setEquipLoc(resultObject['Location'] || '');
      let aiEquipmentTypeMatched = false;
      let aiManufacturerMatched = false;
const aiWarrantyDate = normalizeAIDate(resultObject['Warranty Date']);
if (aiWarrantyDate) {
  setWarrantyDate(aiWarrantyDate);

  const higlitField = highlightedFields.filter(
    it => it !== equipementUI_keys.Warranty_Date,
  );
  setHighlightedFields(higlitField);
}
      // Helper function to perform case-insensitive partial matching (LIKE operator)
      const matchLike = (searchValue, targetValue) => {
        if (!searchValue || !targetValue) return false;
        const search = searchValue.toLowerCase().trim();
        const target = targetValue.toLowerCase().trim();
        return search === target;
      };

      // Match Manufacturer
      if (aiManufacturer) {
        const matchedManufacturer = backupManfacturerArr?.find(mfg =>
          matchLike(aiManufacturer, mfg?.manufacturer_code)
        );
        if (matchedManufacturer) {
          setManfactureID(matchedManufacturer);
          aiManufacturerMatched = true;
        }
      }

      // Match Equipment Type (match with equipment_code field based on Type/description)
      if (aiEquipmentType) {
        const matchedEquipType = backupEquipTypeArr?.find(eqType =>
          matchLike(aiEquipmentType, eqType?.equipment_code)
        );
        if (matchedEquipType) {
          setEquipType(matchedEquipType);
          aiEquipmentTypeMatched = true;
        }
      }

      // Match Model Number from equipModels array
      if (aiModelNumber) {
        const dynamicUrl = `${EQUIPMENTMODELS}?model=${encodeURIComponent(aiModelNumber)}`
        const modalsResponse = await getEquipmentModelNumers(dynamicUrl);

        if (modalsResponse?.length > 0) {
          setModelNumber(modalsResponse[0]);
          // Also update equipment type and manufacturer from the matched model
          if (modalsResponse[0]?.equip_type) {
            const equiTypeFromModel = backupEquipTypeArr?.find(
              it => it?.equipment_code === modalsResponse[0]?.equip_type
            );
              setEquipType(equiTypeFromModel || {});
          }
          if (modalsResponse[0]?.brand) {
            const manfCodeFromModel = backupManfacturerArr?.find(
              it => it?.manufacturer_code === modalsResponse[0]?.brand
            );
              setManfactureID(manfCodeFromModel || {});
          }
            setEquipNote(matchedModel?.equip_type_desc || '');
        }else{
          setModelNumber({
            model: aiModelNumber,
            category: 'manual'
          });
          setScanEquipErrors(prev => ({
            ...prev,
            model: `Model number "${aiModelNumber}" was not found. Please select a valid model number or validate this is correct prior to saving.`,
            ...(!aiEquipmentTypeMatched && {
              equipment_type: `Equipment Type "${aiEquipmentType}" not found in dropdown options. Please select a valid Equipment Type.`,
            }),
            ...(!aiManufacturerMatched && {
              manufacturer: `Manufacturer "${aiManufacturer}" not found in dropdown options. Please select a valid manufacturer.`,
            }),
          }));
          if (!aiEquipmentTypeMatched) {
            setEquipType({});
          }
          if (!aiManufacturerMatched) {
            setManfactureID({});
          } 
          setEquipNote('');
        }
      }

      let EquipmentImage = await getUserFromStorageAsync(
        Strings.EQUIPMENTIMAGE,
      );
      if (EquipmentImage !== undefined) {
        await AsyncStorage.removeItem(Strings.EQUIPMENTIMAGE);
      }

      const uuidNo = await generateUuidGlobal();
      const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
        'original_' +
        data?.equipObj?.equipment_id +
        data?.equipObj?.equipment_type +
        uuidNo +
        '.jpg',
        base64Image,
      );

      const localfileattachmentscompressed = await storeLocalDeviceAttachments(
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
        work_order_id: sono,
        reference_id: uuidNo,
        reference_type: notesTagsTypes.equipment,
        uuid_uuid: uuidNo,
        id: uuidNo,
        thumbnail: `data:'image/jpg';base64,${base64Image}`,
        'thumbnail-name':
          data?.equipObj?.equipment_id +
          data?.equipObj?.equipment_type +
          uuidNo +
          '.jpg',
        attachment_name:
          data?.equipObj?.equipment_id +
          data?.equipObj?.equipment_type +
          uuidNo +
          '.jpg',
        file_path: localfileattachmentscompressed,
        original_file_path: localfileattachmentsoriginal,
      };

      await saveUserInLocalStorageAsync(base64Image, Strings.EQUIPMENTIMAGE);
      setTempScanAttachments([EqImageInpObj]);

      setGalleryAttachments(prevAttachs => {
        if (tempScanAttachments.length > 0) {
          return prevAttachs.map(att => {
            if (
              att.reference_type === notesTagsTypes.equipment &&
              tempScanAttachments.some(tmp => tmp.id === att.id)
            ) {
              return EqImageInpObj;
            }
            return att;
          });
        } else {
          return [...prevAttachs, EqImageInpObj];
        }
      });
      await RNFS.unlink(_uri);
      eqptScanLoader(false);
      setHasEdited(true);
    } catch (error) {
      console.error('Error in recognizeText:', error);
    }
  };

  const getSelectedFieldDate = () => {
    const rawValue = addtionalFields?.[selectedAddFieldDate?.index]?.value;
    if (rawValue) {
      const [month, day, year] = rawValue.split('/').map(Number);
      const parsedDate = new Date(year, month - 1, day);

      return isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
    }

    return new Date();
  };

  // React.useEffect(() => {
  //   getWoEquipmentAttachments();
  // }, [getWoEquipmentAttachments]);

  // const NavigateToImage = (it, index) => {
  //   setImageModalVisible(true);
  //   setImageindex(index);
  //   SetWoImage(it);
  // };



  const showPdfFun = async dataObj => {
    if (dataObj?.file_type.includes('application/pdf')) {
      FileViewer.open(dataObj?.original_file_path).catch(() => { });
    }
  };
  const NavigateToImage = (attachment, fullIndex) => {
    if (attachment?.file_type?.startsWith('application/')) {
      showPdfFun(attachment);
    } else {
      setImageModalVisible(true);
      setImageindex(fullIndex);
      SetWoImage(attachment);

    }
  };



  const handleImageIndex = activeIndex => {
    setImageindex(activeIndex);
    const currentAttachment = galleryAttachments[activeIndex];
    const isImageOrVideo =
      currentAttachment?.file_type?.startsWith('image/') ||
      currentAttachment?.file_type?.startsWith('video/');

    const indexToUse = isImageOrVideo ? activeIndex : activeIndex + 1;
    SetWoImage(galleryAttachments[indexToUse]);
  };

  const HandleAttachmentDeleteModal = item => {
    setDeleteModal(true);
    setAttachmentItem(item);
  };
  const AttachmentCloseModal = () => {
    setDeleteModal(false);
  };

  const TotalAttachmentsFilter = attachName => {
    if (!attachName) return;
    const normalizedId = attachName?.toString();
    try {
      const currentIndex = galleryAttachments.findIndex(
        item =>
          item?.attachment_name?.toString() === normalizedId ||
          item?.filename?.toString() === normalizedId,
      );
      const isLastAttachment = currentIndex === galleryAttachments.length - 1;
      const nextIndex = isLastAttachment ? 0 : currentIndex;

      if (isLastAttachment) {
        handleImageIndex(nextIndex);
      }
      const attachments = galleryAttachments.filter(
        item =>
          !(
            item?.attachment_name?.toString() === normalizedId ||
            item?.filename?.toString() === normalizedId
          ),
      );

      if (!attachments.length) {
        setTempScanAttachments([]);
        setImageModalVisible(false);
        setTempScanAttachments([]);
      }
      setGalleryAttachments(attachments);
      setImageModalVisible(false);
    } catch (error) { }
  };

  // Inside your component
  const isSerialAlertShown = React.useRef(false);
  const handleModelNumberChange = text => {

  let formattedText = text.replace(/^\s+/, "");
  
  formattedText = formattedText.replace(/\s{2,}$/, ' ');

    if (formattedText.length >= 50) {
      if (!hasShownAlertRef.current) {
        hasShownAlertRef.current = true;
        Alert.alert(
          'Maximum Length Exceeded',
          'Model Number cannot be longer than 50 characters.',
          [
            {
              text: 'OK',
              onPress: () => {
                hasShownAlertRef.current = false; // Reset when user dismisses alert
              },
            },
          ]
        );
      }
      return;
    }

    hasShownAlertRef.current = false; // Reset if text is within limit

    const higlitField = highlightedFields.filter(
      it => it !== equipementUI_keys.Model_Number
    );
    setHasEdited(true);
    setHighlightedFields(higlitField);
  };


  const handleSerialNumberChange = text => {

   let formattedText = text.replace(/^\s+/, "");
  
   formattedText = formattedText.replace(/\s{2,}$/, ' ');

    if (formattedText?.length >= 50) {
      if (!hasShownAlertRef.current) {
        hasShownAlertRef.current = true;
        Alert.alert(
          'Maximum Length Exceeded',
          'Serial Number cannot be longer than 50 characters.',
          [
            {
              text: 'OK',
              onPress: () => {
                hasShownAlertRef.current = false; // Reset when user dismisses alert
              },
            },
          ]
        );
      }
      return;
    }

    const updatedHighlightedFields = highlightedFields.filter(
      it => it !== equipementUI_keys.Serial_Number
    );

    hasShownAlertRef.current = false; // Reset if text is within limit
    setHasEdited(true);
    setHighlightedFields(updatedHighlightedFields);
    setEquipSeqNo(formattedText);
    setSerial(formattedText);
  };


const handleNoteChange = (text) => {

  let formattedText = text.replace(/^\s+/, "");
  
  formattedText = formattedText.replace(/\s{2,}$/, ' ');


  if (formattedText.length > 480) {
    Alert.alert(
      'Character Limit Exceeded',
      'You can only enter up to 500 characters.',
    );
    return;
  }

  const higlitField = highlightedFields.filter(
    it => it !== equipementUI_keys.Note,
  );

  setHasEdited(true);
  setHighlightedFields(higlitField);
  setEquipNote(formattedText);
};




  const isFieldVisible = fieldName => {
    return showHideFields?.some(
      item =>
        item?.master_field === fieldName &&
        (((params?.type === 'Add' || params?.screen === 'Duplicate_Equipment') && item?.create) ||
          (params?.type === 'Edit' && params?.screen !== 'Duplicate_Equipment' && (item?.edit || item?.view))),
    );
  };

  const handleDisabledField = (fieldName) => {
    return showHideFields?.some(
      item =>
        item?.master_field === fieldName &&
        (params?.type === 'Edit' && params?.screen !== 'Duplicate_Equipment' && (!item?.edit && item?.view)),
    );
  };

  const isFieldRequired = fieldName => {
    return showHideFields?.find(i => i?.master_field === fieldName)?.required;
  };

  const getFieldName = (fieldKey, fallbackName) => {
    return (
      showHideFields?.find(i => i?.master_field === fieldKey)?.name ||
      fallbackName
    );
  };

  const filteredAdditionalFields = addtionalFields?.filter(item =>
    item?.additional &&
    (
      ((params?.type === 'Add' || params?.screen === 'Duplicate_Equipment') && item?.create) ||
      (params?.type === 'Edit' && params?.screen !== 'Duplicate_Equipment' && (item?.edit || item?.view))
    )
  );

  const handleDisabledAdditionalField = (item) => {
    return (params?.type === 'Edit' && params?.screen !== 'Duplicate_Equipment' && (!item?.edit && item?.view));
  };

const dropdownErrorModalScroll = (fieldRef) => {
          setTimeout(() => {
              if (fieldRef && scrollRef.current && typeof fieldRef?.measureLayout === 'function') {
                  fieldRef.measureLayout(scrollRef.current, (_, y,) => scrollRef.current.scrollTo({ y, animated: true }));
              }
          },300)
  }

  const handleErrorPress = errorFieldName => {
    HandleCloseErrorModal();
    if(errorFieldName === "Type"){
      dropdownErrorModalScroll(dropdownRefs?.equipmentType?.current)
    }
    else if(errorFieldName === "Manufacturer") {
      dropdownErrorModalScroll(dropdownRefs?.manufacturer?.current)

    }
    else if(errorFieldName === "Model Number") {
      dropdownErrorModalScroll(dropdownRefs?.model?.current)

    }
     else if(errorFieldName.includes("extra_field_")) {
      dropdownErrorModalScroll(fieldRefs.current[errorFieldName]);
    }
    else {
    setTimeout(() => {
      const fieldRef = fieldRefs.current[errorFieldName];
      if (fieldRef && scrollRef.current) {
        if (typeof fieldRef.measure === 'function') {
          fieldRef.measure((fx, fy, width, height, px, py) => {
            scrollRef.current.scrollTo({ y: py, animated: true });
          });
        } else if (fieldRef.y !== undefined) {
          scrollRef.current.scrollTo({ y: fieldRef.y, animated: true });
        }
      }
    }, 300);
  }
  };


  const handleEquipmentLocationChange = (text) => {

  let formattedText = text.replace(/^\s+/, "");
  
  formattedText = formattedText.replace(/\s{2,}$/, ' ');

  setHasEdited(true);

  // Remove 'Equipment_Location' from highlighted fields
  const updatedHighlightFields = highlightedFields.filter(
    item => item !== equipementUI_keys.Equipment_Loacation
  );

  // Update state
  setHighlightedFields(updatedHighlightFields);
  setEquipLoc(formattedText);
};
  // const filteredEquipTypes = useMemo(() => {
  //   return equipTypeArr.filter(
  //     it => it?.equipment_type_id !== equipType?.equipment_type_id
  //   );
  // }, [equipType,equipTypeArr]);

  // const filteredManfacturers = useMemo(() => {
  //   return manfArr.filter(
  //     it => it?.manufacturer_id !== manufactureID?.manufacturer_id
  //   );
  // }, [manufactureID,manfArr]);

  const applyManufacturerFallback = async ({
    modalsResponse,
    manufacturerCode,
    equipmentType,
  }) => {
    const equipModelArr = filterBySingleItem(
      modalsResponse,
      manufacturerCode,
      'brand'
    );

    setEquipModels(equipModelArr);

    const isSingle = modalsResponse?.length === 1;

    setEquipType(isSingle ? equipmentType : {});

    if (isSingle) {
      // additional fields based on equipment type
      await setAddFieldsDynamic(equipmentType);
    }

    updateModelNumber(modalsResponse, null);

    setEquipNote(
      isSingle ? modalsResponse[0]?.equip_type_desc : ''
    );
  };

  const applyEquipTypeFallback = async ({
    modalsResponse,
    equipType,
    manfCode,
  }) => {
    const equipModelArr = filterBySingleItem(modalsResponse, equipType, 'equip_type');
    setEquipModels(equipModelArr);

    const isSingle = modalsResponse?.length === 1;

    setManfactureID(isSingle ? manfCode : {});
    updateModelNumber(modalsResponse, null);
  };

  const updateModelNumber = (sourceArr, relevantItem) => {
    setModelNumber(prev => {
      if (prev?.category === 'manual') return prev;
      if (sourceArr?.length === 1) return sourceArr[0] ?? {};
      if (relevantItem && prev?.model) return prev;
      return {};
    });
  };

  const filterBySingleItem = (arr, item, filterByItem) =>
    arr?.filter(it =>
      it?.[filterByItem]?.toLowerCase() === item?.toLowerCase()
    );

  const setAddFieldsDynamic = async (equipType) => {
    const additionalfields = await getEquipmentAddPreferencesBasedOnEquipType(equipType);
    setAdditionalFields(additionalfields);
    return;
  }

  const onSelectEquipTypeOrManufacturer = async (item, type) => {
    let dynamicUrl;
    if (type === ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE) {
        dynamicUrl = `${EQUIPMENTMODELS}?` + `equipmentType=${item?.equipment_code}`
    } else {
        dynamicUrl = `${EQUIPMENTMODELS}?` + `mfgcode=${item?.manufacturer_code}`
    }
      const modalsResponse = await getEquipmentModelNumers(dynamicUrl);
    if (modalsResponse?.length > 0) {
      setShouldLoadAtEnd(false);
      if (type !== ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE) {  // when manufacturer got selected
        const equipmentType = backupEquipTypeArr?.find(it => it?.equipment_code?.toLowerCase() === modalsResponse[0]?.equip_type?.toLowerCase())
        const newEquipTypeArr = backupEquipTypeArr?.filter(equipType =>
          modalsResponse?.some(m => m?.equip_type?.toLowerCase() === equipType?.equipment_code?.toLowerCase())
        );
        setEquipTypeArr(newEquipTypeArr);
        const existedEquipType = modalsResponse?.some((i) => i?.equip_type?.toLowerCase() === equipType?.equipment_code?.toLowerCase())
        if (equipType?.equipment_code && existedEquipType) {
          const equipModelArr = modalsResponse?.filter((it) =>
            it?.brand.toLowerCase() === item?.manufacturer_code?.toLowerCase()
            && it?.equip_type.toLowerCase() === equipType?.equipment_code?.toLowerCase()
          )
          updateModelNumber(equipModelArr,equipType?.equipment_code);
          setEquipModels(equipModelArr);
          return;
        }
        if (equipType?.equipment_code && !existedEquipType) {
          const combinedUrl = `${EQUIPMENTMODELS}?` + `mfgcode=${item?.manufacturer_code}&equipmentType=${equipType?.equipment_code}`
          const combinedResponse = await getEquipmentModelNumers(combinedUrl);
          if (combinedResponse?.length > 0) {
            const newEquipTypeArr = backupEquipTypeArr?.filter(equipType =>
              combinedResponse.some(
                cr => cr?.equip_type?.toLowerCase() === equipType?.equipment_code?.toLowerCase()
              )
            );
            setEquipTypeArr(newEquipTypeArr);
            setEquipModels(combinedResponse);
            updateModelNumber(combinedResponse, equipType?.equipment_code);
            return;
          } else {
            await applyManufacturerFallback({
              modalsResponse,
              manufacturerCode: item?.manufacturer_code,
              equipmentType,
            });
          }
        } else {
          await applyManufacturerFallback({
            modalsResponse,
            manufacturerCode: item?.manufacturer_code,
            equipmentType,
          });
        }
        
      } else {  // when equipment type got selected
        const manfCode = backupManfacturerArr?.find(it => it?.manufacturer_code?.toLowerCase() === modalsResponse[0]?.brand?.toLowerCase());
        const newManfArr = backupManfacturerArr?.filter(
          manufacturer => modalsResponse?.some(model => model?.brand?.toLowerCase() === manufacturer?.manufacturer_code?.toLowerCase())
        )
        const existedManufacturerType = modalsResponse?.some((i) => i?.brand?.toLowerCase() === manufactureID?.manufacturer_code?.toLowerCase())
        setManfArr(newManfArr);
        setEquipNote(item?.equipment_description || modalsResponse[0]?.equip_type_desc || '');
        // additional fields based on equipment type
        await setAddFieldsDynamic(item?.equipment_code);
        if (manufactureID?.manufacturer_code && existedManufacturerType) {
          const equipModelArr = modalsResponse?.filter((it) =>
            it?.brand.toLowerCase() === manufactureID?.manufacturer_code?.toLowerCase()
            && it?.equip_type.toLowerCase() === item?.equipment_code?.toLowerCase()
          )
          updateModelNumber(equipModelArr,manufactureID?.manufacturer_code);
          setEquipModels(equipModelArr);
          return;
        } 

        if (manufactureID?.manufacturer_code && !existedManufacturerType) {
          const combinedUrl = `${EQUIPMENTMODELS}?` + `mfgcode=${manufactureID?.manufacturer_code}&equipmentType=${item?.equipment_code}`
          const combinedResponse = await getEquipmentModelNumers(combinedUrl);
          if (combinedResponse?.length > 0) {
            const newManfArr = backupManfacturerArr?.filter(
              item => combinedResponse?.some(it => it?.brand?.toLowerCase() === item?.manufacturer_code?.toLowerCase())
            )
            setManfArr(newManfArr);
            setEquipModels(combinedResponse);
            updateModelNumber(combinedResponse, manufactureID?.manufacturer_code);

          } else {
            await applyEquipTypeFallback({
              modalsResponse,
              equipType: item?.equipment_code,
              manfCode,
            })
          }
        } else {
          await applyEquipTypeFallback({
            modalsResponse,
            equipType: item?.equipment_code,
            manfCode,
          })
        }
      }
    }else{
      setEquipModels([]);
      updateModelNumber([],null);
      setEquipNote(item?.equipment_description || '');
      if (type !== ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE) {
        setEquipType(equipType || {});
        setEquipTypeArr(backupEquipTypeArr);
      } else {
        setManfactureID(manufactureID || {});
        setManfArr(backupManfacturerArr);
        // additional fields based on equipment type
        await setAddFieldsDynamic(item?.equipment_code);
      }
    }
    setScanEquipErrors({
      ...scanEquipErrors,
      manufacturer: '',
      equipment_type: '',
    })
  };

  const PaginationHanlder = async () => {
    if(isPageApiCalling) return;
    setIsPageApiCalling(true);
    const pageNum = pageNo + 1;
    const dynamicUrl = `${EQUIPMENTMODELS}?pageNo=${pageNum}`
    const modalsResponse = await getEquipmentModelNumers(dynamicUrl);
    if(modalsResponse?.length > 0) {
    setEquipModels(prev => [...prev, ...modalsResponse]);
    setBackupEquipModels(prev => [...prev, ...modalsResponse])
    setPageNo(pageNum);
    }
    setIsPageApiCalling(false);
  }

  const getModelOnSearch = async (text) => {
    setModelNumber({
      model: text,
      category: 'manual'
    });
    if(scanEquipErrors?.model){
        setScanEquipErrors({
          ...scanEquipErrors,
          model: ''
        })
      }
    if (text?.trim()?.length <= 0) {
      if (!!equipType && !!manufactureID){
        setEquipModels(backupEquipModels);
      }
      return;
    }
    const dynamicUrl = `${EQUIPMENTMODELS}?model=${encodeURIComponent(text)}`
    const modalsResponse = await getEquipmentModelNumers(dynamicUrl);
    if (modalsResponse?.length > 0) {
      const uniqueEquipModels = [
        ...modalsResponse.reduce((map, item) => {
          const key = item?.model?.toLowerCase();
          if (!map.has(key)) {
            map.set(key, item);
          }
          return map;
        }, new Map()).values()
      ];
      setEquipModels(uniqueEquipModels);
    }else{
      setEquipModels([]);
    }
  };

  const OnModelItemSelect = async (item) => {
    setHasEdited(true);
    const dynamicUrl = `${EQUIPMENTMODELS}` + `?model=${encodeURIComponent(item?.model)}`
    const modalsResponse = await getEquipmentModelNumers(dynamicUrl);

    setModelNumber(item);
    // additional fields based on equipment type
    await setAddFieldsDynamic(item?.equip_type);
    if (modalsResponse?.length > 0) {
      const equipmentType = backupEquipTypeArr?.find(it => it?.equipment_code.toLowerCase() === modalsResponse[0]?.equip_type.toLowerCase())
      const newEquipTypeArr = backupEquipTypeArr?.filter(
        item => modalsResponse?.some(it => it?.equip_type.toLowerCase() === item?.equipment_code.toLowerCase())
      )
      setEquipType((modalsResponse?.length === 1 || newEquipTypeArr?.length === 1) ? equipmentType : {});
      setEquipTypeArr(newEquipTypeArr);

      const manfCode = backupManfacturerArr?.find(it => it?.manufacturer_code.toLowerCase() === modalsResponse[0]?.brand.toLowerCase());
      const newManfArr = backupManfacturerArr?.filter(
        item => modalsResponse?.some(it => it?.brand.toLowerCase() === item?.manufacturer_code.toLowerCase())
      )
      setManfactureID((modalsResponse?.length == 1 || newManfArr?.length === 1) ? manfCode : {});
      setEquipNote(
        (modalsResponse?.length == 1 && newEquipTypeArr?.length > 0)
          ? item?.equip_type_desc
          : ''
      );
      setManfArr(newManfArr);

      const higlitField = highlightedFields?.filter(value => {
        if (value === equipementUI_keys.Model_Number) return false;
        if (value === equipementUI_keys.Equipment_Manufacturer && modalsResponse?.length === 1 && manfCode) return false;
        if (value === equipementUI_keys.Equipment_Type && modalsResponse?.length === 1 && equipmentType) return false;

        return true;
      });
      setHighlightedFields(higlitField);

      !equipmentType && setEquipTypeArr(backupEquipTypeArr);
      !manfCode && setManfArr(backupManfacturerArr);
    } else {
    }
    setScanEquipErrors({
      ...scanEquipErrors,
      model: '',
      manufacturer: '',
      equipment_type: '',
    })
    // setEquipModels(backupEquipModels);
  }
  return (
    <KeyboardAvoidingView style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? "padding" : 'height'}
      keyboardVerticalOffset={0}
    >
      <View style={EquipmentInfoStyles.container}>
        <ScrollView
          scrollEnabled={!dropdownScrollDisable}
          automaticallyAdjustKeyboardInsets={true}
          keyboardShouldPersistTaps={'handled'}
          nestedScrollEnabled={!dropdownScrollDisable}
          contentContainerStyle={{ flexGrow: 1 }}
          ref={scrollRef}>
          <View style={{ width: '98%', alignSelf: 'center' }} pointerEvents={eqptScanLoading ? 'none' : 'auto'}>
            <Pressable
              onPress={() => funExpand('INFOVIEW')}
              disabled={Boolean(activeDropdownId)}>
              <View style={styles.addViewStyle}>
                <ListIcon width={iconSizeValue} height={iconSizeValue} />
                <Text style={styles.addTextStyles(fontSize)}>Info</Text>
              </View>
            </Pressable>
            {InfoViewExpanded === true && (
              <View
                style={[
                  Platform.OS === 'ios' && { zIndex: dropdownZIndex ? 0 : 999 },
                ]}>

                {/*............. MODEL NUMBER.......... */}
                {isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQPTMODAL) && (
                 
                    <CustomSearchDropdown
                      isLabelRequired={true}
                      ref={dropdownRefs.model}
                      data={equipModels}
                      dropDownLabel={getFieldName(
                          ORIGINALEQPTMASTERFIELDS.EQPTMODAL,
                          equipementUI_keys.Model_Number,
                        )}
                      dropDownDescription={ORIGINALEQPTMASTERFIELDS.EQPTMODAL}
                      dropdownIdLabel={'model'}
                      dropdownNameLabel={'model'}
                      isHighlight={highlightedFields.includes(
                        equipementUI_keys.Model_Number,
                      )}
                      isRequired={isFieldRequired(
                        ORIGINALEQPTMASTERFIELDS.EQPTMODAL,
                      )}
                      value={
                        modelNumber?.['model']
                      }
                      placeholder={equipementUI_keys.ModelNumber_Placeholder}
                      activeDropdownId={activeDropdownId}
                      setActiveDropdownId={setActiveDropdownId}
                      pointerEvents={Boolean(activeDropdownId)}
                      openAbove={
                        openAboveMap[equipementUI_keys.Model_Number]
                      } // Pass it in
                      onDropDownActive={label => {
                        handleBgColorForDropDown(label);
                        if (!label) {
                          setDropdownScrollDisable(Boolean(label))
                        }
                        handleDropdownOpen(label, dropdownRefs.model);
                      }}
                      dropdownMargin={4}
                      onItemSelect={item => OnModelItemSelect(item)}
                      isDisabled={handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTMODAL)}
                      PaginationHanlder={PaginationHanlder}
                      getModelOnSearch={getModelOnSearch}
                      isApiSearch={true}
                      shouldLoadAtEnd={shouldLoadAtEnd}
                    />
                )}
                {!!scanEquipErrors?.model?.trim() && (
                  <View style={styles.scanEquipErrorView}>
                    <Text style={styles.errorTextColor}>{scanEquipErrors.model}</Text>
                  </View>
                )}

                {/* EQUIPMENT TYPE DROPDOWN */}
                {isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE) && (
                  
                    <CustomSearchDropdown
                      isLabelRequired={true}
                      ref={dropdownRefs.equipmentType}
                      data={equipTypeArr}
                      dropDownLabel={getFieldName(
                        ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE,
                        equipementUI_keys.Equipment_Type,
                      )}
                      dropDownDescription={equipementUI_keys.Equipment_Type_Description}
                      dropdownIdLabel={'equipment_type_id'}
                      dropdownNameLabel={'equipment_code'}
                      isHighlight={
                        (highlightedFields.includes(
                          equipementUI_keys.Equipment_Type,
                        ) ||
                          highlightedFields.includes(
                            equipementUI_keys.EquipType,
                          )) &&
                        !equipType?.['equipment_code']
                      }
                      isRequired={isFieldRequired(
                        ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE,
                      )}
                      value={equipType?.['equipment_code']}
                      placeholder={equipementUI_keys.EquipType_Placeholder}
                      openAbove={openAboveMap[equipementUI_keys.Equipment_Type]} // Pass it in
                      onDropDownActive={label => {
                        handleBgColorForDropDown(label);
                        if (!label) {
                          setDropdownScrollDisable(Boolean(label))
                        }
                        handleDropdownOpen(label, dropdownRefs.equipmentType);
                      }}
                      activeDropdownId={activeDropdownId}
                      setActiveDropdownId={setActiveDropdownId}
                      onItemSelect={item => {
                        setHasEdited(true);
                        const higlitField = highlightedFields.filter(
                          value => value !== equipementUI_keys.Equipment_Type,
                        );
                        setHighlightedFields(higlitField);
                        setEquipType(item);
                        onSelectEquipTypeOrManufacturer(item,ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE);
                      }}
                      pointerEvents={Boolean(activeDropdownId)}
                      dropdownMargin={4}
                      isDisabled={handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE)}
                    />
                )}
                {!!scanEquipErrors?.equipment_type?.trim() && (
                  <View style={styles.scanEquipErrorView}>
                    <Text style={styles.errorTextColor}>{scanEquipErrors.equipment_type}</Text>
                  </View>
                )}

                {/* .............Location............ */}
                {isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQPTLOCATION) && (
                  <View
                    onLayout={event => {
                      fieldRefs.current[
                        getFieldName(
                          ORIGINALEQPTMASTERFIELDS.EQPTLOCATION,
                          equipementUI_keys.Equipment_Loacation,
                        )
                      ] = event.nativeEvent.layout;
                    }}>
                    <View
                      style={EquipmentUiStyles.EquipView(orientation)}
                      pointerEvents={handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTLOCATION) ? 'none' : 'auto'}
                    >
                      <View>
                        <Text style={EquipmentUiStyles.headingText(fontSize)}>
                          {getFieldName(
                            ORIGINALEQPTMASTERFIELDS.EQPTLOCATION,
                            equipementUI_keys.Equipment_Loacation,
                          )}
                          :
                          {isFieldRequired(
                            ORIGINALEQPTMASTERFIELDS.EQPTLOCATION,
                          ) && (
                              <Text style={EquipmentUiStyles.requiredAsterisk}>
                                {' '}
                                *
                              </Text>
                            )}
                        </Text>
                      </View>
                      <Pressable>
                        <View
                          style={[EquipmentUiStyles.fieldInputView(
                            highlightedFields,
                            equipementUI_keys.Equipment_Loacation,
                            orientation,
                          ),
                          styles.fieldDisable(handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTLOCATION))
                          ]}
                        >
                          <View style={EquipmentUiStyles.textinputIcon}>
                            <TextInput
                              testID={EquipmentTestIds.equipLocation}
                              style={[
                                EquipmentUiStyles.eqptIdView(fontSize),
                                {
                                  height: equipmentLocationHeights,
                                  fontSize: increaseFontSize(
                                    FontsValues.SMALL,
                                    fontSize,
                                  ),
                                  color: Colors.black,
                                  // paddingVertical: 0,
                                },
                              ]}  
                              multiline={true}
                              editable={!Boolean(activeDropdownId)}
                              placeholder={
                                equipementUI_keys.EquipLocation_Placeholder
                              }
                              placeholderTextColor={Colors.black}
                              value={equipLoc}
                              onChangeText={handleEquipmentLocationChange}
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
                      </Pressable>
                    </View>
                  </View>
                )}

                {/*............. MANUFACTURER.......... */}
                {isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER) && (
                    <CustomSearchDropdown
                      isLabelRequired={true}
                      ref={dropdownRefs.manufacturer}
                      data={manfArr}
                      dropDownLabel={getFieldName(
                        ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER,
                        equipementUI_keys.Equipment_Manufacturer,
                      )}
                      dropDownDescription={ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURDESC}
                      dropdownIdLabel={'manufacturer_id'}
                      dropdownNameLabel={
                        ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER
                      }
                      isHighlight={highlightedFields.includes(
                        equipementUI_keys.Equipment_Manufacturer,
                      )}
                      isRequired={isFieldRequired(
                        ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER,
                      )}
                      value={
                        manufactureID?.[
                        ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER
                        ]
                      }
                      placeholder={equipementUI_keys.Manufacturer_Placeholder}
                      activeDropdownId={activeDropdownId}
                      setActiveDropdownId={setActiveDropdownId}
                      pointerEvents={Boolean(activeDropdownId)}
                      openAbove={
                        openAboveMap[equipementUI_keys.Equipment_Manufacturer]
                      } // Pass it in
                      onDropDownActive={label => {
                        handleBgColorForDropDown(label);
                        if (!label) {
                          setDropdownScrollDisable(Boolean(label))
                        }
                        handleDropdownOpen(label, dropdownRefs.manufacturer);
                      }}
                      dropdownMargin={4}
                      onItemSelect={item => {
                        setHasEdited(true);
                        const higlitField = highlightedFields.filter(
                          value =>
                            value !== equipementUI_keys.Equipment_Manufacturer,
                        );
                        setHighlightedFields(higlitField);
                        setManfactureID(item);
                        onSelectEquipTypeOrManufacturer(item,ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER);
                      }}
                      isDisabled={handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER)}
                    />
                )}
                {!!scanEquipErrors?.manufacturer?.trim() && (
                  <View style={styles.scanEquipErrorView}>
                    <Text style={styles.errorTextColor}>{scanEquipErrors.manufacturer}</Text>
                  </View>
                )}


                {/* ....................serial.................. */}
                {isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQPTSERIAL) && (
                  <View
                    onLayout={event => {
                      fieldRefs.current[
                        getFieldName(
                          ORIGINALEQPTMASTERFIELDS.EQPTSERIAL,
                          equipementUI_keys.Serial_Number,
                        )
                      ] = event.nativeEvent.layout;
                    }}>
                    <View
                      style={EquipmentUiStyles.EquipView(orientation)}
                      pointerEvents={handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTSERIAL) ? 'none' : 'auto'}
                    >
                      <View>
                        <Text style={EquipmentUiStyles.headingText(fontSize)}>
                          {getFieldName(
                            ORIGINALEQPTMASTERFIELDS.EQPTSERIAL,
                            equipementUI_keys.Serial_Number,
                          )}
                          :
                          {isFieldRequired(
                            ORIGINALEQPTMASTERFIELDS.EQPTSERIAL,
                          ) && (
                              <Text style={EquipmentUiStyles.requiredAsterisk}>
                                {' '}
                                *
                              </Text>
                            )}
                        </Text>
                      </View>
                      <View
                        style={[EquipmentUiStyles.custserialnameInputView(
                          highlightedFields,
                          equipementUI_keys.Serial_Number,
                          serial,
                        ),
                        styles.fieldDisable(handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTSERIAL))
                        ]}>
                        <View style={EquipmentUiStyles.textinputIcon}>
                          <TextInput
                          testID={EquipmentTestIds.equipSerial}
                            editable={!Boolean(activeDropdownId)}
                            style={[
                              EquipmentUiStyles.eqptIdView(fontSize),
                              { height: equipmentSerialHeights },
                              {
                                fontSize: increaseFontSize(
                                  FontsValues.SMALL,
                                  fontSize,
                                ),
                                color: Colors.black,
                                // paddingVertical: 0,
                              },
                            ]}
                            multiline={true}
                            maxLength={50}
                            placeholder={
                              equipementUI_keys.SerialNumber_Placeholder
                            }
                            placeholderTextColor={Colors.black}
                            value={serial || String(equipSeqNo)}
                            onChangeText={handleSerialNumberChange}
                            onContentSizeChange={e => {
                              if (equipSeqNo?.length > 50) {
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
                )}

                {/* ....................note................... */}
                {isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQPTNOTE) && (
                  <View
                    onLayout={event => {
                      fieldRefs.current[
                        getFieldName(
                          ORIGINALEQPTMASTERFIELDS.EQPTNOTE,
                          equipementUI_keys.Note,
                        )
                      ] = event.nativeEvent.layout;
                    }}>
                    <View
                      style={EquipmentUiStyles.EquipView(orientation)}
                      pointerEvents={handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTNOTE) ? 'none' : 'auto'}
                    >
                      <View>
                        <Text style={EquipmentUiStyles.headingText(fontSize)}>
                          {getFieldName(
                            ORIGINALEQPTMASTERFIELDS.EQPTNOTE,
                            equipementUI_keys.Note,
                          )}
                          :
                          {isFieldRequired(
                            ORIGINALEQPTMASTERFIELDS.EQPTNOTE,
                          ) && (
                              <Text style={EquipmentUiStyles.requiredAsterisk}>
                                {' '}
                                *
                              </Text>
                            )}
                        </Text>
                      </View>
                      <Pressable>
                        <View
                          style={[EquipmentUiStyles.fieldInputView(
                            highlightedFields,
                            equipementUI_keys.Note,
                            // orientation,
                          ),
                          styles.fieldDisable(handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTNOTE))
                          ]}>
                          <View style={EquipmentUiStyles.textinputIcon}>
                            <TextInput
                            testID={EquipmentTestIds.equipNotes}
                              editable={!Boolean(activeDropdownId)}
                              style={[
                                EquipmentUiStyles.eqptIdView(fontSize),
                                { height: inputHeight },
                                {
                                  fontSize: increaseFontSize(
                                    FontsValues.SMALL,
                                    fontSize,
                                  ),
                                  color: Colors.black,
                                  // paddingVertical: 0,
                                },
                              ]}
                              placeholder={equipementUI_keys.Note_Placeholder}
                              placeholderTextColor={Colors.black}
                              value={equipNote}
                              multiline={true}
                              onContentSizeChange={e => {
                                if (equipNote?.length > 50) {
                                  setInputHeight(
                                    0 + e.nativeEvent.contentSize.height,
                                  );
                                } else {
                                  setInputHeight(36);
                                }
                              }}
                              onChangeText={handleNoteChange}
                              maxLength={480}
                            />
                          </View>
                        </View>
                      </Pressable>
                    </View>
                  </View>
                )}

                {/* ......................installdate............. */}
                {isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE) && (
                  <View
                    onLayout={event => {
                      fieldRefs.current[
                        getFieldName(
                          ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE,
                          equipementUI_keys.Install_Date,
                        )
                      ] = event.nativeEvent.layout;
                    }}>
                    <View style={EquipmentUiStyles.EquipView(orientation)}>
                      <View>
                        <Text style={EquipmentUiStyles.headingText(fontSize)}>
                          {getFieldName(
                            ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE,
                            equipementUI_keys.Install_Date,
                          )}
                          :
                          {isFieldRequired(
                            ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE,
                          ) && (
                              <Text style={EquipmentUiStyles.requiredAsterisk}>
                                {' '}
                                *
                              </Text>
                            )}
                        </Text>
                      </View>

                      <Pressable
                        onPress={() => {
                          handleDatePickerModal();
                          Keyboard.dismiss();
                        }}
                        disabled={Boolean(activeDropdownId) || handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE)}
                        style={[EquipmentUiStyles.custnameInputView(
                          highlightedFields,
                          equipementUI_keys.Install_Date,
                          orientation,
                        ),
                        styles.fieldDisable(handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE))
                        ]}>
                        <View
                          pointerEvents="none"
                          style={{ ...EquipmentUiStyles.textinputIcon }}>
                          <TextInput
                           testID='InstallDate'
                            style={[
                              EquipmentUiStyles.eqptIdView(fontSize),
                              { paddingVertical: 0 },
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
                      </Pressable>
                    </View>
                  </View>
                )}

                {/* ........................warrentydate........... */}
                {isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE) && (
                  <View
                    onLayout={event => {
                      fieldRefs.current[
                        getFieldName(
                          ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE,
                          equipementUI_keys.Warranty_Date,
                        )
                      ] = event.nativeEvent.layout;
                    }}>
                    <View style={EquipmentUiStyles.EquipView(orientation)}>
                      <View>
                        <Text style={EquipmentUiStyles.headingText(fontSize)}>
                          {getFieldName(
                            ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE,
                            equipementUI_keys.Warranty_Date,
                          )}
                          :
                          {isFieldRequired(
                            ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE,
                          ) && (
                              <Text style={EquipmentUiStyles.requiredAsterisk}>
                                {' '}
                                *
                              </Text>
                            )}
                        </Text>
                      </View>

                      <Pressable
                        onPress={() => {
                          handleDatePickerModalWarranty();
                          Keyboard.dismiss();
                        }}
                        disabled={Boolean(activeDropdownId) || handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE)}
                        style={[EquipmentUiStyles.custnameInputView(
                          highlightedFields,
                          equipementUI_keys.Warranty_Date,
                          orientation,
                        ),
                        styles.fieldDisable(handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE))
                        ]}>
                        <View
                          pointerEvents="none"
                          style={EquipmentUiStyles.textinputIcon}>
                          <TextInput
                            testID='WarrentyDate'
                            style={[
                              EquipmentUiStyles.eqptIdView(fontSize),
                              { paddingVertical: 0 },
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
                      </Pressable>
                    </View>
                  </View>
                )}

                {/* STATUS */}
                {/* {isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQPTSTATUS) && (
                  <View
                    style={
                      Platform.OS === 'ios' && {
                        zIndex: 997,
                        width: '98%',
                        alignSelf: 'center',
                      }
                    }
                    onLayout={event => {
                      fieldRefs.current[
                        getFieldName(
                          ORIGINALEQPTMASTERFIELDS.EQPTSTATUS,
                          equipementUI_keys.Equipment_Status,
                        )
                      ] = event.nativeEvent.layout;
                    }}>
                    <CustomSearchDropdown
                      isLabelRequired={true}
                      ref={dropdownRefs.status}
                      data={statusArray}
                      dropDownLabel={getFieldName(
                        ORIGINALEQPTMASTERFIELDS.EQPTSTATUS,
                        equipementUI_keys.Equipment_Status,
                      )}
                      dropdownIdLabel={'statusId'}
                      dropdownNameLabel={ORIGINALEQPTMASTERFIELDS.EQPTSTATUS}
                      isHighlight={highlightedFields.includes(
                        equipementUI_keys.Equipment_Status,
                      )}
                      isRequired={isFieldRequired(
                        ORIGINALEQPTMASTERFIELDS.EQPTSTATUS,
                      )}
                      value={
                        params?.type === 'Add'
                          ? selectedStatus?.['status']
                            ? selectedStatus?.['status']
                            : showHideFields?.find(
                              i =>
                                i?.master_field ===
                                ORIGINALEQPTMASTERFIELDS.EQPTSTATUS,
                            )?.default_value
                          : selectedStatus?.['status']
                      }
                      placeholder={'status'}
                      activeDropdownId={activeDropdownId}
                      setActiveDropdownId={setActiveDropdownId}
                      pointerEvents={Boolean(activeDropdownId)}
                      openAbove={
                        openAboveMap[equipementUI_keys.Equipment_Status]
                      }
                      onDropDownActive={label => {
                        handleBgColorForDropDown(label);
                        if (!label) {
                          setDropdownScrollDisable(Boolean(label))
                        }
                        handleDropdownOpen(label, dropdownRefs.status);
                      }}
                      onItemSelect={item => {
                        const higlitField = highlightedFields.filter(
                          value => value !== equipementUI_keys.Equipment_Status,
                        );
                        setHasEdited(true);
                        setHighlightedFields(higlitField);
                        setselectedStatus(item);
                      }}
                    />
                  </View>
                )} */}
              </View>
            )}

            {filteredAdditionalFields?.length > 0 && (<Pressable
              onPress={() => funExpand('ADDFIELDSVIEW')}
              disabled={Boolean(activeDropdownId)}>
              <View style={styles.addViewStyle}>
                <AddFieldsIcon width={iconSizeValue} height={iconSizeValue} />
                {/* <Image
                source={require('../../assets/Images/Left_Icon.png')}
                style={styles.addImageStyle(iconSize)}
              /> */}
                <Text style={styles.addTextStyles(fontSize)}>
                  Additional Fields:
                </Text>
                {isAtleastOneRequiredAdditionalField(filteredAdditionalFields) && (
                  <View style={styles.MarginProp}>
                  <Text style={styles.StarMandate}> *</Text>
                </View>
                )}
              </View>
            </Pressable>)}

            {/* Due to dropdown zIndex issue in ios, changed from the FlatList to regular map function*/}
            {/* {AddfieldsExpanded === true && (
            
            <FlatList
              data={preferenceData?.filter((item)=>item?.additional)
                ?.sort((a, b) => a.field_id - b.field_id)
              }
              initialNumToRender={addtionalFields?.length}
              keyExtractor={item => item?.field_id}
              renderItem={renderItemFun}
              keyboardShouldPersistTaps={'handled'}
            />
          )} */}
            {AddfieldsExpanded === true &&
              filteredAdditionalFields
                ?.sort((a, b) => a.field_id - b.field_id)
                .map((item, idx) => renderItemFun(item, idx))}

            {galleryAttachments?.length > 0 && (<Pressable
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
            </Pressable>)}
            <View style={Workorderstyles.newViewTop}>
              {GalleryExpanded && (
                <View style={Workorderstyles.imagesView}>
                  {galleryAttachments?.map((data, index) => (
                    <View style={Workorderstyles.mediaimageLeft} key={index}>
                      <Pressable
                        onPress={() => NavigateToImage(data, index)}
                      // onLongPress={() => HandleAttachmentDeleteModal(data)}
                      >
                        {data?.file_type?.includes('image/') ? (
                          <Image
                            key={data.id}
                            source={
                              data?.thumbnail?.includes(Strings.BASE64)
                                ? { uri: data?.thumbnail }
                                : {
                                  uri: `data:${data?.file_type};base64,${data?.thumbnail}`,
                                }
                            }
                            style={[
                              Workorderstyles.mediaImageStyle(iconSize),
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
                        ) : data?.file_type?.includes('application/pdf') ? (
                          <Image
                            source={require('../../assets/Images/pdfimg.jpg')}
                            style={{
                              width: 48,
                              height: 48,
                              resizeMode: 'cover',
                            }}
                          />
                        ) : data?.file_type?.startsWith('audio/') ? (
                          <Image
                            key={data.id}
                            source={require('../../assets/Images/audio.png')}
                            style={[
                              Workorderstyles.mediaImageStyle(iconSize),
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
                          // Default: Assume video or other
                          <Image
                            source={require('../../assets/Images/videoimage.png')}
                            style={[
                              Workorderstyles.mediaImageStyle(iconSize),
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
                      </Pressable>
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
                            <View
                              style={Workorderstyles.newSubView}
                              key={it.ID}>
                              <Pressable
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
                                        ? { uri: it?.thumbnail }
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
                              </Pressable>
                            </View>
                          ))}
                        </View>
                      );
                    },
                  )}

                  {imageViewExpanded === true && (
                    <Pressable
                      onPress={() => setimageViewExpanded(false)}
                      style={Workorderstyles.newView}
                      hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                      <Icon
                        name={IconNames.CHEVRONUPOUTLINE}
                        size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        color={Colors.black2}
                        style={Workorderstyles.imgLstIcon}
                      />
                    </Pressable>
                  )}
                </View>
              )}
            </View>
            <View style={EquipmentInfoStyles.buttonSubView} />
          </View>
          <DateTimePickerModal
            isVisible={datePickerModalVisible}
            modalPropsIOS={styles.modalPropsIOS}
             backdropStyleIOS={styles.backdropStyleIOS}
            pickerStyleIOS={styles.pickerStyleIOS}
            pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
            pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
            mode={Strings.DATEE}
            // minimumDate={new Date()}
            onConfirm={handleDateConfirm}
            date={new Date(installDate || previousDate)}
            onCancel={() => handleDatePickerModal()}
            // onReset={() => {
            //   setInstallDate('');
            //   setPreviousDate(new Date());
            //   handleDatePickerModal();
            // }} // Your reset function
            clearTextIOS="Reset" // Optionally customize the button text
          />
          <DateTimePickerModal
            isVisible={warrantyDatePickerModalVisible}
            modalPropsIOS={styles.modalPropsIOS}
             backdropStyleIOS={styles.backdropStyleIOS}
            pickerStyleIOS={styles.pickerStyleIOS}
            pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
            pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
            mode={Strings.DATEE}
            onConfirm={handleDateConfirmWarranty}
            date={new Date(warrantyDate || previousWarrentyDate)}
            // minimumDate={new Date()}
            onCancel={() => handleDatePickerModalWarranty()}
            // onReset={() => {
            //   setWarrantyDate('');
            //   setPreviousWarrentyDate(new Date());
            //   handleDatePickerModalWarranty();
            // }} // Your reset function
            clearTextIOS="Reset" // Optionally customize the button text
          />
          <DateTimePickerModal
            isVisible={addfieldsDatePickerStatus}
             modalPropsIOS={styles.modalPropsIOS}
             backdropStyleIOS={styles.backdropStyleIOS}
            pickerStyleIOS={styles.pickerStyleIOS}
            pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
            pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
            mode={Strings.DATEE}
            minimumDate={new Date()}
            display="inline"
            onConfirm={handleAddDateConfirm}
            onCancel={() => handleAddFieldDateModal()}
            date={getSelectedFieldDate()}
            // onReset={() => {
            //   setAdditionalFields(prevValues => {
            //     const updatedFields = prevValues.map(field => {
            //       if (field.field_id === selectedAddFieldDate?.item?.field_id) {
            //         return {
            //           ...field,
            //           value: '',
            //         };
            //       }
            //       return field;
            //     });
            //     handleAddFieldDateModal();
            //     return updatedFields;
            //   });
            // }} // Your reset function
            clearTextIOS="Reset" // Optionally customize the button text
          />

          {ImageModalVisible && <WoListImageModal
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
          />}
          <WorkOrderErrorModal
            errorModal={errorModal}
            HandleCloseErrorModal={HandleCloseErrorModal}
            // dynamicFieldErrors={dynamicFieldErrors}
            modalErrors={modalErrors}
            onErrorPress={handleErrorPress}
          />
          <EquipScanErrorModal visible={equiScanModal} closeModal={() => setEquiScanModal(false)} />
          <EquipAttachmentModal
            visible={equipAttachModal}
            onClose={closeEqAttachModal}
            onCameraPress={() => {
              setCameraVisible(!openCamera);
            }}
            onGalleryPress={() => {
              setShowGalleryModal(!openGallery);
            }}
          />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
};

export default EquipementUI;

const styles = StyleSheet.create({
  pickerComponentStyleIOS: (orientation)=> ({height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',
                   alignItems: 'center',
                   justifyContent: 'center',  }),
  pickerContainerStyleIOS: (orientation)=> ({flexDirection:
                orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
                   alignItems: 'center',
                   justifyContent: 'space-evenly',marginTop:Platform.OS === 'ios' && orientation === Varaitions.LANDSCAPE  &&'10%'}),
  pickerStyleIOS: {alignSelf: 'center',
                   alignItems: 'center',
                   justifyContent: 'center',  },
  backdropStyleIOS: {width:'auto',  },
  modalPropsIOS: {supportedOrientations: ['portrait',
     'landscape'] ,  },
  addViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 8,
    // width: '45%',
    alignItems: 'center',
    // backgroundColor: 'red',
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

  addInputStyle: (emptyRequiredFields, field, fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.14,
    color: Colors.details,
    width: '65%',
    // height: (WINDOWHEIGHT * 4.3) / 100,
    height: 36,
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
    width: '65%',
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
  MarginProp: {
    marginRight: 5,
  },
  StarMandate: {
    color: 'red',
    marginTop: 3,
  },
  fieldDisable: (value) => ({
    backgroundColor: value ? Colors.gray5 : '',
  }),
  scanEquipErrorView: {
    alignItems: 'flex-start',
    marginLeft: 4,
  },
  errorTextColor: {
    color: 'red',
  }
});
