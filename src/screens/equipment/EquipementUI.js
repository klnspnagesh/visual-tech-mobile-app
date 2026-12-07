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
  TouchableWithoutFeedback,
  NativeModules,
} from 'react-native';

const { ImagePreprocessor, DataplateOcr, DocumentEdgeDetector } = NativeModules;

const SCAN_RESULT_KEYS = [
  'productName',
  'model',
  'capacity',
  'volts',
  'serialNumber',
  'manufacturerName',
  'manufactureDate',
  'Serial Number',
  'Manufacturer',
  'Type',
  'Model Number',
  'Note',
  'Location',
  'Warranty Date',
  'Volts',
  'Amps',
  'Capacity',
];

const hasScanResult = resultObject =>
  SCAN_RESULT_KEYS.some(key => String(resultObject?.[key] ?? '').trim()) ||
  Object.keys(resultObject?.additionalFields ?? {}).length > 0;
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import EquipmentInfoStyles from './info/EquipmentInfoStyles';
import FileViewer from 'react-native-file-viewer';
import moment from 'moment';
import {
  EQUIPMENTMODELS,
  ORIGINALEQPTMASTERFIELDS,
  PREFERENCES,
  Varaitions,
  equipementUI_keys,
  equipement_type,
  manufacture_type,
  notesTagsTypes,
  PickerTypes,
} from '../../utils/constants';
import { requestPickerPermission } from '../../components/Permissions/permissionPickerHelper';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import EquipmentUiStyles from './EquipmentUiStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {theme} from '../../theme';
import {
  FlexProps,
  IconNames,
  JustifyContentProps,
  LibraryCategories,
  alignProps,
  scaleIconBox,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import ImageFilled from '../../assets/Images/Galleryimg.png';
import CalendarIcon from '../../assets/Images/calendarFilled.svg';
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
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import CustomSearchDropdown from '../../components/CustomSearchDropdown';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import {
  storeLocalDeviceAttachments,
} from '../../services/LocalDeviceStorage';
import db from '../../sqlDatabase/SqliteMainDb';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WoListImageScreen } from '../workorder/modals/wolistimagemodal/WoListImageScreen';
import { getDynamicPreferences } from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';

import ListIcon from '../../assets/Images/list.svg';
import AddFieldsIcon from '../../assets/Images/addFields.svg';
import WorkOrderErrorModal from '../workorder/workorder/modals/WorkOrderErrorModal';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import { getFileTimestamp } from '../../services/AttachmentServices';
import EquipScanErrorModal from './EquipScanErrorModal';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import EquipAttachmentModal from './modals/EquipAttachmentModal';
import CameraModal from '../workflow/CameraModal';
import ImageResizer from 'react-native-image-resizer';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { equipment_test_ids } from '../../utils/AutomationTestId';
import { isAtleastOneRequiredAdditionalField, getFileCategory } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import { getEquipmentAddPreferencesBasedOnEquipType, getEquipmentModelNumers, getManfAndEquipTypesFromDb } from '../../services/EquipmentServices';
import { uploadDataplate, uploadDataplateOcr, syncDataplateAliases, pushDataplateAliases } from '../../services/AIServices';
import { analyzeDataplate, analyzeDataplateBestEffort, deriveFieldAliases, extractAdditionalFields, inferEquipmentTypeFromText, inferManufacturerFromText, detectEquipmentCategory, UNKNOWN_PLACEHOLDER } from '../../utils/DataplateAnalyzer';
import { findClosestDataplateMatch, findEquipmentTypeForModel, findHistoryByModelInText } from '../../sqlDatabase/LocalDbComponents/DbDataplateOcrHistory';
import { saveDerivedAliases, getAiAliasesByField } from '../../sqlDatabase/LocalDbComponents/DbAiAlias';
import useDataplateScanStore from './DataplateScanStore';
import { fillScannedAdditionalFields } from '../../utils/fillScannedAdditionalFields';
import CustomTextInputField from '../../components/CustomTextInputField';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useAuthStore, useLoginDetailsStore } from '../../store/globalStore';
import AttachmentThumbnail from '../../components/molecules/AttachmentThumbnail';
import { getAttachmentByWoId } from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import { getRolePermission } from '../../utils/rolePermissions';
import { useWalkthroughScroller, useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { CREATE_EQUIPMENT_TOUR_ID } from './CreateEquipmentWalkthrough';
import { renameText, useRenamedText } from '../../Hooks/usePageNames';

// Returns a valid moment for a stored equipment date, or null for null/"null"/unparseable values.
const parseEquipDate = value => {
  if (!value || ['null', 'undefined'].includes(String(value).trim())) return null;
  const parsedDate = moment(value, [moment.ISO_8601, 'YYYY/MM/DD', 'YYYY-MM-DD', 'MM/DD/YYYY'], true);
  return parsedDate.isValid() ? parsedDate : null;
};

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
  registerScrollToTop,
  navigation
}) => {
  const canViewNoteField = getRolePermission('equipment.details.fields.note.view');
  const canEditNoteField = getRolePermission('equipment.details.fields.note.edit');
  const canViewLocationField = getRolePermission('equipment.details.fields.location.view');
  const canEditLocationField = getRolePermission('equipment.details.fields.location.edit');
  const canViewInstallDateField = getRolePermission('equipment.details.fields.install_date.view');
  const canEditInstallDateField = getRolePermission('equipment.details.fields.install_date.edit');
  const canViewModelNumberField = getRolePermission('equipment.details.fields.model_number.view');
  const canEditModelNumberField = getRolePermission('equipment.details.fields.model_number.edit');
  const canViewSerialNumberField = getRolePermission('equipment.details.fields.serial_number.view');
  const canEditSerialNumberField = getRolePermission('equipment.details.fields.serial_number.edit');
  const canViewWarrantyDateField = getRolePermission('equipment.details.fields.warranty_date.view');
  const canEditWarrantyDateField = getRolePermission('equipment.details.fields.warranty_date.edit');
  const canViewEquipmentTypeField = getRolePermission('equipment.details.fields.equipment_type.view');
  const canEditEquipmentTypeField = getRolePermission('equipment.details.fields.equipment_type.edit');
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();
  const canViewManufacturerCodeField = getRolePermission('equipment.details.fields.manufacturer_code.view');
  const canEditManufacturerCodeField = getRolePermission('equipment.details.fields.manufacturer_code.edit');
  // Only restricts the EDIT flow (isFieldVisible/handleDisabledField already only apply
  // role checks when params.type === 'Edit') - Add/Duplicate isn't scoped by fields.*.
  const fieldViewPermissionsByMasterField = {
    [ORIGINALEQPTMASTERFIELDS.EQPTNOTE]: canViewNoteField,
    [ORIGINALEQPTMASTERFIELDS.EQPTLOCATION]: canViewLocationField,
    [ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE]: canViewInstallDateField,
    [ORIGINALEQPTMASTERFIELDS.EQPTMODAL]: canViewModelNumberField,
    [ORIGINALEQPTMASTERFIELDS.EQPTSERIAL]: canViewSerialNumberField,
    [ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE]: canViewWarrantyDateField,
    [ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE]: canViewEquipmentTypeField,
    [ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER]: canViewManufacturerCodeField,
  };
  const fieldEditPermissionsByMasterField = {
    [ORIGINALEQPTMASTERFIELDS.EQPTNOTE]: canEditNoteField,
    [ORIGINALEQPTMASTERFIELDS.EQPTLOCATION]: canEditLocationField,
    [ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE]: canEditInstallDateField,
    [ORIGINALEQPTMASTERFIELDS.EQPTMODAL]: canEditModelNumberField,
    [ORIGINALEQPTMASTERFIELDS.EQPTSERIAL]: canEditSerialNumberField,
    [ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE]: canEditWarrantyDateField,
    [ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE]: canEditEquipmentTypeField,
    [ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER]: canEditManufacturerCodeField,
  };
  const { eqptScanLoader, eqptScanLoading } = useTabData();
  const ContextData = WorkOrderUseContext();
  const { handleAddFieldDateModal, addfieldsDatePickerStatus } = ContextData;
  const { fontSize, iconSize } = useFontSize();
  const [getData, setGetData] = React.useState({});
  const equipObject = data?.equipObj && CommonEquipObj(data?.equipObj);
  const scrollRef = useRef(null);
  // Page tour (mounted by CreateEquipment): section targets, and the scroll
  // view it scrolls to reach them.
  const scrollOffsetRef = useRef(0);
  useWalkthroughScroller(CREATE_EQUIPMENT_TOUR_ID, scrollRef, scrollOffsetRef);
  const infoTourRef = useWalkthroughTarget(CREATE_EQUIPMENT_TOUR_ID, 'info');
  const additionalTourRef = useWalkthroughTarget(CREATE_EQUIPMENT_TOUR_ID, 'additional');
  const galleryTourRef = useWalkthroughTarget(CREATE_EQUIPMENT_TOUR_ID, 'gallery');
  const fieldRefs = useRef({});
  const dropdownRefs = {
    equipmentType: useRef(null),
    manufacturer: useRef(null),
    model: useRef(null),
    status: useRef(null),
    additionalField: useRef(new Map()),
  };
  const hasShownAlertRef = useRef(false);
  const initialEquipTypeCodeRef = useRef(null);
  const initialAdditionalFieldsRef = useRef(null);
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
  const [dataplateCameraVisible, setDataplateCameraVisible] = useState(false);
  const [dataplateCameraFlip, setDataplateCameraFlip] = useState(false);

  const uuid = Uuid();
  const equipmentPreferences = useAuthStore.getState().preferences.equipment;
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
  const iconSizeValue = 22;

  const getWoEquipmentAttachments = React.useCallback(async () => {
    if (data?.equipObj?.equipment_id !== undefined) {
      try {
        db.transaction(
          tx => {
            tx.executeSql(
getAttachmentByWoId,
              // getAttachmentByWoId now has 6 placeholders — see its definition.
              [
                notesTagsTypes.equipment,
                MathTruncHandler(data?.equipObj?.equipment_id),
                MathTruncHandler(data?.equipObj?.equipment_id),
                notesTagsTypes.equipment,
                MathTruncHandler(data?.equipObj?.equipment_id),
                notesTagsTypes.equipment,
              ],
              async (_, results) => {
                if (results.rows.length > 0) {
                  let woEqptAttachments = [];

                  for (let i = 0; i < results.rows.length; i++) {
                    let rowItem = results.rows.item(i);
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
                      // The attachment's true home (independent of which link this screen
                      // matched it through) — for display only, e.g. WoListImageScreen's
                      // footer. Never use these for the delete-location gate; that must stay
                      // on reference_type/reference_id above.
                      home_reference_type: rowItem?.home_reference_type,
                      home_reference_id: rowItem?.home_reference_id,
                      technician_id: rowItem?.technician_id,
                      thumbnail: rowItem?.thumbnail_url || rowItem?.original_path_url || rowItem?.path_url,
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

      setOpenAboveMap(prev => ({ ...prev, [label]: false }));

      false ? setDropdownScrollDisable(true) : scrollToTarget(ref);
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
      setOpenAboveMap(prev => ({ ...prev, [label]: false }));
      setDropdownScrollDisable(true)
      // Alert.alert("sdsds", JSON.stringify(shouldOpenAbove))
      // shouldOpenAbove ? setDropdownScrollDisable(true) :
       scrollToTargetForAddlitonalDropdown(ref);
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
        active: String(selectedStatus?.statusId ?? ''),
        unit_reference: String(equipObject?.unit_reference ?? '0'),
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
  ) => {
    try {
      if (!equipmentPreferences?.length) return;

      const originalFields = [];
      const additionalFields = [];
      const fieldMap = {};

      // 🔥 Single loop split + map build
      for (const pref of equipmentPreferences) {
        if (pref?.additional) {
          additionalFields.push({
              ...pref,
              value: pref.default_value ?? '',
            });
        } else {
          originalFields.push(pref);
          fieldMap[pref?.master_field] = pref;
        }
      }
      // Show original fields immediately
      setShowHideFields(originalFields);

      // =====================
      // EDIT MODE
      // =====================
      if (type === 'Edit') {
        if (data?.equipObj && Object.keys(data.equipObj).length > 0) {
          const additionalfields =
            await getEquipmentAddPreferencesBasedOnEquipType(
              data?.equipObj?.equipment_type
            );

          const mappedFields = additionalfields.map(item => ({
            ...item,
            value: data?.equipObj?.[item?.master_field] ?? '',
          }));

          initialEquipTypeCodeRef.current = data?.equipObj?.equipment_type ?? null;
          initialAdditionalFieldsRef.current = mappedFields;

          setAdditionalFields(mappedFields);
        } else {
          setAdditionalFields(additionalFields);
        }
        return; // stop here for edit
      }

      // =====================
      // ADD MODE
      // =====================
      if (type === 'Add') {
        const presentDate = moment().format('YYYY-MM-DD');

        // Only prefill defaults for fields that are enabled in create mode.
        const isCreateEnabled = key => !!fieldMap[key]?.create;
        const getDefault = key =>
          isCreateEnabled(key) ? fieldMap[key]?.default_value || '' : '';

        // 🔥 No more .find()
        setEquipLoc(getDefault(ORIGINALEQPTMASTERFIELDS.EQPTLOCATION));
        setEquipSeqNo(getDefault(ORIGINALEQPTMASTERFIELDS.EQPTSERIAL));
        setEquipNote(getDefault(ORIGINALEQPTMASTERFIELDS.EQPTNOTE));

        const equipmentTypeValue =
          getDefault(ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE);

        const manufacturerValue =
          getDefault(ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER);

        const matchedEquipType =
          equipement_type?.find(
            it =>
              it?.equipment_code?.toLowerCase() ===
              equipmentTypeValue?.toLowerCase()
          ) ?? {};

        const matchedManType =
          manufacture_type?.find(
            it =>
              it?.manufacturer_code?.toLowerCase() ===
              manufacturerValue?.toLowerCase()
          ) ?? {};

        setEquipType(matchedEquipType);
        setManfactureID(matchedManType);

        const installDateValue =
          getDefault(ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE);

        const warrantyDateValue =
          getDefault(ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE);

        setInstallDate(
          installDateValue?.trim()
            ? installDateValue
            : isCreateEnabled(ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE)
              ? presentDate
              : ''
        );

        setWarrantyDate(
          warrantyDateValue?.trim() ? warrantyDateValue : ''
        );
        if(matchedEquipType?.equipment_code){
          setAddFieldsDynamic(matchedEquipType?.equipment_code);
        }else{
          setAdditionalFields(additionalFields);
        }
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
    // const modalsResponse = await getEquipmentModelNumers(EQUIPMENTMODELS);

    // if (Array.isArray(modalsResponse) && modalsResponse.length > 0) {
    //   setEquipModels(modalsResponse);
    //   setBackupEquipModels(modalsResponse);
    // } else {
    //   setEquipModels([]);
    //   setBackupEquipModels([]);
    // }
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
            ) ??
            (equipObject?.manufacturer_code
              ? {manufacturer_code: equipObject?.manufacturer_code}
              : {}),
      );

      setEquipType(
        equipObject?.name
          ? equipObject?.name
          : equipTypesAndManufacturers?.equipTypes?.find(
              item =>
                item?.equipment_code === equipObject?.equipment_type,
            ) ??
            (equipObject?.equipment_type
              ? {equipment_code: equipObject?.equipment_type}
              : {}),
      );

      // Drop null/unparseable dates so the picker never gets an Invalid Date and bad values aren't saved back
      setWarrantyDate(parseEquipDate(equipObject?.warranty_date) ? equipObject?.warranty_date : '');
      setInstallDate(parseEquipDate(equipObject?.installed_date) ? equipObject?.installed_date : '');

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

  let formattedText = text?.replace(/^\s+/, "");
  
  formattedText = formattedText?.replace(/\s{2,}$/, ' ');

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
    const isDate = item?.control_type === 'Date';
    const isBrowseAdditional =
      item?.additional === true &&
      (item?.control_type === 'Browse' || Number(item?.browse) > 0);

    const isDisabled = handleDisabledAdditionalField(item);
    const hasError = emptyRequiredFields?.includes(item?.field_id);

    const isDropdownActive = item?.name === activeDropdownId;

    const placeholderMap = {
      Numeric: 'Enter Numeric Value',
      integer: 'Enter Numbers',
      Character: 'Enter Text',
      Date: 'Select Date',
    };

    const keyboardMap = {
      Numeric: 'numeric',
      integer: 'phone-pad',
    };

    const placeholder =
      placeholderMap[item?.control_type] || 'Enter Value';

    const keyboardType =
      keyboardMap[item?.control_type] || 'default';

    const multiline = item?.control_type !== 'Numeric';

    const renderBrowse = () => (
      <BrowseDropdown
        ref={el => {
          if (el) {
            dropdownRefs.additionalField.current.set(
              item?.field_id,
              el,
            );
          }
        }}
        browseData={item}
        validationError={hasError}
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
        isDisabled={isDisabled}
        setdataChanged={setHasEdited}
      />
    );

    const renderTextInput = () => (
      <CustomTextInputField
        placeholder={placeholder}
        value={item?.value}
        editable={!Boolean(activeDropdownId)}
        label={item?.name}
        renameLabel={false}
        required={item?.required}
        errorBorder={hasError}
        onChangeText={text => onChangeTextHandler(text, item)}
        multiline={multiline}
        keyboardType={keyboardType}
        isDisabled={isDisabled}
        maxLength={item?.characterlength ? parseInt(item?.characterlength) : 100}
        testID={equipment_test_ids.equipment_additional_text_field(item?.field_id)}
      />
    );

    const renderDate = () => (
      <Pressable
        testID={equipment_test_ids.equipment_additional_date_field(item?.field_id)}
        accessible={true}
        accessibilityLabel={equipment_test_ids.equipment_additional_date_field(item?.field_id)}
        onPress={() => {
          showDatePicker(index, item.field_id, item);
          Keyboard.dismiss();
        }}
        disabled={Boolean(activeDropdownId)}
      >
        <CustomTextInputField
          testID={equipment_test_ids.add_fields_equipment_date}
          accessible={true}
          accessibilityLabel={equipment_test_ids.add_fields_equipment_date}
          placeholder="Select Date"
          value={formatViewDate(item?.value)}
          editable={false}
          label={item?.name}
          renameLabel={false}
          required={item?.required}
          errorBorder={hasError}
          rightIconRequire
          LogoComponent={dateIcon}
          isDisabled={isDisabled}
        />
      </Pressable>
    );

    return (
      <View
        key={`${index}aa`}
        style={[
          Platform.OS === 'ios' && {
            zIndex: isDropdownActive ? 999 : 0,
          },
        ]}
        pointerEvents={isDisabled ? 'none' : 'auto'}
      >
        <View
          ref={ref => {
            fieldRefs.current[item?.name] = ref;
          }}
        >
          {isDate
            ? renderDate()
            : isBrowseAdditional
              ? renderBrowse()
              : renderTextInput()}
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

  // Shared on-device OCR pipeline: edge-crop -> Python glare/illumination fix
  // -> ML Kit 2-pass recognition. Used by BOTH the live camera scan and
  // gallery/uploaded images so OCR quality is identical regardless of source.
  // Returns the recognized text plus the base64 the caller hands to
  // recognizeText().
  const deleteTempFile = path => {
    if (typeof path !== 'string' || !path) return;
    RNFS.unlink(path.replace('file://', '')).catch(() => {});
  };

  const runDataplateOcrOnImage = async (imagePath, options = {}) => {
    let lastImage = imagePath;
    let edgeDetectorCropped = !!options.preCropped;
    let edgeOutputPath = null;
    const fallbackPath = options.fallbackPath || imagePath;
    if (DocumentEdgeDetector && !options.preCropped) {
      try {
        const edgeResult = await DocumentEdgeDetector.detectAndCrop(imagePath);
        if (edgeResult?.path) {
          edgeOutputPath = edgeResult.path;
          lastImage = edgeResult.path;
          edgeDetectorCropped = !!edgeResult?.cropped;
        }
      } catch (e) {
        // detection failed — fall back to the original, uncropped image
      }
    }

    const base64Image = await RNFS.readFile(lastImage, 'base64');

    const ocrPath = async (p, degrees = 0) => {
      try {
        const mlKitPath = p.startsWith('file://') ? p : `file://${p}`;
        let r = null;
        if (degrees) {
          if (DataplateOcr.recognizeTextRotated) {
            r = await DataplateOcr.recognizeTextRotated(mlKitPath, degrees);
          }
        } else {
          r = await DataplateOcr.recognizeText(mlKitPath);
        }
        return r?.text || null;
      } catch (_) {
        return null;
      }
    };
    // Score OCR text by how many dataplate fields the parser can pull from it —
    // a direct, objective measure of how usable the recognized text is.
    const scoreText = (t) => (t ? Object.keys(analyzeDataplate(t).fields).length : -1);

    // A) OCR the raw (edge-cropped, NON-preprocessed) image.
    const rawText = await ocrPath(lastImage);

    // B) OCR the preprocessed (glare/illumination-corrected) image.
    let ppText = null;
    let preprocessedPath = null;
    if (ImagePreprocessor) {
      try {
        const ppJson = await ImagePreprocessor.preprocessImage(base64Image);
        const pp = JSON.parse(ppJson);
        if (pp.success) {
          preprocessedPath = `${RNFS.CachesDirectoryPath}/pp_${Date.now()}.jpg`;
          await RNFS.writeFile(preprocessedPath, pp.data, 'base64');
          ppText = await ocrPath(preprocessedPath);
        }
      } catch (_) {
        // preprocessing failed — raw-only
      }
    }
    if (preprocessedPath) {
      await RNFS.unlink(preprocessedPath).catch(() => {});
    }

    // Use whichever source yields more parseable fields. Tie -> raw (no
    // preprocessing artifacts, original pixels). Preprocessing frequently
    // destroys detail on shiny embossed plates, so this lets each scan pick
    // the source that actually reads better instead of always preprocessing.
    const rawScore = scoreText(rawText);
    const ppScore = scoreText(ppText);
    const useRaw = rawScore >= ppScore;
    let ocrText = useRaw ? rawText : ppText;
    let ocrBase64 = base64Image;
    let bestScore = Math.max(rawScore, ppScore);
    const textLength = t => (t || '').length;
    const isBetter = t => {
      const s = scoreText(t);
      return s > bestScore || (s === bestScore && textLength(t) > textLength(ocrText) * 1.5);
    };

    if (edgeDetectorCropped && (bestScore < 3 || textLength(ocrText) < 100)) {
      const originalText = await ocrPath(fallbackPath);
      if (isBetter(originalText)) {
        ocrText = originalText;
        bestScore = scoreText(originalText);
        lastImage = fallbackPath;
        ocrBase64 = await RNFS.readFile(fallbackPath, 'base64');
      }
    }

    if (bestScore < 2 && textLength(ocrText) < 60) {
      for (const degrees of [180, 90, 270]) {
        const rotatedText = await ocrPath(lastImage, degrees);
        if (isBetter(rotatedText)) {
          ocrText = rotatedText;
          bestScore = scoreText(rotatedText);
        }
        if (bestScore >= 2) break;
      }
    }
    if (edgeOutputPath && edgeOutputPath !== lastImage) {
      deleteTempFile(edgeOutputPath);
    }
    return { ocrText, ocrBase64, lastImage };
  };

  const ocrBatchStartedRef = React.useRef(false);
  React.useEffect(() => {
    if (!__DEV__ || ocrBatchStartedRef.current || !backupManfacturerArr?.length) return;
    const runOcrBatch = async () => {
      const dir = `${RNFS.ExternalDirectoryPath}/ocr_batch`;
      if (!(await RNFS.exists(dir))) return;
      ocrBatchStartedRef.current = true;
      const files = (await RNFS.readDir(dir))
        .filter(f => f.isFile() && /\.(jpe?g|png)$/i.test(f.name))
        .sort((a, b) => a.name.localeCompare(b.name));
      console.log('[OCRBATCH] start count=', files.length);
      const aliasesByField = await getAiAliasesByField();
      for (const file of files) {
        try {
          const { ocrText } = await runDataplateOcrOnImage(file.path);
          const fields = { ...analyzeDataplateBestEffort(ocrText || '', aliasesByField).fields };
          await enrichOfflineFields(ocrText || '', fields);
          const payload = JSON.stringify({ name: file.name, ocrText, fields });
          const partCount = Math.ceil(payload.length / 2500);
          for (let part = 0; part < partCount; part++) {
            console.log(`[OCRBATCH] part ${file.name} ${part}/${partCount} ${payload.slice(part * 2500, (part + 1) * 2500)}`);
          }
          console.log('[OCRBATCH] result', file.name);
        } catch (e) {
          console.log('[OCRBATCH] failed', file.name, e?.message);
        }
      }
      await RNFS.moveFile(dir, `${dir}_done_${Date.now()}`).catch(() => {});
      console.log('[OCRBATCH] done');
    };
    runOcrBatch();
  }, [backupManfacturerArr]);

  React.useEffect(() => {
    const processScanner = async () => {
      eqptScanLoader(true);
      try {
       if(openCamera)
        { const cameraGranted = await requestPickerPermission(PickerTypes.PICKERIMAGE);
        if (cameraGranted) {
          openCamera = false;
          HandleCloseErrorModal();
          setDataplateCameraFlip(false);
          setDataplateCameraVisible(true);
        } else {
          setEquiScanModal(true);
        }}
        else if(openGallery){
          // iOS can't present the picker while the attachment sheet Modal is
          // still animating out; the presentation silently fails and the
          // promise never resolves, leaving the scan spinner up forever.
          if (Platform.OS === 'ios') {
            await new Promise(resolve => setTimeout(resolve, 500));
          }
          const result = await launchImageLibrary({
            mediaType: 'photo',
            includeBase64: true,
            quality: 0.8,
          });
          if (result.assets && result.assets.length > 0) {
            const asset = result.assets[0];
            if (asset.base64) {
              setShowGalleryModal(false);
              closeEqAttachModal();
              HandleCloseErrorModal();
              // Run the SAME on-device OCR pipeline the camera scan uses on the
              // uploaded image, so a picked photo is OCR'd exactly like a live
              // scan — no separate scan step. Native modules need a file path,
              // so stage the picked image to a temp file first.
              const uploadPath = `${RNFS.CachesDirectoryPath}/upload_${Date.now()}.jpg`;
              await RNFS.writeFile(uploadPath, asset.base64, 'base64');
              try {
                const { ocrText, lastImage } = await runDataplateOcrOnImage(uploadPath);
                // Extract fields from the pipeline's OCR text, but save/display
                // the ORIGINAL picked photo (not the grayscale preprocessed
                // copy) as the equipment attachment.
                await recognizeText(asset.base64, lastImage, ocrText);
              } finally {
                await RNFS.unlink(uploadPath).catch(() => {});
              }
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

  const handleDataplateCapture = async photo => {
    setDataplateCameraVisible(false);
    let rawScanPath = photo?.path;
    if (typeof rawScanPath !== 'string' || rawScanPath.length === 0) {
      setEquiScanModal(true);
      return;
    }
    eqptScanLoader(true);
    try {
      closeEqAttachModal();
      try {
        const resized = await ImageResizer.createResizedImage(
          rawScanPath, 3000, 3000, 'JPEG', 92, 0, undefined, false,
          { mode: 'contain', onlyScaleDown: true },
        );
        if (resized?.uri) {
          await RNFS.unlink(rawScanPath.replace('file://', '')).catch(() => {});
          rawScanPath = resized.uri;
        }
      } catch (_) {
        rawScanPath = photo.path;
      }
      let ocrInputPath = rawScanPath;
      let ocrOptions = {};
      if (Array.isArray(photo.quad) && typeof DocumentEdgeDetector?.cropToQuad === 'function') {
        try {
          const liveCrop = await DocumentEdgeDetector.cropToQuad(rawScanPath, photo.quad, photo.viewAspect || 0);
          if (liveCrop?.path) {
            ocrInputPath = liveCrop.path;
            ocrOptions = { preCropped: true, fallbackPath: rawScanPath };
          }
        } catch (_) {
          ocrInputPath = rawScanPath;
        }
      }
      const { ocrText, ocrBase64, lastImage } =
        await runDataplateOcrOnImage(ocrInputPath, ocrOptions);
      [...new Set([rawScanPath, ocrInputPath])]
        .filter(path => path !== lastImage)
        .forEach(deleteTempFile);
      await recognizeText(ocrBase64, lastImage, ocrText);
    } catch (error) {
      Alert.alert('Scanner Error', error.message || 'ERROR.');
    } finally {
      eqptScanLoader(false);
    }
  };

  const handleDataplateCameraClose = () => {
    setDataplateCameraVisible(false);
    setEquiScanModal(true);
  };

  const normalizeAIDate = (dateStr) => {
  if (!dateStr) return '';

  // Handles MM/DD/YYYY
  const parts = dateStr.split('/');
  if (parts.length !== 3) return '';

  const [month, day, year] = parts.map(Number);
  if (!month || !day || !year) return '';

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

  const resolveOfflineEquipmentType = async (ocrText, model, historyMatch) => {
    try {
      const fromModel = await findEquipmentTypeForModel(model);
      if (fromModel) return fromModel;
      const fromText = inferEquipmentTypeFromText(ocrText, backupEquipTypeArr);
      if (fromText) return fromText;
      const fromHeader = detectEquipmentCategory(ocrText);
      if (fromHeader) return fromHeader;
      const match = historyMatch === undefined ? await findClosestDataplateMatch(ocrText) : historyMatch;
      return match?.equipmentType || '';
    } catch (error) {
      console.error('resolveOfflineEquipmentType error:', error);
      return '';
    }
  };

  const enrichOfflineFields = async (ocrText, fields, historyMatch) => {
    const modelHit = await findHistoryByModelInText(ocrText);
    if (modelHit?.model) {
      fields.model = modelHit.model;
      if (modelHit.manufacturerName) {
        fields.manufacturerName = modelHit.manufacturerName;
      }
    }
    if (!modelHit?.manufacturerName) {
      const parsedName = String(fields.manufacturerName || '').trim().toLowerCase();
      const parsedIsKnown = parsedName.length > 0 && backupManfacturerArr?.some(mfg =>
        String(mfg?.manufacturer_code || '').trim().toLowerCase() === parsedName ||
        String(mfg?.manufacturer_name || '').trim().toLowerCase() === parsedName ||
        String(mfg?.manufacturer_description || '').trim().toLowerCase() === parsedName,
      );
      if (!parsedIsKnown) {
        const fromList = inferManufacturerFromText(ocrText, backupManfacturerArr);
        if (fromList) {
          fields.manufacturerName = fromList;
        }
      }
    }
    const equipType = await resolveOfflineEquipmentType(ocrText, fields.model, historyMatch);
    if (equipType) {
      fields['Type'] = equipType;
    }
    if (!fields['Note'] && fields.manufactureDate) {
      fields['Note'] = `MFR DATE ${fields.manufactureDate}`;
    }
    // Same shape as the AI response: every other spec on the plate, bound to the
    // equipment type's additional fields by applyOcrResult.
    fields.additionalFields = extractAdditionalFields(ocrText, fields);
    return fields;
  };

  const withoutPlaceholder = value => (value === UNKNOWN_PLACEHOLDER ? '' : value);

  const recognizeText = async (base64Image, _uri, ocrText = null) => {
    try {
      if (ocrText !== null) {
        if (IsConnected) {
          // Refresh the local alias dictionary from the shared backend table for
          // NEXT time — fire-and-forget so a slow/absent endpoint never blocks
          // the scan (this used to await and hung ~30s on a 404).
          syncDataplateAliases().catch(() => {});
          // The dataplate AI is IMAGE-based (/Equipment/upload/dataplate) — send
          // the image, not OCR text (the text /ocr endpoint doesn't exist -> 404).
          const apiResponse = await uploadDataplate(base64Image, []);
          if (apiResponse?.success && apiResponse?.data) {
            const resultObject = apiResponse.data?.text?.result || apiResponse.data;
            // Learn the label the AI keyed off each field (e.g. "S/N" -> serial)
            // by pairing the AI's returned values with our on-device OCR text.
            // Store locally AND push to the shared table (created_by = device_id).
            const derivedAliases = deriveFieldAliases(ocrText, resultObject);
            saveDerivedAliases(derivedAliases);
            const deviceIdOnline = useLoginDetailsStore.getState()?.[Strings.DEVICE_ID] || '';
            pushDataplateAliases(derivedAliases, deviceIdOnline);
            await applyOcrResult({ resultObject, base64Image, _uri, ocrText });
            return;
          }
        }

        // Offline (or the online lookup failed/found nothing) — layer the
        // local history match over the on-device parser so MFG/Model are
        // always populated with the best available estimate, never blank.
        // Merge learned/synced AI aliases into the parser's label matching.
        const aliasesByField = await getAiAliasesByField();
        const fields = { ...analyzeDataplate(ocrText, aliasesByField).fields };

        let historyMatch;
        if (!fields.manufacturerName || !fields.model) {
          historyMatch = await findClosestDataplateMatch(ocrText);
          if (historyMatch) {
            fields.manufacturerName = fields.manufacturerName || historyMatch.manufacturerName;
            fields.model = fields.model || historyMatch.model;
          }
        }

        if (!fields.manufacturerName || !fields.model) {
          const bestEffort = analyzeDataplateBestEffort(ocrText, aliasesByField);
          fields.manufacturerName = fields.manufacturerName || withoutPlaceholder(bestEffort.fields.manufacturerName);
          fields.model = fields.model || withoutPlaceholder(bestEffort.fields.model);
        }

        await enrichOfflineFields(ocrText, fields, historyMatch);

        await applyOcrResult({ resultObject: fields, base64Image, _uri, ocrText });
        return;
      }

      const response = await uploadDataplate(base64Image, []);

      if (!response?.success) {
        // AI/API failed (e.g. 500/404) — fall back to the on-device OCR + local
        // parser instead of failing outright, so a scan always yields a result.
        try {
          const tmpPath = `${RNFS.CachesDirectoryPath}/aifallback_${Date.now()}.jpg`;
          await RNFS.writeFile(tmpPath, base64Image, 'base64');
          const { ocrText: localOcrText, lastImage: localLastImage } = await runDataplateOcrOnImage(tmpPath);
          await RNFS.unlink(tmpPath).catch(() => {});
          if (localLastImage !== tmpPath) deleteTempFile(localLastImage);
          if (localOcrText) {
            const aliasesByField = await getAiAliasesByField();
            const bestEffortFields = analyzeDataplateBestEffort(localOcrText, aliasesByField).fields;
            const localFields = {
              ...bestEffortFields,
              manufacturerName: withoutPlaceholder(bestEffortFields.manufacturerName),
              model: withoutPlaceholder(bestEffortFields.model),
            };
            await enrichOfflineFields(localOcrText, localFields);
            await applyOcrResult({ resultObject: localFields, base64Image, _uri, ocrText: localOcrText });
            return;
          }
        } catch (_) {
          // fall through to the alert below
        }
        Alert.alert(
          'Dataplate Scan Failed',
          response?.error || 'Failed to process dataplate image. Please try again.'
        );
        eqptScanLoader(false);
        return;
      }

      const resultObject = response.data?.text?.result || response.data;
      await applyOcrResult({ resultObject, base64Image, _uri, ocrText: null });
    } catch (error) {
      console.error('Error in recognizeText:', error);
      eqptScanLoader(false);
    }
  };

  const saveOcrAttachment = async (base64Image, _uri) => {
    try {
      let EquipmentImage = await getUserFromStorageAsync(Strings.EQUIPMENTIMAGE);
      if (EquipmentImage !== undefined) {
        await AsyncStorage.removeItem(Strings.EQUIPMENTIMAGE);
      }
      const uuidNo = await generateUuidGlobal();
      // Strip path characters (e.g. "COMBI STEAMER/OVEN ELECTRIC") so RNFS doesn't treat them as directories.
      // const safeEquipType = String(data?.equipObj?.equipment_type ?? '').replace(/[^A-Za-z0-9_-]/g, '_');
      // In Add mode the equipment isn't saved yet, so there is no equipment_id.
      // const equipIdPart = data?.equipObj?.equipment_id
      //   ? MathTruncHandler(data.equipObj.equipment_id)
      //   : 'dataplate_';
      // const imageFileName = equipIdPart + safeEquipType + uuidNo + '.jpg';
      // Preview before the equipment is saved; CreateEquipment renames it to <type>_<timestamp> on save.
      const imageFileName = `dataplate_${getFileTimestamp()}.jpg`;
      const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
        'original_' + imageFileName,
        base64Image,
      );
      const localfileattachmentscompressed = await storeLocalDeviceAttachments(
        imageFileName,
        base64Image,
      );
      const EqImageInpObj = {
        file_type: 'image/jpg',
        filename: imageFileName,
        content: base64Image,
        work_order_id: sono,
        reference_id: uuidNo,
        reference_type: notesTagsTypes.equipment,
        uuid_uuid: uuidNo,
        id: uuidNo,
        thumbnail: `data:'image/jpg';base64,${base64Image}`,
        'thumbnail-name': imageFileName,
        attachment_name: imageFileName,
        file_path: localfileattachmentscompressed,
        original_file_path: localfileattachmentsoriginal,
      };
      await saveUserInLocalStorageAsync(base64Image, Strings.EQUIPMENTIMAGE);
      setTempScanAttachments([EqImageInpObj]);
      setGalleryAttachments(prevAttachs => {
        if (tempScanAttachments.length > 0) {
          return prevAttachs.map(att =>
            att.reference_type === notesTagsTypes.equipment && tempScanAttachments.some(tmp => tmp.id === att.id)
              ? EqImageInpObj
              : att
          );
        }
        return [...prevAttachs, EqImageInpObj];
      });
      deleteTempFile(_uri);
      eqptScanLoader(false);
      setHasEdited(true);
    } catch (error) {
      console.error('Error in saveOcrAttachment:', error);
      eqptScanLoader(false);
    }
  };

  const applyOcrResult = async ({ resultObject, base64Image, _uri, ocrText }) => {
    if (!hasScanResult(resultObject)) {
      deleteTempFile(_uri);
      eqptScanLoader(false);
      Alert.alert(Strings.NO_DATAPLATE_DATA_TITLE, Strings.NO_DATAPLATE_DATA_MESSAGE);
      return;
    }
    useDataplateScanStore.getState().setScanOcrText(ocrText || null);
    eqptScanLoader(true);
    try {
      // Only fill fields that are shown and editable for the current mode
      // (create in Add mode, edit permission in Edit mode).
      const canFill = key => isFieldVisible(key) && !handleDisabledField(key);
      const canSetSerial = canFill(ORIGINALEQPTMASTERFIELDS.EQPTSERIAL);
      const canSetNote = canFill(ORIGINALEQPTMASTERFIELDS.EQPTNOTE);
      const canSetLocation = canFill(ORIGINALEQPTMASTERFIELDS.EQPTLOCATION);
      const canSetWarrantyDate = canFill(ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE);
      const canSetManufacturer = canFill(ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER);
      const canSetEquipType = canFill(ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE);
      const canSetModel = canFill(ORIGINALEQPTMASTERFIELDS.EQPTMODAL);

      // Scanned text bypasses the input's maxLength and leading-space trim, so
      // collapse line breaks/extra spaces and cut it to the note's limit.
      const noteMaxLength = getFieldCharLength(ORIGINALEQPTMASTERFIELDS.EQPTNOTE, 500);
      let noteFilled = false;
      const setScannedNote = value => {
        const note = String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, noteMaxLength);
        if (!canSetNote || !note) return;
        setEquipNote(note);
        noteFilled = true;
      };

      // Support both API result keys and OCR-parsed dataplate keys
      const serialNumber = resultObject.serialNumber ?? resultObject['Serial Number'] ?? '';
      const aiManufacturer = canSetManufacturer ? resultObject.manufacturerName ?? resultObject['Manufacturer'] ?? '' : '';
      const aiEquipmentType = canSetEquipType ? resultObject['Type'] ?? '' : '';
      const aiModelNumber = resultObject.model ?? resultObject['Model Number'] ?? '';
      const noteVal = canSetNote ? resultObject['Note'] ?? '' : '';
      const locationVal = canSetLocation ? resultObject['Location'] ?? '' : '';

      // Each scan starts with a clean slate; errors from a previous scan don't carry over.
      setScanEquipErrors({});

      // The additional fields on screen; replaced when the scan loads a new equipment type.
      let scanAdditionalFields = addtionalFields;

      if (canSetSerial && String(serialNumber).trim()) {
        setEquipSeqNo(serialNumber);
        setSerial(serialNumber);
      }
      setScannedNote(noteVal);
      if (canSetLocation && String(locationVal).trim()) {
        setEquipLoc(locationVal);
      }
      let aiEquipmentTypeMatched = false;
      let aiManufacturerMatched = false;
      let aiEquipmentTypeAmbiguous = false;
      let aiManufacturerAmbiguous = false;

      const aiWarrantyDate = normalizeAIDate(resultObject['Warranty Date']);
      if (canSetWarrantyDate && aiWarrantyDate) {
        setWarrantyDate(aiWarrantyDate);
      }

      const matchLike = (searchValue, targetValue) => {
        if (!searchValue || !targetValue) return false;
        const search = searchValue.toLowerCase().trim();
        const target = targetValue.toLowerCase().trim();
        return search === target;
      };

      const toWords = value => String(value ?? '').toLowerCase().match(/[a-z0-9]+/g) || [];

      const findWordMatch = (searchValue, items, getTarget) => {
        const searchWords = toWords(searchValue);
        if (!searchWords.length) return {};
        const searchSet = new Set(searchWords);
        let best;
        let bestShared = 0;
        let bestSize = Infinity;
        let bestKey = '';
        let ambiguous = false;
        // getTarget may return several values (e.g. code, name and description); each is
        // scored on its own, and only a tie between different items is ambiguous.
        (items || []).forEach(item => {
          [].concat(getTarget(item)).forEach(target => {
            const targetSet = new Set(toWords(target));
            if (!targetSet.size) return;
            const targetWords = [...targetSet];
            const targetKey = [...targetWords].sort().join(' ');
            const isMatch =
              targetWords.every(word => searchSet.has(word)) ||
              [...searchSet].every(word => targetSet.has(word));
            if (!isMatch) return;
            const shared = targetWords.filter(word => searchSet.has(word)).length;
            if (shared > bestShared || (shared === bestShared && targetSet.size < bestSize)) {
              best = item;
              bestShared = shared;
              bestSize = targetSet.size;
              bestKey = targetKey;
              ambiguous = false;
            } else if (
              shared === bestShared &&
              targetSet.size === bestSize &&
              targetKey !== bestKey &&
              item !== best
            ) {
              ambiguous = true;
            }
          });
        });
        return ambiguous ? { ambiguous } : { item: best };
      };

      if (aiManufacturer) {
        // Exact match on code, then name, then description; failing that, a word match
        // across all three (a typo in one, e.g. the description, is covered by the others).
        let matchedManufacturer;
        for (const field of ['manufacturer_code', 'manufacturer_name', 'manufacturer_description']) {
          matchedManufacturer = backupManfacturerArr?.find(mfg => matchLike(aiManufacturer, mfg?.[field]));
          if (matchedManufacturer) break;
        }
        if (matchedManufacturer) {
          setManfactureID(matchedManufacturer);
          aiManufacturerMatched = true;
        } else {
          const { item: wordMatchedManufacturer, ambiguous } = findWordMatch(
            aiManufacturer,
            backupManfacturerArr,
            mfg => [mfg?.manufacturer_description, mfg?.manufacturer_name, mfg?.manufacturer_code],
          );
          aiManufacturerAmbiguous = !!ambiguous;
          if (wordMatchedManufacturer) {
            setManfactureID(wordMatchedManufacturer);
            aiManufacturerMatched = true;
          }
        }
      }

      if (aiEquipmentType) {
        // Same as the manufacturer: exact match on code, then name, then description;
        // failing that, a word match across all three.
        let matchedEquipType;
        for (const field of ['equipment_code', 'equipment_type_name', 'equipment_description']) {
          matchedEquipType = backupEquipTypeArr?.find(eqType => matchLike(aiEquipmentType, eqType?.[field]));
          if (matchedEquipType) break;
        }
        if (matchedEquipType) {
          setEquipType(matchedEquipType);
          aiEquipmentTypeMatched = true;
          setScannedNote(matchedEquipType?.equipment_description)
          scanAdditionalFields = await setAddFieldsDynamic(matchedEquipType?.equipment_code);
        } else {
          const { item: wordMatchedEquipType, ambiguous } = findWordMatch(
            aiEquipmentType,
            backupEquipTypeArr,
            eqType => [eqType?.equipment_description, eqType?.equipment_type_name, eqType?.equipment_code],
          );
          aiEquipmentTypeAmbiguous = !!ambiguous;
          if (wordMatchedEquipType) {
            setEquipType(wordMatchedEquipType);
            aiEquipmentTypeMatched = true;
            setScannedNote(wordMatchedEquipType?.equipment_description)
            scanAdditionalFields = await setAddFieldsDynamic(wordMatchedEquipType?.equipment_code);
          }
        }
      }

      if (aiModelNumber) {
        if (!IsConnected) {
          canSetModel && setModelNumber({ model: aiModelNumber, category: 'manual' });
        } else {
          const dynamicUrl = `${EQUIPMENTMODELS}?model=${encodeURIComponent(aiModelNumber)}`;
          const modalsResponse = await getEquipmentModelNumers(dynamicUrl, { reportError: true });

          if (modalsResponse === null) {
            if (canSetModel) {
              setModelNumber({ model: aiModelNumber, category: 'manual' });
              setScanEquipErrors(prev => ({
                ...prev,
                model: `Could not verify model "${aiModelNumber}". Check connection.`,
              }));
            }
          } else if (modalsResponse?.length > 0) {
            canSetModel && setModelNumber(modalsResponse[0]);
            // Also update equipment type and manufacturer from the matched model
            if (canSetEquipType && modalsResponse[0]?.equip_type) {
              const equiTypeFromModel = backupEquipTypeArr?.find(
                it => it?.equipment_code === modalsResponse[0]?.equip_type
              );
              if (equiTypeFromModel) {
                setEquipType(equiTypeFromModel);
                aiEquipmentTypeMatched = true;
                setScannedNote(equiTypeFromModel?.equipment_description || modalsResponse[0]?.equip_type_desc)
                scanAdditionalFields = await setAddFieldsDynamic(equiTypeFromModel?.equipment_code);
              }
            }
            if (canSetManufacturer && modalsResponse[0]?.brand) {
              const manfCodeFromModel = backupManfacturerArr?.find(
                it => it?.manufacturer_code === modalsResponse[0]?.brand
              );
              if (manfCodeFromModel) {
                setManfactureID(manfCodeFromModel);
                aiManufacturerMatched = true;
              }
            }
            // Narrowing the dropdowns to the model only makes sense when the model is filled in.
            if (canSetModel) {
              const newEquipTypeArr = backupEquipTypeArr?.filter(
                item => modalsResponse?.some(it => it?.equip_type?.toLowerCase() === item?.equipment_code?.toLowerCase())
              );
              setEquipTypeArr(newEquipTypeArr);

              const newManfArr = backupManfacturerArr?.filter(
                item => modalsResponse?.some(it => it?.brand?.toLowerCase() === item?.manufacturer_code?.toLowerCase())
              );
              setManfArr(newManfArr);

              !newEquipTypeArr?.length && setEquipTypeArr([]);
              !newManfArr?.length && setManfArr([]);
            }
          } else if (canSetModel) {
            setModelNumber({ model: aiModelNumber, category: 'manual' });
            setScanEquipErrors(prev => ({
              ...prev,
              model: `Model number "${aiModelNumber}" was not found. Please select a valid model number or validate this is correct prior to saving.`,
            }));
          }
        }
      }

      // Not found in dropdown options: keep the scanned value as-is
      setScanEquipErrors(prev => ({
        ...prev,
        ...(aiEquipmentType && !aiEquipmentTypeMatched && {
          equipment_type: aiEquipmentTypeAmbiguous
            ? `${renameText('Equipment Type')} "${aiEquipmentType}" matches multiple options. Please select one.`
            : `${renameText('Equipment Type')} "${aiEquipmentType}" ${renameText('not found in dropdown options. Please select a valid Equipment Type.')}`,
        }),
        ...(aiManufacturer && !aiManufacturerMatched && {
          manufacturer: aiManufacturerAmbiguous
            ? `Manufacturer "${aiManufacturer}" matches multiple options. Please select one.`
            : `Manufacturer "${aiManufacturer}" not found in dropdown options. Please select a valid manufacturer.`,
        }),
      }));
      if (aiEquipmentType && !aiEquipmentTypeMatched) {
        setEquipType({ equipment_code: aiEquipmentType, category: 'manual' });
      }
      if (aiManufacturer && !aiManufacturerMatched) {
        setManfactureID({ manufacturer_code: aiManufacturer, category: 'manual' });
      }

      const filledKeys = [
        ...(canSetSerial && String(serialNumber).trim() ? [equipementUI_keys.Serial_Number] : []),
        ...(canSetModel && aiModelNumber ? [equipementUI_keys.Model_Number] : []),
        ...(aiManufacturer || aiManufacturerMatched ? [equipementUI_keys.Equipment_Manufacturer] : []),
        ...(aiEquipmentType || aiEquipmentTypeMatched
          ? [equipementUI_keys.Equipment_Type, equipementUI_keys.EquipType]
          : []),
        ...(noteFilled ? [equipementUI_keys.Note] : []),
        ...(canSetLocation && String(locationVal).trim() ? [equipementUI_keys.Equipment_Loacation] : []),
        ...(canSetWarrantyDate && aiWarrantyDate ? [equipementUI_keys.Warranty_Date] : []),
      ];
      if (filledKeys.length > 0) {
        setHighlightedFields(prev => prev.filter(it => !filledKeys.includes(it)));
      }

      // Fill Volts / Amps / Capacity into the additional fields (of the scanned
      // equipment type, when one was matched above) whose label names them.
      const isAddMode = params?.type === 'Add' || params?.screen === 'Duplicate_Equipment';
      const canFillAdditional = field =>
        (isAddMode ? field?.create : field?.edit || field?.view) &&
        !handleDisabledAdditionalField(field);
      const { fields: filledAdditionalFields, filledIds } = fillScannedAdditionalFields(
        scanAdditionalFields,
        resultObject,
        canFillAdditional,
      );
      if (filledIds.length > 0) {
        setAdditionalFields(filledAdditionalFields);
        setEmptyRequiredFields(emptyRequiredFields.filter(id => !filledIds.includes(id)));
      }

      await saveOcrAttachment(base64Image, _uri);
    } catch (error) {
      console.error('Error in applyOcrResult:', error);
      eqptScanLoader(false);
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
  navigation.navigate("WoListImageScreen", {
        activeObject: attachment,
        workOrderAttachments: galleryAttachments,
        Index: fullIndex,                       // calculated index
        handleImageIndex: handleImageIndex,
        // HandleAttachmentDeleteModal: HandleAttachmentDeleteModal,
        // AttachmentCloseModal: AttachmentCloseModal,
        // deleteModal: deleteModal,
        // attachmentItem: attachmentItem,
        // deleteAttachment: removeAttachment,
         TotalAttachmentsFilter:{TotalAttachmentsFilter} , 
         screenName: "WorkOrderList",
          specificStepItem:attachmentItem.reference_id
      });

      // setImageModalVisible(true);
      // setImageindex(fullIndex);
      // SetWoImage(attachment);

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
         String(item?.attachment_name ?? item?.file_name ?? item?.filename) === normalizedId
      );
      const isLastAttachment = currentIndex === galleryAttachments.length - 1;
      const nextIndex = isLastAttachment ? 0 : currentIndex;

      if (isLastAttachment) {
        handleImageIndex(nextIndex);
      }
      const attachments = galleryAttachments.filter(
        item =>
          !(
            String(item?.attachment_name ?? item?.file_name ?? item?.filename) === normalizedId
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

  const higlitField = highlightedFields.filter(
    it => it !== equipementUI_keys.Note,
  );

  setHasEdited(true);
  setHighlightedFields(higlitField);
  setEquipNote(formattedText);
};

  const isEditingExistingEquipment = params?.type === 'Edit' && params?.screen !== 'Duplicate_Equipment';

  const isFieldVisible = fieldName => {
    return showHideFields?.some(
      item =>
        item?.master_field === fieldName &&
        (((params?.type === 'Add' || params?.screen === 'Duplicate_Equipment') && item?.create) ||
          (isEditingExistingEquipment && (item?.edit || item?.view) &&
            (fieldViewPermissionsByMasterField[fieldName] ?? true))),
    );
  };

  const handleDisabledField = (fieldName) => {
    const disabledByPreferences = showHideFields?.some(
      item =>
        item?.master_field === fieldName &&
        (isEditingExistingEquipment && (!item?.edit && item?.view)),
    );
    const disabledByRole = isEditingExistingEquipment && !(fieldEditPermissionsByMasterField[fieldName] ?? true);
    return disabledByPreferences || disabledByRole;
  };

  const isFieldRequired = fieldName => {
    return showHideFields?.find(i => i?.master_field === fieldName)?.required;
  };

  const getFieldCharLength = (fieldName, defaultLength) => {
    const field = showHideFields?.find(item => item?.master_field === fieldName);
    return field?.characterlength ? Number(field.characterlength) : defaultLength;
  };

  const formatManufacturer = item =>
    item?.[ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER]
      ? item[ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURDESC]
        ? `${item[ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER]} - ${item[ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURDESC]}`
        : item[ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER]
      : undefined;

  const formatEquipType = item =>
    item?.['equipment_code']
      ? item['equipment_description']
        ? `${item['equipment_code']} - ${item['equipment_description']}`
        : item['equipment_code']
      : undefined;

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
    newEquipTypeArr,
  }) => {
    const equipModelArr = filterBySingleItem(
      modalsResponse,
      manufacturerCode,
      'brand'
    );

    setEquipModels(equipModelArr);

    const equipTypeNotExisted = Object.keys(equipType || {})?.length <= 0;
    if (equipTypeNotExisted) {
      const isSingle = modalsResponse?.length === 1 || newEquipTypeArr?.length === 1;
      setEquipType(isSingle ? (equipmentType ?? {}) : {});
    }

    updateModelNumber(equipModelArr, null);
  };

  const applyEquipTypeFallback = async ({
    modalsResponse,
    equipType,
    manfCode,
    newManfArr,
  }) => {
    const equipModelArr = filterBySingleItem(modalsResponse, equipType, 'equip_type');
    setEquipModels(equipModelArr);

    const manfNotExisted = Object.keys(manufactureID || {})?.length <= 0;
    if (manfNotExisted) {
      const isSingle = modalsResponse?.length === 1 || newManfArr?.length === 1;
      setManfactureID(isSingle ? manfCode : {});
    }
    updateModelNumber(equipModelArr, null);
  };

  const updateModelNumber = (sourceArr, relevantItem) => {
    setModelNumber(prev => {
      // if (prev?.category === 'manual') return prev;
      if (prev?.model) return prev;
      if (sourceArr?.length === 1) return sourceArr[0] ?? {};
      if (relevantItem && prev?.model) return prev;
      return {};
    });
  };

  const updateManufacturerId = (modalsResponse, newManfArr, manfCode) => {
    const manfNotExisted = Object.keys(manufactureID || {})?.length <= 0;
    if (manfNotExisted) {
      const isSingle = modalsResponse?.length === 1 || newManfArr?.length === 1;
      setManfactureID(isSingle ? manfCode : {});
    }
  }
  
  const updateEquipmentType = (modalsResponse, newEquipTypeArr, equipmentType) => {
    const equipTypeNotExisted = Object.keys(equipType || {})?.length <= 0;
    if (equipTypeNotExisted) {
      const isSingle = modalsResponse?.length === 1 || newEquipTypeArr?.length === 1;
      setEquipType(isSingle ? (equipmentType ?? {}) : {});
    }
  }

  const filterBySingleItem = (arr, item, filterByItem) =>
    arr?.filter(it =>
      it?.[filterByItem]?.toLowerCase() === item?.toLowerCase()
    );

  const setAddFieldsDynamic = async (equipType) => {
    const additionalfields = await getEquipmentAddPreferencesBasedOnEquipType(equipType);

    const isBackToOriginalType =
      initialEquipTypeCodeRef.current &&
      equipType?.toLowerCase() === initialEquipTypeCodeRef.current?.toLowerCase();

    const fieldsToShow = isBackToOriginalType
      ? additionalfields.map(field => {
          const originalField = initialAdditionalFieldsRef.current?.find(
            of =>
              (field.master_field && of.master_field === field.master_field) ||
              of.field_id === field.field_id
          );
          return originalField ? { ...field, value: originalField.value } : field;
        })
      : additionalfields;

    setAdditionalFields(fieldsToShow);
    return fieldsToShow;
  }

  const onSelectEquipTypeOrManufacturer = async (item, type) => {
    let dynamicUrl;
    if (type === ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE) {
        dynamicUrl = `${EQUIPMENTMODELS}?` + `equipmentType=${item?.equipment_code}`
        setScanEquipErrors(prev => ({ ...prev, equipment_type: '' }));
    } else {
        dynamicUrl = `${EQUIPMENTMODELS}?` + `mfgcode=${item?.manufacturer_code}`
        setScanEquipErrors(prev => ({ ...prev, manufacturer: '' }));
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

        const modelMismatchOnManf = Boolean(modelNumber?.model) && modelNumber?.brand?.toLowerCase() !== item?.manufacturer_code?.toLowerCase();
        setScanEquipErrors(prev => ({
          ...prev,
          model: modelMismatchOnManf
            ? `Model Number "${modelNumber?.model}" does not match the selected Manufacturer.`
            : '',
          equipment_type: equipType?.equipment_code && !existedEquipType
            ? `${renameText('Equipment Type')} "${equipType?.equipment_code}" does not match the selected Manufacturer.`
            : '',
          manufacturer: equipType?.equipment_code && !existedEquipType
            ? `Manufacturer "${item?.manufacturer_code}" ${renameText('does not match the selected Equipment Type.')}`
            : '',
        }));

        updateEquipmentType(modalsResponse, newEquipTypeArr, equipmentType)

        // if (equipType?.equipment_code && existedEquipType) {
          const equipModelArr = modalsResponse?.filter((it) =>
            it?.brand?.toLowerCase() === item?.manufacturer_code?.toLowerCase()
            // && it?.equip_type.toLowerCase() === equipType?.equipment_code?.toLowerCase()
          )
          updateModelNumber(equipModelArr,equipType?.equipment_code);
          setEquipModels(equipModelArr);
          // setScanEquipErrors(prev => ({ ...prev, equipment_type: '' }));
          // return;
        // }
        // if (equipType?.equipment_code && !existedEquipType) {
          // modalsResponse already holds the full result set for this manufacturer (mfgcode-only query),
          // so a second "mfgcode&equipmentType" call can never return anything existedEquipType didn't
          // already rule out. Removed the redundant combinedUrl/combinedResponse round trip below.
          // const combinedUrl = `${EQUIPMENTMODELS}?` + `mfgcode=${item?.manufacturer_code}&equipmentType=${equipType?.equipment_code}`
          // const combinedResponse = await getEquipmentModelNumers(combinedUrl);
          // if (combinedResponse?.length > 0) {
          //   const newEquipTypeArr = backupEquipTypeArr?.filter(equipType =>
          //     combinedResponse.some(
          //       cr => cr?.equip_type?.toLowerCase() === equipType?.equipment_code?.toLowerCase()
          //     )
          //   );
          //   setEquipTypeArr(newEquipTypeArr);
          //   setEquipModels(combinedResponse);
          //   updateModelNumber(combinedResponse, equipType?.equipment_code);
          //   setScanEquipErrors(prev => ({ ...prev, equipment_type: '' }));
          //   return;
          // } else {
          // setScanEquipErrors(prev => ({
          //   ...prev,
          //   equipment_type: `${renameText('Equipment Type')} "${equipType?.equipment_code}" does not match the selected Manufacturer.`,
          // }));
          // if (modelNumber?.model) {
          //   return;
          // }
          // }
        // }
        // await applyManufacturerFallback({
        //   modalsResponse,
        //   manufacturerCode: item?.manufacturer_code,
        //   equipmentType,
        //   newEquipTypeArr,
        // });

      }
       else {  // when equipment type got selected
        const manfCode = backupManfacturerArr?.find(it => it?.manufacturer_code?.toLowerCase() === modalsResponse[0]?.brand?.toLowerCase());
        const newManfArr = backupManfacturerArr?.filter(
          manufacturer => modalsResponse?.some(model => model?.brand?.toLowerCase() === manufacturer?.manufacturer_code?.toLowerCase())
        )
        const existedManufacturerType = modalsResponse?.some((i) => i?.brand?.toLowerCase() === manufactureID?.manufacturer_code?.toLowerCase())
        setManfArr(newManfArr);
        setEquipNote(item?.equipment_description || modalsResponse[0]?.equip_type_desc || '');
        // additional fields based on equipment type
        await setAddFieldsDynamic(item?.equipment_code);
        const modelMismatchOnEquipType = Boolean(modelNumber?.model) && modelNumber?.equip_type?.toLowerCase() !== item?.equipment_code?.toLowerCase();
        setScanEquipErrors(prev => ({
          ...prev,
          model: modelMismatchOnEquipType
            ? `Model Number "${modelNumber?.model}" ${renameText('does not match the selected Equipment Type.')}`
            : '',
          manufacturer: manufactureID?.manufacturer_code && !existedManufacturerType
            ? `Manufacturer "${manufactureID?.manufacturer_code}" ${renameText('does not match the selected Equipment Type.')}`
            : '',
          equipment_type: manufactureID?.manufacturer_code && !existedManufacturerType
            ? `${renameText('Equipment Type')} "${item?.equipment_code}" does not match the selected Manufacturer.`
            : '',
        }));

        updateManufacturerId(modalsResponse, newManfArr, manfCode)

        // if (manufactureID?.manufacturer_code && existedManufacturerType) {
          const equipModelArr = modalsResponse?.filter((it) =>
            // it?.brand.toLowerCase() === manufactureID?.manufacturer_code?.toLowerCase() && 
            it?.equip_type?.toLowerCase() === item?.equipment_code?.toLowerCase()
          )
          updateModelNumber(equipModelArr,manufactureID?.manufacturer_code);
          setEquipModels(equipModelArr);
          // setScanEquipErrors(prev => ({ ...prev, manufacturer: '' }));
        //   return;
        // }

        // if (manufactureID?.manufacturer_code && !existedManufacturerType) {
          // modalsResponse already holds the full result set for this equipment type (equipmentType-only
          // query), so a second "mfgcode&equipmentType" call can never return anything
          // existedManufacturerType didn't already rule out. Removed the redundant combinedUrl round trip.
          // const combinedUrl = `${EQUIPMENTMODELS}?` + `mfgcode=${manufactureID?.manufacturer_code}&equipmentType=${item?.equipment_code}`
          // const combinedResponse = await getEquipmentModelNumers(combinedUrl);
          // if (combinedResponse?.length > 0) {
          //   const newManfArr = backupManfacturerArr?.filter(
          //     item => combinedResponse?.some(it => it?.brand?.toLowerCase() === item?.manufacturer_code?.toLowerCase())
          //   )
          //   setManfArr(newManfArr);
          //   setEquipModels(combinedResponse);
          //   updateModelNumber(combinedResponse, manufactureID?.manufacturer_code);
          //   setScanEquipErrors(prev => ({ ...prev, manufacturer: '' }));
          // } else {
          // setScanEquipErrors(prev => ({
          //   ...prev,
          //   manufacturer: `Manufacturer "${manufactureID?.manufacturer_code}" ${renameText('does not match the selected Equipment Type.')}`,
          // }));
          // if (modelNumber?.model) {
          //   return;
          // }
          // }
        // }
        // await applyEquipTypeFallback({
        //   modalsResponse,
        //   equipType: item?.equipment_code,
        //   manfCode,
        //   newManfArr,
        // })
      }
    }else{
      if (type !== ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE) {
        setEquipType(equipType || {});
        setEquipTypeArr([]);
        setEquipModels([]);
        updateModelNumber([],null);

        IsConnected && setScanEquipErrors(prev => ({
          ...prev,
          model: modelNumber?.model
            ? `Model Number "${modelNumber?.model}" does not match the selected Manufacturer.`
            : '',
          equipment_type: equipType?.equipment_code
            ? `${renameText('Equipment Type')} "${equipType?.equipment_code}" does not match the selected Manufacturer.`
            : '',
          manufacturer: equipType?.equipment_code
            ? `Manufacturer "${item?.manufacturer_code}" ${renameText('does not match the selected Equipment Type.')}`
            : '',
        }));
      } else {
        setManfactureID(manufactureID || {});
        setManfArr([]);
        // additional fields based on equipment type
        setEquipNote(item?.equipment_description || '');
        await setAddFieldsDynamic(item?.equipment_code);

        IsConnected && setScanEquipErrors(prev => ({
          ...prev,
          model: modelNumber?.model
            ? `Model Number "${modelNumber?.model}" ${renameText('does not match the selected Equipment Type.')}`
            : '',
          manufacturer: manufactureID?.manufacturer_code
            ? `Manufacturer "${manufactureID?.manufacturer_code}" ${renameText('does not match the selected Equipment Type.')}`
            : '',
          equipment_type: manufactureID?.manufacturer_code
            ? `${renameText('Equipment Type')} "${item?.equipment_code}" does not match the selected Manufacturer.`
            : '',
        }));
      }
    }
  };

  const PaginationHanlder = async () => {
    if(isPageApiCalling) return;
    setIsPageApiCalling(true);
    const pageNum = pageNo + 1;
    let dynamicUrl;
    if(modelNumber?.model){
      dynamicUrl = `${EQUIPMENTMODELS}?model=${modelNumber?.model}&pageNo=${pageNum}`
    }else{
      dynamicUrl = `${EQUIPMENTMODELS}?pageNo=${pageNum}`
    }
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
    if (text?.trim()?.length <= 0) {
      setEquipModels([]);
      setScanEquipErrors(prev => ({
        ...prev,
        model: ''
      }));
      return;
    }
    const dynamicUrl = `${EQUIPMENTMODELS}?model=${encodeURIComponent(text)}`
    const modalsResponse = await getEquipmentModelNumers(dynamicUrl, { reportError: true });
    if (modalsResponse === null) {
      setEquipModels([]);
      setScanEquipErrors(prev => ({
        ...prev,
        model: `Could not verify model "${text}". Check connection.`,
      }));
    } else if (modalsResponse?.length > 0) {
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
      setScanEquipErrors(prev => ({
        ...prev,
        model: ''
      }));
    }else{
      setEquipModels([]);
      setScanEquipErrors(prev => ({
        ...prev,
        model: `Model number "${text}" was not found. Please select a valid model number or validate this is correct prior to saving.`,
      }));
    }
  };

  const OnModelItemSelect = async (item) => {
    setHasEdited(true);
    const dynamicUrl = `${EQUIPMENTMODELS}` + `?model=${encodeURIComponent(item?.model)}`
    const modalsResponse = await getEquipmentModelNumers(dynamicUrl);

    setModelNumber(item);
    const eqipTypeNotExisted = Object.keys(equipType || {})?.length <= 0
    // additional fields based on equipment type
    if(eqipTypeNotExisted){
      await setAddFieldsDynamic(item?.equip_type);
    }
    if (modalsResponse?.length > 0) {
      const equipmentType = backupEquipTypeArr?.find(it => it?.equipment_code?.toLowerCase() === modalsResponse[0]?.equip_type?.toLowerCase())
      const newEquipTypeArr = backupEquipTypeArr?.filter(
        item => modalsResponse?.some(it => it?.equip_type?.toLowerCase() === item?.equipment_code?.toLowerCase())
      )
      if (eqipTypeNotExisted) {
        setEquipType(
          (modalsResponse?.length === 1 || newEquipTypeArr?.length === 1) ? equipmentType : {}
        );
        setEquipNote(
          (modalsResponse?.length == 1 && newEquipTypeArr?.length > 0)
            ? item?.equip_type_desc
            : ''
        );
      }
      setEquipTypeArr(newEquipTypeArr);

      const manfNotExisted = Object.keys(manufactureID || {})?.length <= 0
      const manfCode = backupManfacturerArr?.find(it => it?.manufacturer_code?.toLowerCase() === modalsResponse[0]?.brand?.toLowerCase());
      const newManfArr = backupManfacturerArr?.filter(
        item => modalsResponse?.some(it => it?.brand?.toLowerCase() === item?.manufacturer_code?.toLowerCase())
      )
      if (manfNotExisted) {
        setManfactureID((modalsResponse?.length == 1 || newManfArr?.length === 1) ? manfCode : {});
      }
      setManfArr(newManfArr);

      const higlitField = highlightedFields?.filter(value => {
        if (value === equipementUI_keys.Model_Number) return false;
        if (value === equipementUI_keys.Equipment_Manufacturer && modalsResponse?.length === 1 && manfCode) return false;
        if (value === equipementUI_keys.Equipment_Type && modalsResponse?.length === 1 && equipmentType) return false;

        return true;
      });
      setHighlightedFields(higlitField);

      !newEquipTypeArr?.length && setEquipTypeArr([]);
      !newManfArr?.length && setManfArr([]);

      const eqipTypeMismatch = !eqipTypeNotExisted && !newEquipTypeArr?.some(
        it => it?.equipment_code?.toLowerCase() === equipType?.equipment_code?.toLowerCase()
      );
      const manfMismatch = !manfNotExisted && !newManfArr?.some(
        it => it?.manufacturer_code?.toLowerCase() === manufactureID?.manufacturer_code?.toLowerCase()
      );
      setScanEquipErrors(prev => ({
        ...prev,
        equipment_type: eqipTypeMismatch
          ? `${renameText('Equipment Type')} "${equipType?.equipment_code}" does not match the selected Model Number.`
          : '',
        manufacturer: manfMismatch
          ? `Manufacturer "${manufactureID?.manufacturer_code}" does not match the selected Model Number.`
          : '',
        model: (manfMismatch || eqipTypeMismatch)
          ? `Model Number "${item?.model}" does not match the selected ${[manfMismatch && 'Manufacturer', eqipTypeMismatch && renameText('Equipment Type')].filter(Boolean).join(' and ')}.`
          : '',
      }));
    } else {
      setEquipTypeArr([]);
      setManfArr([]);

      const eqipTypeMismatch = !eqipTypeNotExisted && item?.equip_type
        && item.equip_type.toLowerCase() !== equipType?.equipment_code?.toLowerCase();
      const manfMismatch = Object.keys(manufactureID || {})?.length > 0 && item?.brand
        && item.brand.toLowerCase() !== manufactureID?.manufacturer_code?.toLowerCase();

      IsConnected && setScanEquipErrors(prev => ({
        ...prev,
        equipment_type: eqipTypeMismatch
          ? `${renameText('Equipment Type')} "${equipType?.equipment_code}" does not match the selected Model Number.`
          : '',
        manufacturer: manfMismatch
          ? `Manufacturer "${manufactureID?.manufacturer_code}" does not match the selected Model Number.`
          : '',
        model: (manfMismatch || eqipTypeMismatch)
          ? `Model Number "${item?.model}" does not match the selected ${[manfMismatch && 'Manufacturer', eqipTypeMismatch && renameText('Equipment Type')].filter(Boolean).join(' and ')}.`
          : '',
      }));
    }
  }

  const getAllListInsideDropdown = (labelName, keepValue = false) => {
    if (labelName === 'equipment_code') {
      setEquipTypeArr(backupEquipTypeArr);
      !keepValue && setEquipType({});
    } else {
      setManfArr(backupManfacturerArr);
      !keepValue && setManfactureID({});
    }
  }

  const dateIcon = () => {
    return (
      <CalendarIcon
        width={theme.iconSize.sm}
        height={theme.iconSize.sm}
      />
    )
  }
  return (
    <KeyboardAwareScrollView
      keyboardShouldPersistTaps={'handled'}
      enableOnAndroid={true}
      extraHeight={150}
      scrollEnabled={!dropdownScrollDisable}
      nestedScrollEnabled={!dropdownScrollDisable}
      ref={scrollRef}
      onScroll={e => {
        scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
      }}
    >
      <TouchableWithoutFeedback
      onPress={Keyboard.dismiss}
      accessible={false}
    >
      <View style={styles.afterKeybordAvaidView}>
          <View style={styles.marginView} pointerEvents={eqptScanLoading ? 'none' : 'auto'}>
            <Pressable
              ref={infoTourRef}
              testID={equipment_test_ids.equipment_info_section_toggle}
              accessible={true}
              accessibilityLabel={equipment_test_ids.equipment_info_section_toggle}
              onPress={() => funExpand('INFOVIEW')}
              disabled={Boolean(activeDropdownId)}>
              <View style={styles.addViewStyle}>
                <ListIcon width={iconSizeValue} height={iconSizeValue} />
                <Text style={styles.addTextStyles(fontSize)}>Info</Text>
              </View>
            </Pressable>
            {InfoViewExpanded && (
              <View
                style={[
                  Platform.OS === 'ios' && { zIndex: dropdownZIndex ? 0 : 999},
                ]}>

                            {/* EQUIPMENT TYPE DROPDOWN */}
              <CustomSearchDropdown
                isLabelRequired={true}
                ref={dropdownRefs.equipmentType}
                data={equipTypeArr}
                getAllListInsideDropdown={getAllListInsideDropdown}
                totalList={backupEquipTypeArr}
                isTotalListFilter={true}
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
                value={formatEquipType(equipType)}
                getDisplayValue={formatEquipType}
                placeholder={rt('Search for equipment types to display')}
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
                  onSelectEquipTypeOrManufacturer(item, ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE);
                }}
                pointerEvents={Boolean(activeDropdownId)}
                dropdownMargin={4}
                isDisabled={handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE)}
                preferancesVisibilty={isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE)}
                fieldError={scanEquipErrors?.equipment_type}
                maxLength={getFieldCharLength(ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE, 100)}
                
              />

              {/*............. MODEL NUMBER.......... */}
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
                placeholder={'Search for model numbers to display'}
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
                preferancesVisibilty={isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQPTMODAL)}
                fieldError={scanEquipErrors?.model}
                  maxLength={getFieldCharLength(ORIGINALEQPTMASTERFIELDS.EQPTMODAL, 100)}
              />

              {/* ....................serial.................. */}
              <CustomTextInputField
                onLayout={event => {
                  fieldRefs.current[
                    getFieldName(
                      ORIGINALEQPTMASTERFIELDS.EQPTSERIAL,
                      equipementUI_keys.Serial_Number,
                    )
                  ] = event.nativeEvent.layout;
                }}
                testID={equipment_test_ids.equipment_serial}
                accessible={true}
                accessibilityLabel={equipment_test_ids.equipment_serial}
                placeholder={equipementUI_keys.SerialNumber_Placeholder}
                value={serial || (equipSeqNo ? String(equipSeqNo) : '')}
                editable={!Boolean(activeDropdownId)}
                maxLength={getFieldCharLength(ORIGINALEQPTMASTERFIELDS.EQPTSERIAL, 50)}
                label={
                  getFieldName(
                    ORIGINALEQPTMASTERFIELDS.EQPTSERIAL,
                    equipementUI_keys.Serial_Number,
                  )
                }
                required={isFieldRequired(
                  ORIGINALEQPTMASTERFIELDS.EQPTSERIAL,
                )}
                errorBorder={highlightedFields?.includes(equipementUI_keys.Serial_Number)}
                onChangeText={handleSerialNumberChange}
                preferancesVisibilty={isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQPTSERIAL)}
                isDisabled={handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTSERIAL)}
              />

              {/*............. MANUFACTURER.......... */}
              <CustomSearchDropdown
                isLabelRequired={true}
                ref={dropdownRefs.manufacturer}
                data={manfArr}
                getAllListInsideDropdown={getAllListInsideDropdown}
                totalList={backupManfacturerArr}
                isTotalListFilter={true}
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
                value={formatManufacturer(manufactureID)}
                getDisplayValue={formatManufacturer}
                placeholder={'Search for manufacturers to display'}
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
                  onSelectEquipTypeOrManufacturer(item, ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER);
                }}
                isDisabled={handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER)}
                preferancesVisibilty={isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER)}
                fieldError={scanEquipErrors?.manufacturer}
                maxLength={getFieldCharLength(ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER, 100)}
              />

    
              {/* .............Location............ */}
              <CustomTextInputField
                onLayout={event => {
                  fieldRefs.current[
                    getFieldName(
                      ORIGINALEQPTMASTERFIELDS.EQPTLOCATION,
                      equipementUI_keys.Equipment_Loacation,
                    )
                  ] = event.nativeEvent.layout;
                }}
                testID={equipment_test_ids.equipment_location}
                accessible={true}
                accessibilityLabel={equipment_test_ids.equipment_location}
                placeholder={
                  equipementUI_keys.EquipLocation_Placeholder
                }
                value={equipLoc}
                editable={!Boolean(activeDropdownId)}
                label={
                  getFieldName(
                    ORIGINALEQPTMASTERFIELDS.EQPTLOCATION,
                    equipementUI_keys.Equipment_Loacation,
                  )
                }
                required={isFieldRequired(
                  ORIGINALEQPTMASTERFIELDS.EQPTNOTE,
                )}
                errorBorder={highlightedFields?.includes(equipementUI_keys.Equipment_Loacation)}
                onChangeText={handleEquipmentLocationChange}
                preferancesVisibilty={isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQPTLOCATION)}
                isDisabled={handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTLOCATION)}
                maxLength={getFieldCharLength(ORIGINALEQPTMASTERFIELDS.EQPTLOCATION, 100)}
              />  

              {/* ........................warrentydate........... */}
              <Pressable
                testID={equipment_test_ids.equipment_warranty_date_field}
                accessible={true}
                accessibilityLabel={equipment_test_ids.equipment_warranty_date_field}
                onPress={() => {
                  handleDatePickerModalWarranty();
                  Keyboard.dismiss();
                }}
              >
                <CustomTextInputField
                  onLayout={event => {
                    fieldRefs.current[
                      getFieldName(
                        ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE,
                        equipementUI_keys.Warranty_Date,
                      )
                    ] = event.nativeEvent.layout;
                  }}
                  testID={equipment_test_ids.equipment_warranty_date}
                  accessible={true}
                  accessibilityLabel={equipment_test_ids.equipment_warranty_date}
                  placeholder={'Select Warranty Date'}
                  value={convertToDateFormat(String(warrantyDate))}
                  editable={false}
                  label={
                    getFieldName(
                      ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE,
                      equipementUI_keys.Warranty_Date,
                    )
                  }
                  required={isFieldRequired(
                    ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE,
                  )}
                  errorBorder={highlightedFields?.includes(equipementUI_keys.Warranty_Date)}
                  rightIconRequire={true}
                  LogoComponent={dateIcon}
                  preferancesVisibilty={isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE)}
                  isDisabled={handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE)}
                />
              </Pressable>

              {/* ......................installdate............. */}
              <Pressable
                testID={equipment_test_ids.equipment_install_date_field}
                accessible={true}
                accessibilityLabel={equipment_test_ids.equipment_install_date_field}
                onPress={() => {
                  handleDatePickerModal();
                  Keyboard.dismiss();
                }}
              >
                <CustomTextInputField
                  onLayout={event => {
                    fieldRefs.current[
                      getFieldName(
                        ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE,
                        equipementUI_keys.Install_Date,
                      )
                    ] = event.nativeEvent.layout;
                  }}
                  testID={equipment_test_ids.equipment_install_date}
                  accessible={true}
                  accessibilityLabel={equipment_test_ids.equipment_install_date}
                  placeholder={'Select Install Date'}
                  value={convertToDateFormat(String(installDate))}
                  editable={false}
                  label={
                    getFieldName(
                      ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE,
                      equipementUI_keys.Install_Date,
                    )
                  }
                  required={isFieldRequired(
                    ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE,
                  )}
                  errorBorder={highlightedFields?.includes(equipementUI_keys.Install_Date)}
                  rightIconRequire={true}
                  LogoComponent={dateIcon}
                  preferancesVisibilty={isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE)}
                  isDisabled={handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE)}
                />
              </Pressable>

              {/* ....................note................... */}
              <CustomTextInputField
                onLayout={event => {
                  fieldRefs.current[
                    getFieldName(
                      ORIGINALEQPTMASTERFIELDS.EQPTNOTE,
                      equipementUI_keys.Note,
                    )
                  ] = event.nativeEvent.layout;
                }}
                testID={equipment_test_ids.equipment_notes}
                accessible={true}
                accessibilityLabel={equipment_test_ids.equipment_notes}
                placeholder={equipementUI_keys.Note_Placeholder}
                value={equipNote}
                editable={!Boolean(activeDropdownId)}
                maxLength={getFieldCharLength(ORIGINALEQPTMASTERFIELDS.EQPTNOTE, 500)}
                showCounter={true}
                label={
                  getFieldName(
                    ORIGINALEQPTMASTERFIELDS.EQPTNOTE,
                    equipementUI_keys.Note,
                  )
                }
                required={isFieldRequired(
                  ORIGINALEQPTMASTERFIELDS.EQPTNOTE,
                )}
                errorBorder={highlightedFields?.includes(equipementUI_keys.Note)}
                onChangeText={handleNoteChange}
                preferancesVisibilty={isFieldVisible(ORIGINALEQPTMASTERFIELDS.EQPTNOTE)}
                isDisabled={handleDisabledField(ORIGINALEQPTMASTERFIELDS.EQPTNOTE)}
              />
              </View>
            )}

            {filteredAdditionalFields?.length > 0 && (<Pressable
              ref={additionalTourRef}
              testID={equipment_test_ids.equipment_additional_fields_toggle}
              accessible={true}
              accessibilityLabel={equipment_test_ids.equipment_additional_fields_toggle}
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

            
            {AddfieldsExpanded === true &&
              filteredAdditionalFields
                ?.sort((a, b) => a.field_id - b.field_id)
                .map((item, idx) => renderItemFun(item, idx))}

            {galleryAttachments?.length > 0 && (<Pressable
              ref={galleryTourRef}
              testID={equipment_test_ids.equipment_gallery_toggle}
              accessible={true}
              accessibilityLabel={equipment_test_ids.equipment_gallery_toggle}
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
                        testID={equipment_test_ids.equipment_gallery_image(data?.attachment_id ?? data?.ID ?? index)}
                        accessible={true}
                        accessibilityLabel={equipment_test_ids.equipment_gallery_image(data?.attachment_id ?? data?.ID ?? index)}
                        onPress={() => NavigateToImage(data, index)}
                      // onLongPress={() => HandleAttachmentDeleteModal(data)}
                      >

                        <AttachmentThumbnail
                          item={data}
                          fileType={getFileCategory(data?.file_type)}
                          style={styles.excelandText(iconSize)}
                          resizeMode="cover"
                          shadowStyle={styles.imageShadow}
                        />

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
                                testID={equipment_test_ids.equipment_gallery_image(it?.ID ?? (startIndex + index))}
                                accessible={true}
                                accessibilityLabel={equipment_test_ids.equipment_gallery_image(it?.ID ?? (startIndex + index))}
                                onPress={() =>
                                  NavigateToImage(it, startIndex + index)
                                }
                                onLongPress={() =>
                                  HandleAttachmentDeleteModal(it)
                                }>
                                <AttachmentThumbnail
                                  item={it}
                                  fileType={getFileCategory(it?.file_type)}
                                  style={styles.excelandText(iconSize)}
                                  resizeMode="cover"
                                  shadowStyle={styles.imageShadow}
                                />

                              </Pressable>
                            </View>
                          ))}
                        </View>
                      );
                    },
                  )}

                  {imageViewExpanded === true && (
                    <Pressable
                      testID={equipment_test_ids.equipment_gallery_collapse}
                      accessible={true}
                      accessibilityLabel={equipment_test_ids.equipment_gallery_collapse}
                      onPress={() => setimageViewExpanded(false)}
                      style={Workorderstyles.newView}
                      hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                      <Icon
                        name={IconNames.CHEVRONUPOUTLINE}
                        size={theme.iconSize.px22}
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
          {datePickerModalVisible && (<DateTimePickerModal
            isVisible={datePickerModalVisible}
            modalPropsIOS={styles.modalPropsIOS}
             backdropStyleIOS={styles.backdropStyleIOS}
            pickerStyleIOS={styles.pickerStyleIOS}
            pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
            pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
            mode={Strings.DATEE}
            // minimumDate={new Date()}
            onConfirm={handleDateConfirm}
            date={parseEquipDate(installDate)?.toDate() ?? new Date(previousDate)}
            onCancel={() => handleDatePickerModal()}
            // onReset={() => {
            //   setInstallDate('');
            //   setPreviousDate(new Date());
            //   handleDatePickerModal();
            // }} // Your reset function
            clearTextIOS="Reset" // Optionally customize the button text
          />)}
          {warrantyDatePickerModalVisible && (<DateTimePickerModal
            isVisible={warrantyDatePickerModalVisible}
            modalPropsIOS={styles.modalPropsIOS}
             backdropStyleIOS={styles.backdropStyleIOS}
            pickerStyleIOS={styles.pickerStyleIOS}
            pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
            pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
            mode={Strings.DATEE}
            onConfirm={handleDateConfirmWarranty}
            date={parseEquipDate(warrantyDate)?.toDate() ?? new Date(previousWarrentyDate)}
            // minimumDate={new Date()}
            onCancel={() => handleDatePickerModalWarranty()}
            // onReset={() => {
            //   setWarrantyDate('');
            //   setPreviousWarrentyDate(new Date());
            //   handleDatePickerModalWarranty();
            // }} // Your reset function
            clearTextIOS="Reset" // Optionally customize the button text
          />)}
          {addfieldsDatePickerStatus && (<DateTimePickerModal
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
          />)}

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
          {errorModal && (<WorkOrderErrorModal
            errorModal={errorModal}
            HandleCloseErrorModal={HandleCloseErrorModal}
            // dynamicFieldErrors={dynamicFieldErrors}
            modalErrors={modalErrors}
            onErrorPress={handleErrorPress}
          />)}
          {equiScanModal && (<EquipScanErrorModal 
            visible={equiScanModal} 
            closeModal={() => setEquiScanModal(false)} 
          />)}
          {dataplateCameraVisible && (
            <CameraModal
              handleCameraModal={handleDataplateCameraClose}
              handleCameraCloseModal={dataplateCameraVisible}
              takePicture={handleDataplateCapture}
              switchCameraFun={() => setDataplateCameraFlip(prev => !prev)}
              cameraFlip={dataplateCameraFlip}
              setcameraSwitch={setDataplateCameraFlip}
              loading={false}
              setloading={() => {}}
              singleCapture={true}
              fullResolution={true}
              showZoomPresets={true}
              autoCapture={true}
            />
          )}
          {equipAttachModal && (<EquipAttachmentModal
            visible={equipAttachModal}
            onClose={closeEqAttachModal}
            onCameraPress={() => {
              setCameraVisible(!openCamera);
            }}
            onGalleryPress={() => {
              closeEqAttachModal();
              setShowGalleryModal(true);
            }}
          />)}
      </View>
      </TouchableWithoutFeedback>
    </KeyboardAwareScrollView>
  );
};

export default EquipementUI;

const styles = StyleSheet.create({
  marginView: {marginHorizontal: 8,  },
  afterKeybordAvaidView: {flex: 1,  },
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
    // paddingHorizontal: 5,
  },
  addTextStyles: fontSize => ({
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.lg,
    letterSpacing: 0.18,
    color: Colors.black,
    marginLeft: 4,
    flexShrink: 1,
  }),
  addImageStyle: iconSize => ({
    width: scaleIconBox(theme.iconSize.px22),
    height: scaleIconBox(theme.iconSize.px22),
    resizeMode: 'contain',
  }),
  addGalleryStyle: iconSize => ({
    width: scaleIconBox(theme.iconSize.px18),
    height: scaleIconBox(theme.iconSize.px18),
    resizeMode: 'contain',
    marginLeft: 2,
  }),
  MarginProp: {
    marginRight: 5,
  },
  StarMandate: {
    color: 'red',
    marginTop: 3,
  },
      // A thumbnail, not an icon: it keeps its size (as in EquipmentCard).
      excelandText: iconSize => ({
    height: theme.iconSize.px44,
    width: theme.iconSize.px44,
    borderRadius: 2,
  }),
  // White/near-white images are invisible against the white background
  // without a shadow.
  imageShadow: {
    backgroundColor: '#fff',
    borderRadius: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 2,
    elevation: 4,
  },
});

