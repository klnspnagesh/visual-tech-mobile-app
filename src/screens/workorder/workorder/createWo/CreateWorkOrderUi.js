import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  Alert,
  InteractionManager,
  useWindowDimensions,
  Platform,
  Keyboard,
  StyleSheet,
  Linking,
  Pressable,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import CreateWoUiStyles from '../createWo/CreateWoUiStyles';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import {
  NOTE_DUPLICATE_ID_WARNING,
  NOTE_EMPTY_CONTENT_WARNING,
  NOTE_STRUCTURE_WARNING,
  ORIGINALWOMASTERFIELDS,
  PREFERENCES,
  TOP_TABS_NAVIGATION,
  Varaitions,
  WINDOWHEIGHT,
  WORK_ORDER_DETAILS,
  action,
  createworkorderUI_keys,
  getCountryCodeFromName,
  notesTagsTypes,
  transactionType,
  workorderErrorModal,
} from '../../../../utils/constants';
import CreateWoSaveDiscardModal from '../modals/CreateWoSaveDiscardModal';
import {
  createWorkOrderasync,
  getDbContactdata,
  getContactList,
  getWorkOrderContacts,
  isWorkOrderContact,
  toContactIds,
} from '../../../../services/CreateWoService';
import { getSponsorCountry, getUserFromStorageAsync } from '../../../../services/LocalStorage';
import Strings from '../../../../utils/Strings';
import EmptyListView from '../../../../components/molecules/EmptyListView';
import { useRolePermissionsReady } from '../../../../utils/rolePermissions';
import {
  getFieldViewPermissionsByMasterField,
  getFieldEditPermissionsByMasterField,
  getWoAddressFieldViewPermission,
  getWoAddressFieldEditPermission,
  getCommentFieldsConfig,
  getDropdownFieldsConfig,
  formatWoType,
  formatCallType,
  convertToDateFormat,
  convertTo12HourFormat,
  roundUpToNextHalfHour,
  resolveScheduledDate,
  resolveScheduledTime,
  formatViewDate,
  resolveSelectedFieldDate,
  getAdditionalFieldDisplayConfig,
  findWorkOrderTypeObj,
  findStatusTypeObj,
  findCallTypeObj,
  findCountryObj,
  findStateObj,
  findCityObj,
  findReasonTypeObjs,
  getFieldCharLength as getFieldCharLengthUtil,
  getFieldLabel as getFieldLabelUtil,
  isFieldRequired as isFieldRequiredUtil,
  isFieldVisible as isFieldVisibleUtil,
  handleDisabledField as handleDisabledFieldUtil,
  woShowHideValidation as woShowHideValidationUtil,
  isAdditionalFieldDisabled as isAdditionalFieldDisabledUtil,
  getFilteredAdditionalFields as getFilteredAdditionalFieldsUtil,
  FIELD_TYPE_CONFIG,
} from './WorkOrderFields';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { CommonActions } from '@react-navigation/native';
import db from '../../../../sqlDatabase/SqliteMainDb';
import moment from 'moment';
import InternetConnectionCheck from '../../../../components/molecules/InternetConnectionCheck';
import { getTechnicianAync } from '../../../../services/TechnicianService';
import { useFontSize } from '../../../../components/FontSizeContext';

import { EventRegister } from 'react-native-event-listeners';
import CreateContactModal from './CreateContactModal';
import { WorkOrderUseContext } from './CreateWorkOrderContext/WorkOrderContext';

import WorkflowSaveLoader from '../../../workflow/WorkFlowModals/WorkflowSaveLoader';

import {theme} from '../../../../theme';
import {
  creationTypes,
} from '../../../../utils/Values';
import { generateUuidGlobal, generateUuiduuidv4, generateUuidV32 } from '../../../../services/Uuid';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import {
  loadAllDropdownData,
} from '../../../equipment/components/EquipDropDownAPI';
import {
  STATUS_REFERENCE_TYPES,
  filterStatusesByReferenceType,
} from '../../../../utils/statusReferenceTypes';
import AIModal from '../../../../components/AIModal/AIModal';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import Colors from '../../../../utils/Colors';
import BrowseDropdownTemp from '../../../../utils/BrowseDropdownTemp';
import WorkOrderErrorModal from '../modals/WorkOrderErrorModal';
import { getImageUri, getReadOnlyParams, isAtleastOneRequiredAdditionalField } from '../workOrderUtils/WorkOrderUtils';
import { insertWorkflowData } from '../../../../services/WorkFlowService';
import CustomSearchDropdown from '../../../../components/CustomSearchDropdown';

import SaveIcon from '../../../../assets/Images/save.svg';
import ListIcon from '../../../../assets/Images/list.svg';
import CalendarIcon from '../../../../assets/Images/calendarFilled.svg';
import LocationIcon from '../../../../assets/Images/location.svg';
import PersonsIcon from '../../../../assets/Images/Persons.svg';
import AddFieldsIcon from '../../../../assets/Images/addFields.svg';
import AddIcon from '../../../../assets/Images/plus.svg';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import CheckRing from '../../../../assets/Images/CheckRing.svg';
import { MathTruncHandler, MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import { disableBackButton, enableBackButton } from '../../../../utils/BackButtonHandler';
import { CreateWoDuplicate, equipmentDuplicateDetails } from '../../../../services/CustomerService';
import { handleBulkEquipmentSaveDeleteOfline } from '../../../../services/EquipmentServices';
import { getTagsByReferenceId, insertWorkorderEquipment } from '../../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import { getTransactionIdFun } from '../../../../sqlDatabase/LocalDbComponents/CommonTransaction';
import { postTagsAsync } from '../../../../services/TagService';
import MultiSelectDropDown from '../../../../components/MultiSelectDropDown';
import parsePhoneNumberFromString from 'libphonenumber-js';
import { toNationalDisplay } from '../../../../utils/phoneFormat';
import { getAiNotesApiHandler } from '../../../../services/AuthService';
import { downloadWorkOrderWorkflows } from '../../../../services/WorkOrderService';
import { syncNotesFromWoColumnsEdit, hasInvalidWoColumnNoteFormatChange, hasDuplicateNoteSubReferenceIds, hasEmptyNoteContent } from '../../../../services/NotesService';
import ShowMessageModal from '../../../workflow/WorkFlowModals/ShowMessageModal';
import insertOrReplaceBulkObjects from '../../../../sqlDatabase/DownloadWoData';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import AiEnableDisableHandler from '../../../../components/AIModal/AiEnadleDisableHandler';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import { useRenamedText } from '../../../../Hooks/usePageNames';
import ContactDeleteModal from '../../../workorderdetails/modals/ContactDeleteModal';
import ContactCard from './CustomCreateUIComponents/ContactCard';
import CommonSyncIcon from './CommonSyncIcon';
import DataSyncModal from '../../../../components/organisms/DataSyncModal';
import { getStateByIdSearchAync, getStatesAync, searchLocationAsync } from '../../../../services/CountriesStatesCitiesService';
import CustomTextInputField from '../../../../components/CustomTextInputField';
import { getUUidBasedOnId, getWorkOrderColumnValues, insertSingleAssignmentWithDetails } from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { useAuthStore, useLoginDetailsStore, useSubscribedPackagesStore } from '../../../../store/globalStore';
import { useWorkOrderListStore } from '../../Store/WorkOrderListStore';
import { openMapsWithPriority } from '../../../../components/molecules/MapUtil';
import MapModal from '../../../../components/molecules/MapModal';
import { WORK_ORDER_PARENT } from '../../../workflow/WorkflowParent';
import Walkthrough from '../../../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughScroller, useWalkthroughTarget } from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import { CREATE_WORK_ORDER_FORM_TOUR_ID, CREATE_WORK_ORDER_FORM_WALKTHROUGH_STEPS } from './CreateWorkOrderFormWalkthrough';

let previousDate = new Date();

// Comment columns whose note entries carry the protected "[id 'text' | ... ]" format.
const NOTE_COMMENT_FIELDS = ['description', 'work_comment', 'bill_comment'];

const CreateWorkOrderUi = ({ route, navigation }) => {
  const { fontSize, iconSize } = useFontSize();

  const rt = useRenamedText();
  const [InfoViewExpanded, setInfoViewExpanded] = useState(true);
  const [ContactsViewExpanded, setContactsViewExpanded] = useState(true);
  const [AddFieldsExpanded, setAddFieldsExpanded] = useState(true);
  const [isVisible, setVisible] = useState(false);
  const [dataChanged, setdataChanged] = useState(false);
  const [getAddFields, setgetAddFields] = useState([]);
  const [getWoType, setgetWoType] = useState([]);
  const [statusType, setstatusType] = useState([]);
  const [woCallType, setwoCallType] = useState([]);
  const [woReasonType, setwoReasonType] = useState([]);
  const [customername, setcustomerName] = useState('');
  const [Technicianname, setTechnicianName] = useState('');
  const [customerContact, setcustomerContact] = useState('');
  const [woContacts, setWoContacts] = useState([]);
  const [woContactIds, setWoContactIds] = useState(null);
  const storeContactsById = useWorkOrderListStore(state => state.contactsById);
  const [spinnerSave, setSpinnerSave] = useState(false);
  const [errorModal, setErrorModal] = useState(false);
  const [noteFormatWarning, setNoteFormatWarning] = useState(false);
  const [noteWarningMessage, setNoteWarningMessage] = useState('');
  const [createContactModal, setCreateContactModal] = useState(false);
  const [WorkOrderTypeObj, setWorkOrderTypeObj] = useState({});
  const [StatusTypeObj, setStatusTypeObj] = useState({});
  const [CallTypeObj, setCallTypeObj] = useState({});
  const [ReasonTypeObj, setReasonTypeObj] = useState([]);
  const [CustomerId, setCustomerId] = useState(0);
  const [cidNo, setCIdNo] = useState(null);
  const [dynamicFieldErrors, setDynamicFieldErrors] = useState({});
  const [iscontactEmpty, setiscontactEmpty] = useState(false);
  const [contData, setContData] = useState([]);
  const [customerAllContactsList, setcustomerAllContactsList] = useState('');
  const [assignmentsarary, setassignmentsarary] = useState([]);
  const [defaultDropDownValues, setdefaultDropDownValues] = useState({});
  const [editContactModal, setEditContactModal] = useState(false);
  const [contactObj, setContactObj] = useState({});
  const [selectedAddFieldDate, setSelectedAddFieldDate] = useState({});
  const [browseData, setbrowseData] = useState([]);
  const [createCnctenable, setCreateCnctenable] = useState(false);
  const [showHideWoFields, setShowHideWoFields] = useState([]);
  const [contactDeleteModal, setContactDeleteModal] = useState(false);
  const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const [countryArry, setCountryArry] = useState([]);
  const [CountryTypeObj, setCountryTypeObj] = useState({});
  const [stateArry, setStateArry] = useState([]);
  const [StateTypeObj, setStateTypeObj] = useState({});
  const [cityArry, setCityArry] = useState([]);
  const [CityTypeObj, setCityTypeObj] = useState({});
  const [customerDefaultValue, setCustomerDefaultValue] = useState({});
  const [mapModalVisible, setMapModalVisible] = useState(false);
  const [mapLocation, setMapLocation] = useState(null);

  const ContextData = WorkOrderUseContext();
  const subscribedPackages = useSubscribedPackagesStore(state => state.subscribedPackages);
  const IsConnected = useIsConnected();
  const workorderPreferences = useAuthStore.getState().preferences.work_order;
  const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];

  const orientation = HandleModeChange();

  const { width: dynamicDeviceWidth, height: DimensionsHeight } = useWindowDimensions();

 
  const [aiLoading, setaiLoading] = useState(false);
  const [prevTime, setPrevTime] = useState(new Date());
  const {
    handleTimePickerModal,
    timePickerStatus,
    handleDatePickerModal,
    datePickerStatus,
    handleAddFieldDateModal,
    addfieldsDatePickerStatus,
  } = ContextData;

  const [visibleAI, setVisibleAI] = React.useState(false);
  const [modalErrors, setModalErrors] = useState([]);
  const scrollRef = useRef(null);
  const fieldRefs = useRef({});
  const [validationErrors, setvalidationErrors] = React.useState({
    customer_NameErr: false,
    address_Err: false,
    country_Err: false,
    state_Err: false,
    city_Err: false,
    zip_code_Err: false,
    name_Err: false,
    type_Err: false,
    statusType_Err: false,
    date_Err: false,
    time_Err: false,
    workOrder_TypeErr: false,
    discription_Err: false,
    reason_Err: false,
    technician_Err: false,
    addFields_Err: false,
    note_Err: false,
    contact_Err: false,
    woComment_Err: false,
    billComment_Err: false,
    email_Err: false
  });
  const [workOrderData, setWorkOrderData] = React.useState({
    work_order_id: 0,
    sponsor_id: 0,
    name: createworkorderUI_keys.Work_Order,
    status: StatusTypeObj?.status || '',
    description: '',
    created_by: 0,
    technician_code: [],
    work_order_type: WorkOrderTypeObj?.work_order_type_code || '',
    call_type_code: CallTypeObj?.call_type_code || '',
    customer_id: CustomerId,
    telephone: '',
    address: '',
    city: '',
    state: '',
    country: '',
    zip_code: '',
    reason: ReasonTypeObj?.request_code || '',
    work_order_additional_fields: [],
    browse_type: browseData?.name || '',
    scheduled: '',
    scheduled_time: '',
    contact_id: 0,
    work_comment: '',
    bill_comment: '',
    email_id: '',
  });
  // Lets the date/time field config read the current value without taking
  // workOrderData as a useMemo dependency, so that config isn't rebuilt on
  // every keystroke in unrelated fields.
  const workOrderDataRef = useRef(workOrderData);
  workOrderDataRef.current = workOrderData;
  const [bgColorHandle, setBgColorHandle] = useState(null);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [openAboveMap, setOpenAboveMap] = useState(false);
  const [dropdownZIndex, setDropdownZIndex] = useState(false);
  const [heightHandlerValues, setHeightHandlerValues] = useState({});
  const [dropdownScrollDisable, setDropdownScrollDisable] = useState(false);
  const workOrderTypeRef = useRef(null);
  const statusRef = useRef(null);
  const callTypeRef = useRef(null);
  const reasonRef = useRef(null);
  const additionalFieldRef = useRef(new Map());
  const countryRef = useRef(null);
  const stateRef = useRef(null);
  const cityRef = useRef(null);
  const zipCodeRef = useRef(null);
  // Individual refs above are already stable across renders; this wrapper is
  // memoized too so getDropdownFieldsConfig's useMemo doesn't see a "new"
  // dropdownRefs object (and rebuild) on every render.
  const dropdownRefs = useMemo(
    () => ({
      workOrderType: workOrderTypeRef,
      status: statusRef,
      callType: callTypeRef,
      reason: reasonRef,
      additionalField: additionalFieldRef,
      country: countryRef,
      state: stateRef,
      city: cityRef,
      zipCode: zipCodeRef,
    }),
    [],
  );
  const [creationType, setCreationType] = useState(route?.params?.creation_type || '')

  const expandAllWoSectionsHandle = async () => {
    EventRegister.emit('SHOW_OPEN_WORKORDER_SECTIONS', true);
  };

  const isConnected = useIsConnected();

  // Page tour: the header controls, and the sections inside the scroll view,
  // which the tour scrolls to. The AI icon only registers while it is shown
  // (online, with the AI package), since its slot is there either way.
  const tourScrollYRef = useRef(0);
  useWalkthroughScroller(CREATE_WORK_ORDER_FORM_TOUR_ID, scrollRef, tourScrollYRef);
  const syncTourRef = useWalkthroughTarget(CREATE_WORK_ORDER_FORM_TOUR_ID, 'sync');
  const titleTourRef = useWalkthroughTarget(CREATE_WORK_ORDER_FORM_TOUR_ID, 'title');
  const aiTourRef = useWalkthroughTarget(
    isConnected && subscribedPackages?.hasAI ? CREATE_WORK_ORDER_FORM_TOUR_ID : null,
    'ai',
  );
  const saveTourRef = useWalkthroughTarget(CREATE_WORK_ORDER_FORM_TOUR_ID, 'save');
  const infoTourRef = useWalkthroughTarget(CREATE_WORK_ORDER_FORM_TOUR_ID, 'info');
  const addressTourRef = useWalkthroughTarget(CREATE_WORK_ORDER_FORM_TOUR_ID, 'address');
  const techniciansTourRef = useWalkthroughTarget(CREATE_WORK_ORDER_FORM_TOUR_ID, 'technicians');
  const contactsTourRef = useWalkthroughTarget(CREATE_WORK_ORDER_FORM_TOUR_ID, 'contacts');
  const additionalFieldsTourRef = useWalkthroughTarget(CREATE_WORK_ORDER_FORM_TOUR_ID, 'additionalFields');
  const handleTourScroll = React.useCallback(e => {
    tourScrollYRef.current = e.nativeEvent.contentOffset.y;
  }, []);

  const showWorkOrderSectionsHandle = React.useCallback(async () => {
    setInfoViewExpanded(!InfoViewExpanded);
    setContactsViewExpanded(!ContactsViewExpanded);
    setAddFieldsExpanded(!AddFieldsExpanded);
  }, [AddFieldsExpanded, ContactsViewExpanded, InfoViewExpanded]);

  React.useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'SHOW_OPEN_WORKORDER_SECTIONS',
      _newStatus => {
        showWorkOrderSectionsHandle();
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [showWorkOrderSectionsHandle]);

  const isAddOrDuplicate = route?.params?.type === 'Add' || creationType === creationTypes.DUPLICATE;
  const title = isAddOrDuplicate ? 'Create Work Order' : '';
  const woDisplayName = !isAddOrDuplicate
    ? (route?.params?.woName ? route?.params?.woName : rt('Work Order'))
    : '';
  const woNumber = !isAddOrDuplicate
    ? `#${route?.params?.interfacenumber ? route?.params?.interfacenumber : route?.params?.sono}`
    : '';

  const CreateWoFun = async () => {
    const CombinedScheduledDate = moment(workOrderData.scheduled, 'YYYY-MM-DD');
    const formattedscheduledDate = CombinedScheduledDate.format('YYYY-MM-DD');
    const uuid = await generateUuidV32();
    const CombinedScheduledTime = moment(
      workOrderData.scheduled_time,
      'hh:mm A'
    );
    const formattedscheduledTime = roundUpToNextHalfHour(
      CombinedScheduledTime.format('hh:mm A')
    );
    const newWorkorder = route?.params?.type === transactionType?.TYPE_ADD || route?.params?.creation_type === 'Duplicate'
    let existed_uuid = '';
    if (!newWorkorder) {
      existed_uuid = await getUUidBasedOnId('work_order', 'work_order_id', route?.params?.sono);
    }
    try {
      const additionalFieldsObj = getAddFields?.reduce((acc, field) => {
        acc[field?.master_field] = field?.value || '';
        return acc;
      }, {});

      const createWorkOrderData = {
        ...additionalFieldsObj,
        customer_id: CustomerId ? CustomerId : 0,
        technician_code: workOrderData?.technician_code,
        work_order_id:
          route?.params?.sono && creationType !== creationTypes.DUPLICATE
            ? String(MathTruncStringHandler(route?.params?.sono))
            : IsConnected === false
              ? uuid
              : 0,
        status: workOrderData?.status || defaultDropDownValues.default_status,
        name: workOrderData.name,
        note: '',
        call_type_code:
          workOrderData?.call_type_code ||
          defaultDropDownValues.default_call_type,
        address: workOrderData.address || customerDefaultValue?.address || '',
        city: workOrderData?.city || customerDefaultValue?.city || '',
        state: workOrderData?.state || customerDefaultValue?.state || '',
        zip_code: String(workOrderData?.zip_code || customerDefaultValue?.zip_code || ''),
        country: workOrderData?.country || customerDefaultValue?.country || '',
        reason: workOrderData?.reason?.length > 0 ? workOrderData?.reason : '',
        work_order_date: formattedscheduledDate,
        scheduled: formattedscheduledDate,
        scheduled_time: formattedscheduledTime,
        created_date: moment().format('YYYY-MM-DD'),
        description: workOrderData.description,
        contact_id: 0,
        uuid_id: newWorkorder
          ? uuid
          : existed_uuid,
        show_on_grid: true,
        work_order_type:
          workOrderData?.work_order_type ||
          defaultDropDownValues.default_work_order_type,
        browse_type: workOrderData?.browse_type || '',
        work_comment: workOrderData.work_comment,
        bill_comment: workOrderData.bill_comment,
        email_id: workOrderData.email_id,
        // Never sent before, so a Create Customer phone was lost (work_order.telephone stayed
        // empty). Digits only, as the API returns work order phones.
        telephone: String(workOrderData?.telephone ?? '').replace(/\D/g, ''),
        isDuplicate: creationType === creationTypes.DUPLICATE ? 1 : 0
      };
      const sanitizeInput = obj => {
        const sanitized = {};
        Object.keys(obj).forEach(key => {
          sanitized[key] =
            obj[key] === undefined || obj[key] === null ? '' : obj[key];
        });
        return sanitized;
      };
      const contactListToSend = Array.isArray(woContactIds)
        ? woContactIds
        : isAddOrDuplicate && customerContact?.contact_id
          ? toContactIds([customerContact])
          : null;
      const sanitizedInpObj = {
        ...sanitizeInput(createWorkOrderData),
        ...(contactListToSend ? { contact_list: contactListToSend } : {}),
        latitude: workOrderData?.latitude || null,
        longitude: workOrderData?.longitude || null,
      };

      const res = await createWorkOrderasync(
        sanitizedInpObj,
        uuid,
        route,
        MathTruncStringHandler(customerContact?.contact_id) || contactListToSend?.[0],
      );
      if (creationType === creationTypes.DUPLICATE && res?.success && IsConnected) {
        const uuidNo = await generateUuidGlobal();
        const newWoId = res?.data?.workOrderResponse?.data?.work_order_id;
        const newInterfaceNumber = res?.data?.workOrderResponse?.data?.interface_number;
        const data = {
          device_local_db_id: '0',
          device_id: '0',
          reference_type: String(notesTagsTypes.work_order),
          uuid: uuidNo,
          action: action.POST,
          work_order_id: Number(newWoId),
          workflow_id: route?.params?.workflowIds?.map(item => Number(item)) || [],
          equipment_id: route?.params?.equipIds?.map(item => Number(item)) || [],
        }

        const responseData = await CreateWoDuplicate(data);

        // Only the copied workflows + steps are needed, not the whole GetTechData payload.
        await downloadWorkOrderWorkflows(newInterfaceNumber, newWoId).catch(error =>
          console.error('[CreateWorkOrderUi] duplicate workflow download error:', error),
        );

        if (responseData?.success) {
          const woTagData = await getTagsByReferenceId(String(route?.params?.sono));

          if (woTagData?.length > 0) {
            for (let i = 0; i < woTagData?.length; i++) {
              const woTagObj = {
                work_order_id: newWoId,
                referenceType: notesTagsTypes.work_order,
                referenceId: newWoId,
                name: woTagData[i]?.tag_data,
                color: woTagData[i]?.color,
              };
              const uuid = await generateUuidGlobal();
              await postTagsAsync(woTagObj, uuid);
            }
          }
          const eqId = route?.params?.equipIds;
          if (eqId?.length > 0) {
            for (let i = 0; i < eqId?.length; i++) {
              const eqpTagData = await getTagsByReferenceId(MathTruncHandler(eqId[i]));

              if (eqpTagData?.length > 0) {
                for (let i = 0; i < eqpTagData?.length; i++) {
                  const eqpTagObj = {
                    work_order_id: newWoId,
                    referenceType: notesTagsTypes.equipment,
                    referenceId: MathTruncHandler(eqId[i]),
                    name: eqpTagData[i]?.tag_data,
                    color: eqpTagData[i]?.color,
                  };
                  const uuid = await generateUuidGlobal();
                  await postTagsAsync(eqpTagObj, uuid);

                }
              }
            }
          }
        } else {
          /* empty */
        }

      }
      if (creationType === creationTypes.DUPLICATE && res?.success && IsConnected === false) {
        const equipmentIds = route?.params.equipIds;
        if (equipmentIds?.length > 0) {
          const allEqptData = await equipmentDuplicateDetails(equipmentIds);
          const uuidNo = await generateUuiduuidv4();
          const transId = await getTransactionIdFun(uuidNo);
          // Adding equipment and new tags for that equipment
          if (allEqptData?.length > 0) {
            await handleBulkEquipmentSaveDeleteOfline(
              'Add',
              uuidNo,
              res?.data?.workOrderResponse?.data?.work_order_id,
              equipmentIds,
              res?.data?.workOrderResponse?.data?.interface_number,
            );

            for (let i = 0; i < allEqptData?.length; i++) {
              await insertWorkorderEquipment(
                allEqptData[i],
                res?.data?.workOrderResponse?.data?.work_order_id,
                transId,
              );
            }
          }
        }
      }
      const automation_workflows = res?.data?.workOrderResponse?.data?.autoworkflows
      // flat() handles both a flat list of workflows and a nested list
      const autoWkflwData = Array.isArray(automation_workflows)
        ? automation_workflows.flat() : [];

      if (autoWkflwData.length > 0) {
        try {
          await insertWorkflowData(autoWkflwData, WORK_ORDER_PARENT);
        } catch (wfErr) {
          console.error('Error inserting automation workflows:', wfErr);
        }
      }

      if (creationType !== creationTypes.DUPLICATE && isConnected && res?.success) {
        await downloadWorkOrderWorkflows(
          res?.data?.workOrderResponse?.data?.interface_number,
          res?.data?.workOrderResponse?.data?.work_order_id,
        ).catch(error => console.error('[CreateWorkOrderUi] workflow download error:', error));
      }

      return res;
    } catch (error) {
      setSpinnerSave(false);
      if (!customerContact?.contact_id && customerContact?.contact_id !== 0 && woContacts.length === 0) {
        Alert.alert('Contact is required');
      } else {
        Alert.alert(error.message);
      }
    }
  };

  const handleAllTechnicians = () => {
    SubNavigation({
      to: 'AllTechnicians',
      navigation: navigation,
      params: {
        getTechFromStorage,
        workOrderData,
      },
    });
  };

  const onPrimaryContactUpdated = React.useCallback(async item => {
    const formattedPhone = await fetchFormattedPhone(item);
    setcustomerContact(prev => ({ ...prev, ...item, telephone: formattedPhone }));
  }, []);

  const handleCustomerContacts = () => {
    SubNavigation({
      to: 'CustomerContacts',
      navigation: navigation,
      customerIdforContact: CustomerId,
      params: {
        getContactFromStorage,
        onPrimaryContactUpdated,
        primaryContactId: customerContact?.contact_id,
        customerIdforContact: CustomerId,
        // Only the customer's work order contacts are offered; the one picked becomes the only contact.
        onlyWorkOrderContacts: true,
      },
    });
  };

  const handleAllContactModal = () => {
    contactModalOpen(customerContact);
    setNewContact(customerContact);
    setEditContactModal(!editContactModal);
  };

  const today = new Date();
  const maxDate = today;

  const getAllAssignments = React.useCallback(() => {
    db.transaction(tx => {
      tx.executeSql('SELECT * FROM assignment', [], (_tx, tes) => {
        const allAssignments = [];
        for (let i = 0; i < tes.rows.length; i++) {
          allAssignments.push(tes.rows.item(i));
        }
        setassignmentsarary(allAssignments);
      });
    });
  }, []);

  React.useEffect(() => {
    getAllAssignments();
    getAdditionalFields();
  }, [getAdditionalFields]);

  const getCallTypeName = (field_setup, resType) => {
    const typeObj = findCallTypeObj(field_setup, resType);
    setCallTypeObj(typeObj ?? {});
    return typeObj?.call_type_code;
  };

  const getWoReasonType = (field_setup, resType) => {
    if (!field_setup) return [];
    const selectedReasons = findReasonTypeObjs(field_setup, resType);
    setReasonTypeObj(selectedReasons);
    return selectedReasons.map(item => item.request_code).join(', ');
  };

  const getWOTypeName = (field_setup, resType) => {
    const typeObj = findWorkOrderTypeObj(field_setup, resType);
    setWorkOrderTypeObj(typeObj ?? {});
    return typeObj?.work_order_type_code;
  };

  const getCountryName = (field_setup, resType) => {
    const typeObj = findCountryObj(field_setup, resType);
    setCountryTypeObj(typeObj ?? {});
    return typeObj?.country_name || field_setup;
  };

  const getState = (field_setup, resType) => {
    const typeObj = findStateObj(field_setup, resType);
    setStateTypeObj(typeObj ?? {});
    return typeObj?.state_name || field_setup;
  };

  const getCity = (field_setup, resType) => {
    const typeObj = findCityObj(field_setup, resType);
    setCityTypeObj(typeObj ?? {});
    return typeObj?.city_name || field_setup;
  };

  const getStatusType = (field_setup, resType) => {
    const typeObj = findStatusTypeObj(field_setup, resType);
    if (typeObj) {
      setStatusTypeObj(typeObj);
      return typeObj?.status;
    }
    // Status not in the list: keep the work order's own value (as web does)
    // so the field isn't blank and saving doesn't swap in the default status.
    const rawStatus = field_setup?.toString()?.trim();
    setStatusTypeObj(rawStatus ? { status: rawStatus } : {});
    return rawStatus || undefined;
  };

  const getTechniciansList = React.useCallback(
    async ids => {
      let techItems = [];
      const idsArray = Array.isArray(ids) ? ids : [ids];
      try {
        const network = await InternetConnectionCheck();
        const res = await getTechnicianAync();

        if (network) {
          techItems = res?.data?.filter(item => idsArray.includes(item?.technician_code));
        } else {
          techItems = res?.filter(item => idsArray.includes(item?.technician_code));
        }
        setWorkOrderData(prev => ({
          ...prev,
          technician_code: [],
        }));

        const technicianNames = techItems?.map(item => item?.name).join(', ');
        setTechnicianName(technicianNames);
        const Techids = techItems.map(item => item?.technician_code);
        setvalidationErrors(prevState => ({
          ...prevState,
          technician_Err: false,
        }));
        setWorkOrderData(prev => ({
          ...prev,
          technician_code: Techids,
        }));
        return Techids;
      } catch (error) { }
    },
    [Technicianname],
  );

  const customerContactEdit = contactId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM contact WHERE contact_id = ?',
          [contactId],
          (_, { rows }) => {
            const data = [];
            for (let i = 0; i < rows.length; i++) {
              data.push(rows.item(i));
            }
            resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
  };

  const showDatePicker = (index, field_id, _item) => {
    setSelectedAddFieldDate({ index: index, field_id: field_id });
    setdataChanged(true);
    handleAddFieldDateModal();
  };

  const handleAddDateConfirm = date => {
    const formattedDate = new Intl.DateTimeFormat('en-US').format(date);
    handleAddFieldDateModal();
    const updatedFields = getAddFields?.map((field, i) => {
      return i === selectedAddFieldDate?.index
        ? { ...field, value: formattedDate }
        : field;
    });

    setDynamicFieldErrors(prevState => ({
      ...prevState,
      [selectedAddFieldDate.field_id]: false,
    }));
    setgetAddFields(updatedFields);
  };

  const getAdditionalFields = React.useCallback(async () => {
    try {
      const techId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
      const data = await loadAllDropdownData();
      const workOrderTyperes = data?.allWorkOrderTypes || [];
      const statusTypeRes = data?.allStatus || [];
      const woStatusTypeRes = filterStatusesByReferenceType(
        statusTypeRes,
        STATUS_REFERENCE_TYPES.WORK_ORDER,
      );
      const callTyperes = data?.allCallTypes || [];
      const reasonTyperes = data?.woReasons || [];
      const allCountries = data?.allCountries || [];
      const allStates = data?.allStates || [];
      const allCities = data?.allCities || [];

      setgetWoType(workOrderTyperes);
      setstatusType(woStatusTypeRes);
      setwoCallType(callTyperes);
      setwoReasonType(reasonTyperes);
      setCountryArry(allCountries);
      setStateArry(allStates);
      setCityArry(allCities)

      const defaultDuplicateStatus = woStatusTypeRes?.find(
        item => ['open'].includes(item?.status?.trim().toLowerCase()));
      const resolveStatus = (statusValue) => {
        return getStatusType(
          statusValue,
          statusTypeRes
        );
      };

      const resolveWOType = (field_setup) => {
        return getWOTypeName(field_setup, workOrderTyperes);
      };
      const resolvecallType = (field_setup) => {
        return getCallTypeName(field_setup, callTyperes);
      };

      const resolveReasonType = (field_setup) => {
        return getWoReasonType(field_setup, reasonTyperes);
      };

      if (route?.params?.sono) {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT
            wo.*,
            a.*,
            cus.customer_id AS cust_id,
            cus.name AS customer_name,
            cus.telephone AS cust_telephone,
            cus.address AS cust_address,
            cus.latitude AS cust_latitude,
            cus.longitude AS cust_longitude,
            wo.city  AS cust_city,
            wo.country AS cust_country,
            wo.state   AS cust_state,
            wo.zip_code AS cust_zip_code
          FROM work_order wo
          INNER JOIN assignment a
            ON wo.work_order_id = a.work_order_id
          INNER JOIN customer cus
            ON wo.customer_id = cus.customer_id
          WHERE wo.work_order_id = ?`,
            [MathTruncHandler(route?.params?.sono)],
            async (_txn, results) => {
              if (results.rows.length === 0) return;

              const workOrderDetails = results.rows.item(0);

              // Editing a WO whose status isn't a work-order status: keep that row in the
              // dropdown so it still shows and saves (same as the estimate form).
              if (creationType !== creationTypes.DUPLICATE) {
                const ownStatus = findStatusTypeObj(workOrderDetails?.status, statusTypeRes);
                if (ownStatus && !woStatusTypeRes.includes(ownStatus)) {
                  setstatusType([...woStatusTypeRes, ownStatus]);
                }
              }

              // 3️⃣ Prepare additional fields if editing
              let updatedFields = [];
              if (route?.params?.type === 'Edit') {

                const original_fields = [];
                const additional_fields = [];
                for (const pref of workorderPreferences) {
                  if (pref?.additional) {
                    additional_fields.push({
                      ...pref,
                      value: pref.default_value ?? '',
                    });
                  } else {
                    original_fields.push(pref);
                  }
                }
                if (creationType !== creationTypes.DUPLICATE) {
                  setShowHideWoFields(original_fields);
                }

                updatedFields = additional_fields.map(field => {
                  const fieldName = field.master_field;
                  return { ...field, value: workOrderDetails?.[fieldName] ?? '' };
                });
                setgetAddFields(updatedFields);
              }

              // 4️⃣ Technicians list
              const technicianIds = [];
              for (let i = 0; i < results.rows.length; i++) {
                technicianIds.push(results.rows.item(i).technician_code);
              }
              const technicianId = await getTechniciansList(
                creationType === creationTypes.DUPLICATE
                  ? route?.params?.techIds
                  : technicianIds
              );
              // 5️⃣ Format scheduled time
              const parsedTime = moment(workOrderDetails.scheduled_time, 'HH:mm:ss');
              const formattedTime = parsedTime.local().format('hh:mm a');
              const previousTime = moment(workOrderDetails.scheduled_time, ['hh:mm A']).toDate();
              setPrevTime(previousTime);

              // 6️⃣ Set work order data
              setCustomerId(workOrderDetails.customer_id || workOrderDetails?.cust_id);
              setcustomerName(workOrderDetails.customer_name);
              setWorkOrderData({
                work_order_id: MathTruncHandler(workOrderDetails.work_order_id),
                sponsor_id: workOrderDetails.sponsor_id,
                name: workOrderDetails.name,
                status: resolveStatus(
                  creationType === creationTypes.DUPLICATE
                    ? defaultDuplicateStatus?.status
                    : workOrderDetails?.status,
                ),
                work_order_type: resolveWOType(workOrderDetails?.work_order_type),
                description: workOrderDetails.description,
                work_comment: workOrderDetails.work_comment,
                bill_comment: workOrderDetails.bill_comment,
                email_id: workOrderDetails.email_id || '',
                created_by: techId,
                technician_code: technicianId,
                call_type_code: resolvecallType(workOrderDetails?.call_type_code),
                customer_id:
                  workOrderDetails.customer_id || workOrderDetails?.cust_id,
                customer_name: workOrderDetails.customer_name,
                // The WO's own phone (wo.*), else the customer's (aliased cust_telephone in the query).
                telephone: workOrderDetails.telephone || workOrderDetails.cust_telephone || '',
                address: workOrderDetails.address,
                latitude: workOrderDetails.cust_latitude,
                longitude: workOrderDetails.cust_longitude,
                country: getCountryName(workOrderDetails?.cust_country, allCountries),
                state: getState(workOrderDetails?.cust_state, allStates),
                city: getCity(workOrderDetails?.cust_city, allCities),
                zip_code: String(MathTruncStringHandler(workOrderDetails?.cust_zip_code)) || '',
                reason: resolveReasonType(workOrderDetails?.reason),
                work_order_additional_fields: route?.params?.type === 'Edit' ? updatedFields : getAddFields,
                scheduled: moment(workOrderDetails.scheduled).local().format('YYYY-MM-DD'),
                scheduled_time: creationType === creationTypes.DUPLICATE
                  ? ''
                  : formattedTime,
                contact_id: workOrderDetails.contact_id ? workOrderDetails.contact_id : 0,
              });

              // 7️⃣ Fetch contact details if available
              if (workOrderDetails.contact_id) {
                const Contactitem = await customerContactEdit(workOrderDetails.contact_id);
                const formattedPhone = await fetchFormattedPhone(Contactitem[0]);
                setcustomerContact(
                  Contactitem.length > 0
                    ? { ...Contactitem[0], telephone: formattedPhone }
                    : ''
                );
                setiscontactEmpty(false);
              }

              // The work order's contacts (work_order.contact_list), shown with the primary contact. A
              // duplicate carries them over to the new work order.
              const existingWoContacts = await getWorkOrderContacts(route?.params?.sono);
              setWoContacts(existingWoContacts);
              if (creationType === creationTypes.DUPLICATE && existingWoContacts.length > 0) {
                setWoContactIds(toContactIds(existingWoContacts));
              }
              // No primary on the work order (contact_id is sent as 0, so it can be empty) but it has
              // contacts: the first is the primary, as on create, so the required-contact check passes
              // on edit and duplicate alike.
              const firstWoContact = existingWoContacts[0];
              if (!(Number(workOrderDetails.contact_id) > 0) && firstWoContact) {
                const formattedPhone = await fetchFormattedPhone(firstWoContact);
                setcustomerContact({ ...firstWoContact, telephone: formattedPhone });
                setWorkOrderData(prev => ({ ...prev, contact_id: firstWoContact.contact_id }));
                setiscontactEmpty(false);
              }
            },
            _error => console.error('SQLite query error')
          );
        });
      } else {
        await getTechniciansList(techId);
      }
    } catch (error) {
      console.error('getAdditionalFields failed:', error);
    } finally {
    }
  }, [getTechniciansList, route]);

  const fetchFormattedPhone = async (contactList) => {
    const telephone = contactList?.telephone;

    // A missing/blank number is normal (contact without a phone, or no contact
    // row at all) — not an error worth logging, and parsePhoneNumberFromString
    // throws a TypeError on anything that isn't a string.
    if (typeof telephone !== 'string' || !telephone.trim()) {
      return telephone;
    }

    try {
      const sponsorCountry = await getSponsorCountry();
      const parsedNumber = parsePhoneNumberFromString(
        telephone,
        getCountryCodeFromName(sponsorCountry?.country),
      );

      // Unparseable numbers are left as the user typed them.
      return parsedNumber?.isValid() ? toNationalDisplay(parsedNumber) : telephone;
    } catch (error) {
      console.error('Error fetching or formatting phone number:', error);
      return telephone; // Fallback to original phone number if there's an error
    }
  };

  const handleDateConfirm = date => {
    const formattedDate = date.toISOString().split('T')[0];
    setvalidationErrors(prevState => ({
      ...prevState,
      date_Err: false,
    }));
    handleDatePickerModal();
    setWorkOrderData(prev => ({
      ...prev,
      scheduled: formattedDate,
    }));
    setdataChanged(true);
  };

  const handleTimeConfirm = date => {
    const formattedTime = moment(date).format('HH:mm A');
    setvalidationErrors(prevState => ({
      ...prevState,
      time_Err: false,
    }));

    setWorkOrderData(prev => ({
      ...prev,
      scheduled_time: formattedTime,
    }));
    setPrevTime(date);
    setdataChanged(true);
    handleTimePickerModal();
  };

  const getContactFromStorage = React.useCallback(async item => {
    const formattedPhone = await fetchFormattedPhone(item);
    setcustomerContact({ ...item, telephone: formattedPhone });
    setWorkOrderData(prev => ({
      ...prev,
      contact_id: item?.contact_id,
    }));
    // Picked on +: this contact becomes the work order's only contact.
    setWoContacts(item ? [item] : []);
    setWoContactIds(toContactIds(item ? [item] : []));
    setiscontactEmpty(false);
    setdataChanged(true);
  });


  const applyCustomerWorkOrderContacts = React.useCallback(async customerId => {
    if (!customerId) return;
    try {
      const customerContacts = await getContactList(customerId);
      const workOrderContactList = (customerContacts || []).filter(isWorkOrderContact);
      setWoContacts(workOrderContactList);
      setWoContactIds(workOrderContactList.length ? toContactIds(workOrderContactList) : null);
      const primary = workOrderContactList[0];
      if (primary) {
        const formattedPhone = await fetchFormattedPhone(primary);
        setcustomerContact({ ...primary, telephone: formattedPhone });
        setWorkOrderData(prev => ({ ...prev, contact_id: primary?.contact_id }));
        setiscontactEmpty(false);
      }
    } catch (error) {
      console.warn('Error loading the customer\'s work order contacts:', error);
    }
  }, []);

  const getUserFromStorage = React.useCallback(async (item) => {
    const DivisionCountryPlace = useLoginDetailsStore.getState()?.[Strings.DIVISION_COUNTRY];
    setCustomerId(item.customer_id);
    setcustomerName(item.name);
    setiscontactEmpty(false);
    setdataChanged(true);

    // Update workOrderData with raw string values
    setWorkOrderData(prev => ({
      ...prev,
      address: item?.address || '',
      city: item?.city || '',
      state: item?.state || '',
      zip_code: item?.zip_code || '',
      country: item?.country || '',
      latitude: item?.latitude,
      longitude: item?.longitude,
      name: item?.name,
      email_id: item?.email || prev.email_id || '',
      telephone: item?.telephone || prev.telephone || '',
    }));

    // 🔥 Now resolve the matching dropdown objects

    // 1. Country
    const matchedCountry = countryArry?.find(c =>
      c.country_name?.toLowerCase() === (item?.country || '').toLowerCase()
    );
    setCountryTypeObj(matchedCountry || {});

    // 2. State
    const matchedState = stateArry?.find(s =>
      s.state_name?.toLowerCase() === (item?.state || '').toLowerCase()
    );
    setStateTypeObj(matchedState || {});

    // 3. City (note: city may depend on state/country; ensure cityArry is loaded)
    const matchedCity = cityArry?.find(ct =>
      ct.city_name?.toLowerCase() === (item?.city || '').toLowerCase()
    );
    setCityTypeObj(matchedCity || {});

    await applyCustomerWorkOrderContacts(item?.customer_id);

    // Clear validation errors
    setvalidationErrors(prev => ({
      ...prev,
      customer_NameErr: false,
      address_Err: false,
      country_Err: false,
      state_Err: false,
      city_Err: false,
      zip_code_Err: false,
    }));
  }, [countryArry, stateArry, cityArry, applyCustomerWorkOrderContacts]);

  const handlePressAllCustomers = React.useCallback(() => {
    SubNavigation({
      to: 'AllCustomers',
      params: {
        getUserFromStorage,
        IsConnected,
      },
      navigation,
    });
  }, [getUserFromStorage, IsConnected, navigation]);
  const getTechFromStorage = items => {
    if (items?.length === 0) {
      setTechnicianName('');
      setWorkOrderData(prev => ({
        ...prev,
        technician_code: [],
      }));
      setvalidationErrors(prevState => ({
        ...prevState,
        technician_Err: true,
      }));
      return;
    }

    const techCodes = items.map(item => item?.technician_code);
    const technicianNames = items.map(item => item.name).join(', ');

    setTechnicianName(technicianNames);

    setvalidationErrors(prevState => ({
      ...prevState,
      technician_Err: false,
    }));

    setWorkOrderData(prev => ({
      ...prev,
      technician_code: techCodes,
    }));
    setdataChanged(true);
  };

  const handleCall = () => {
    const phoneNumber = customerContact?.telephone;
    if (!phoneNumber) {
      Alert.alert('Error', 'Phone number not available');
      return;
    }

    let phoneUrl = `tel:${phoneNumber}`;

    Linking.canOpenURL(phoneUrl)
      .then(supported => {
        if (!supported) {
          Alert.alert('Error', 'Calling not supported on this device');
        } else {
          Linking.openURL(phoneUrl);
        }
      })
      .catch(err => console.error('An error occurred', err));
  };

  const handleChangeText = (value, item) => {

    let formattedValue = value.replace(/^\s+/, '');

    formattedValue = formattedValue.replace(/\s{2,}$/, ' ');

    setgetAddFields(prevValues => {
      const updatedFields = prevValues.map(field => {
        if (field.field_id === item?.field_id) {
          return {
            ...field,
            value: formattedValue,
          };
        }
        return field;
      });
      return updatedFields;
    });

    setDynamicFieldErrors(prevState => ({
      ...prevState,
      [item.field_id]: false,
    }));

    setdataChanged(true);
  };

  const handleModalSave = (responseLabel, responseValue) => {

    const updatedWorkOrderData = { ...workOrderData };
    for (let index = 0; index < responseLabel.length; index++) {
      if (responseLabel[index] === 'reason' && responseValue[index] !== '') {
        updatedWorkOrderData.reason = responseValue[index];
      }
      if (
        responseLabel[index] === 'description' &&
        responseValue[index] !== ''
      ) {
        updatedWorkOrderData.description = responseValue[index];
      }
      if (
        responseLabel[index] === 'work order name' &&
        responseValue[index] !== ''
      ) {
        updatedWorkOrderData.name = responseValue[index];
      }
    }
    setWorkOrderData(updatedWorkOrderData);
    setVisibleAI(false);
  };

  const woShowHideValidation = valid_name =>
    woShowHideValidationUtil(valid_name, { showHideWoFields, route, creationType, creationTypes });

  const ValidationsFun = async () => {
    try {
      setSpinnerSave(true);
      disableBackButton(navigation)
      let Errormsg = 0;
      if (
        !customername &&
        woShowHideValidation(ORIGINALWOMASTERFIELDS.CUSTOMERNAME)
      ) {
        setvalidationErrors(prevState => ({
          ...prevState,
          customer_NameErr: true,
        }));
        setModalErrors(prevState => [
          ...prevState,
          getFieldLabel(ORIGINALWOMASTERFIELDS.CUSTOMERNAME, 'Customer Name'),
        ]);
        Errormsg = Errormsg + 1;
      }

      if (
        !workOrderData.name &&
        woShowHideValidation(ORIGINALWOMASTERFIELDS.WORKORDERNAME)
      ) {
        setvalidationErrors(prevState => ({
          ...prevState,
          name_Err: true,
        }));
        setModalErrors(prevState => [
          ...prevState,
          getFieldLabel(ORIGINALWOMASTERFIELDS.WORKORDERNAME, 'Work Order name'),
        ]);
        Errormsg = Errormsg + 1;
      }

      if (
        Object.keys(WorkOrderTypeObj)?.length === 0 &&
        woShowHideValidation(ORIGINALWOMASTERFIELDS.WOTYPE)
      ) {
        setvalidationErrors(prevState => ({
          ...prevState,
          workOrder_TypeErr: true,
        }));
        setModalErrors(prevState => [
          ...prevState,
          getFieldLabel(ORIGINALWOMASTERFIELDS.WOTYPE, 'Work Order type'),
        ]);
        Errormsg = Errormsg + 1;
      }

      //Email
      if (
        !workOrderData.email_id &&
        woShowHideValidation(ORIGINALWOMASTERFIELDS.EMAIL)
      ) {
        setvalidationErrors(prevState => ({
          ...prevState,
          email_Err: true,
        }));
        setModalErrors(prevState => [
          ...prevState,
          getFormattedFieldLabel(ORIGINALWOMASTERFIELDS.EMAIL, createworkorderUI_keys.Email),
        ]);
        Errormsg = Errormsg + 1;
      } else if (
        workOrderData.email_id &&
        !FIELD_TYPE_CONFIG.email.validate(workOrderData.email_id)
      ) {
        setvalidationErrors(prevState => ({
          ...prevState,
          email_Err: true,
        }));
        setModalErrors(prevState => [
          ...prevState,
          `Please enter a valid ${getFormattedFieldLabel(ORIGINALWOMASTERFIELDS.EMAIL, createworkorderUI_keys.Email)}`,
        ]);
        Errormsg = Errormsg + 1;
      }

      if (
        !(workOrderData.address || customerDefaultValue?.address) &&
        woShowHideValidation(ORIGINALWOMASTERFIELDS.ADDRESS)
      ) {
        setvalidationErrors(prevState => ({
          ...prevState,
          address_Err: true,
        }));
        setModalErrors(prevState => [
          ...prevState,
          getFieldLabel(ORIGINALWOMASTERFIELDS.ADDRESS, 'Address'),
        ]);
        Errormsg = Errormsg + 1;
      }

      if (
        Object.keys(StatusTypeObj).length === 0 &&
        woShowHideValidation(ORIGINALWOMASTERFIELDS.WOSTATUS)
      ) {
        setvalidationErrors(prevState => ({
          ...prevState,
          statusType_Err: true,
        }));
        setModalErrors(prevState => [
          ...prevState,
          getFieldLabel(ORIGINALWOMASTERFIELDS.WOSTATUS, 'Status type'),
        ]);
        Errormsg = Errormsg + 1;
      }

      if (
        Object.keys(CallTypeObj).length === 0 &&
        woShowHideValidation(ORIGINALWOMASTERFIELDS.CALLTYPECODE)
      ) {
        setvalidationErrors(prevState => ({
          ...prevState,
          type_Err: true,
        }));
        setModalErrors(prevState => [
          ...prevState,
          getFieldLabel(ORIGINALWOMASTERFIELDS.CALLTYPECODE, 'Call type'),
        ]);
        Errormsg = Errormsg + 1;
      }
      if (
        !workOrderData.scheduled &&
        woShowHideValidation(ORIGINALWOMASTERFIELDS.WODATE)
      ) {
        setvalidationErrors(prevState => ({
          ...prevState,
          date_Err: true,
        }));
        setModalErrors(prevState => [
          ...prevState,
          getFieldLabel(ORIGINALWOMASTERFIELDS.WODATE, 'Date'),
        ]);
        Errormsg = Errormsg + 1;
      }
      if (
        !workOrderData.scheduled_time &&
        woShowHideValidation(ORIGINALWOMASTERFIELDS.WOTIME)
      ) {
        setvalidationErrors(prevState => ({
          ...prevState,
          time_Err: true,
        }));
        setModalErrors(prevState => [
          ...prevState,
          getFieldLabel(ORIGINALWOMASTERFIELDS.WOTIME, 'Time'),
        ]);
        Errormsg = Errormsg + 1;
      }

      if (
        Object.keys(ReasonTypeObj).length ===
        0 &&
        woShowHideValidation(ORIGINALWOMASTERFIELDS.WOREASON)
      ) {
        setvalidationErrors(prevState => ({
          ...prevState,
          reason_Err: true,
        }));
        setModalErrors(prevState => [
          ...prevState,
          getFieldLabel(ORIGINALWOMASTERFIELDS.WOREASON, 'Reason'),
        ]);
        Errormsg = Errormsg + 1;
      }

      if (
        !workOrderData.description &&
        woShowHideValidation(ORIGINALWOMASTERFIELDS.WODESCRIPTION)
      ) {
        setvalidationErrors(prevState => ({
          ...prevState,
          note_Err: true,
        }));
        setModalErrors(prevState => [
          ...prevState,
          getFieldLabel(ORIGINALWOMASTERFIELDS.WODESCRIPTION, 'Description'),
        ]);
        Errormsg = Errormsg + 1;
      }

      //WoComment
      if (
        !workOrderData.work_comment &&
        woShowHideValidation(ORIGINALWOMASTERFIELDS.WOCOMMENT)
      ) {
        setvalidationErrors(prevState => ({
          ...prevState,
          woComment_Err: true,
        }));
        setModalErrors(prevState => [
          ...prevState,
          getFieldLabel(ORIGINALWOMASTERFIELDS.WOCOMMENT, 'work comment'),
        ]);
        Errormsg = Errormsg + 1;
      }
      //BillComment
      if (
        !workOrderData.bill_comment &&
        woShowHideValidation(ORIGINALWOMASTERFIELDS.BILLCOMMENT)
      ) {
        setvalidationErrors(prevState => ({
          ...prevState,
          billComment_Err: true,
        }));
        setModalErrors(prevState => [
          ...prevState,
          getFieldLabel(ORIGINALWOMASTERFIELDS.BILLCOMMENT, 'bill_comment'),
        ]);
        Errormsg = Errormsg + 1;
      }

      if (
        (workOrderData.technician_code.length === 0 ||
          workOrderData.technician_code.length === undefined) &&
        woShowHideValidation(ORIGINALWOMASTERFIELDS.WOTECHNICIAN)
      ) {
        setvalidationErrors(prevState => ({
          ...prevState,
          technician_Err: true,
        }));
        setModalErrors(prevState => [
          ...prevState,
          getFieldLabel(ORIGINALWOMASTERFIELDS.WOTECHNICIAN, 'Technician'),
        ]);
        Errormsg = Errormsg + 1;
      }

      // Valid with a picked primary or with work order contacts and none picked.
      if (workOrderData.contact_id === 0 && woContacts.length === 0 && woShowHideValidation(ORIGINALWOMASTERFIELDS.CONTACT)) {
        setiscontactEmpty(true);
        setModalErrors(prevState => [...prevState, 'Contact']);
        Errormsg = Errormsg + 1;
      }

      getAddFields.forEach(item => {
        if (
          (((route?.params?.type === 'Add' || creationType === creationTypes.DUPLICATE) && item?.create) ||
            (route?.params?.type === 'Edit' && creationType !== creationTypes.DUPLICATE && item?.edit)) &&
          item.required &&
          !item.value
        ) {
          setDynamicFieldErrors(prevState => ({
            ...prevState,
            [item.field_id]: true,
          }));
          setModalErrors(prevState => [...prevState, item?.name]);
          Errormsg = Errormsg + 1;
        }
      });

      if (Errormsg > 0) {
        enableBackButton(navigation)
        setSpinnerSave(false);
        setErrorModal(true);
        return Errormsg;
      } else {
        // Block the save if a comment column has duplicate note reference ids.
        if (
          hasDuplicateNoteSubReferenceIds({
            description: workOrderData.description,
            work_comment: workOrderData.work_comment,
            bill_comment: workOrderData.bill_comment,
          })
        ) {
          showNoteWarning(NOTE_DUPLICATE_ID_WARNING);
          setSpinnerSave(false);
          enableBackButton(navigation);
          return;
        }

        if (
          hasEmptyNoteContent({
            description: workOrderData.description,
            work_comment: workOrderData.work_comment,
            bill_comment: workOrderData.bill_comment,
          })
        ) {
          showNoteWarning(NOTE_EMPTY_CONTENT_WARNING);
          setSpinnerSave(false);
          enableBackButton(navigation);
          return;
        }

        const isWoEdit =
          route?.params?.type === 'Edit' && creationType !== creationTypes.DUPLICATE;
        const previousWoColumns = isWoEdit
          ? await getWorkOrderColumnValues(route?.params?.sono)
          : null;
        const res = await CreateWoFun();
        await insertSingleAssignmentWithDetails(res?.data);
        if (res.success) {
          if (isWoEdit) {
            await syncNotesFromWoColumnsEdit(route?.params?.sono, previousWoColumns, {
              description: workOrderData.description,
              work_comment: workOrderData.work_comment,
              bill_comment: workOrderData.bill_comment,
            });
          }
          scrollToOriginal();
          const getWorkOrderName = () => {
            return workOrderData?.name?.trim()
              || route?.params?.woName?.trim()
              || '';
          };
          const response_assignment = res?.data?.workOrderResponse?.data?.assignmentData?.find((item) =>
            item?.technician_code == Tech_Id
          )
          const response_assignment_id = response_assignment?.assignment_id ||
            route?.params?.woObject?.assignmentId ||
            route?.params?.assignmentId ||
            0;
          const woName = getWorkOrderName();
          const obj = {
            sono: res?.data?.workOrderResponse?.data?.work_order_id || 0,
            interfacenumber:
              res?.data?.workOrderResponse?.data?.interface_number || 0,
            custNo: res?.data?.workOrderResponse?.data?.customer_id || 0,
            customerName: customername,
            customerDesc: res?.data?.workOrderResponse?.data?.note || '',
            cookies: res?.data?.workOrderResponse?.data?.cookies || '',
            woObject: workOrderData || {},
            woName: woName,
            route: route?.params?.route ? route?.params?.route : {},
            screen: route?.params?.screen ? route?.params?.screen : '',
            from_screen: route?.params?.from_screen || '',
            assignmentId: MathTruncStringHandler(response_assignment_id),
          }
          const readOnlyParams = await getReadOnlyParams(subscribedPackages, obj?.assignmentId, obj?.sono);

          enableBackButton(navigation)
          navigation.dispatch(state =>
            CommonActions.reset({
              index: 1,
              routes: [
                state.routes[0],
                { name: TOP_TABS_NAVIGATION, params: { ...obj, ...readOnlyParams } },
              ],
            }),
          );

          setSpinnerSave(false);
          setdataChanged(false);
        } else {
          setSpinnerSave(false);
          enableBackButton(navigation)
          Alert.alert('not success');
        }
      }
    } catch (err) {
    }
  };

  const HandleCloseErrorModal = () => {
    setErrorModal(false);
    setModalErrors([]);
  };

  const contactModalOpen = item => {
    setCreateContactModal(!createContactModal);
    setContactObj(item);
  };

  React.useEffect(() => {
    const fetchData = async () => {
      const create_contact = useLoginDetailsStore.getState()?.create_contact
      setCreateCnctenable(create_contact);
      try {
        const cusID = await getUserFromStorageAsync('CUST_ID');
        if (cusID) {
          const contactData = await getContactList(cusID);
          setContData(contactData);
          setCIdNo(cusID);
        }
      } catch (error) { }
    };
    fetchData();

    return () => { enableBackButton(navigation) };
  }, []);

  const scheduledDateFun = React.useCallback(() => {
    setWorkOrderData(prev => {
      if (prev?.scheduled) return prev;
      return { ...prev, scheduled: moment().format('YYYY-MM-DD') };
    });
  }, []);

  const scheduledTimeFun = React.useCallback(() => {
    setWorkOrderData(prev => {
      if (prev?.scheduled_time) return prev;

      const now = new Date();

      let minutes = now.getMinutes();
      let hours = now.getHours();

      // ✅ Always round UP to the next 30-min block
      if (minutes === 0) {
        // keep as is
      } else if (minutes <= 30) {
        minutes = 30;
      } else {
        minutes = 0;
        hours += 1;
      }

      // Apply the new rounded values
      const roundedDate = new Date(now);
      roundedDate.setHours(hours);
      roundedDate.setMinutes(minutes); roundedDate.setSeconds(0);
      roundedDate.setMilliseconds(0);
      const formattedTime = roundedDate.toTimeString().split(' ')[0];
      const times = convertTo12HourFormat(formattedTime);
      const suffix = roundedDate.getHours() >= 12 ? 'PM' : 'AM';
      const finalTime = `${times} ${suffix}`;

      return { ...prev, scheduled_time: finalTime };
    });
  }, []);

  const setNewContact = item => {
    setcustomerAllContactsList(contactList => [item, ...contactList]);
  };

  const aiFunction = async () => {

    try {
      setaiLoading(true); // Show loader before API call

      const safeCall = async (val) => {
        if (typeof val === 'string' && val.trim()) {
          const response = await getAiNotesApiHandler(val);
          return response;
        }
        return Promise.resolve("");
      };

      const [
        aiWorkOrderName,
        workComment,
        billComment,
        aiDescription
      ] = await Promise.all([
        safeCall(workOrderData?.name),
        safeCall(workOrderData?.work_comment),
        safeCall(workOrderData?.bill_comment),
        safeCall(workOrderData?.description),
      ]);
      setWorkOrderData(prev => ({
        ...prev,
        name: aiWorkOrderName,
        work_comment: workComment,
        bill_comment: billComment,
        description: aiDescription
      }));
    } catch (errorMessage) {
      Alert.alert('AI Error', JSON.stringify(errorMessage));
    } finally {
      setaiLoading(false); // Hide loader after response/error
    }
  };

  const woValidationFun = () => {
    ValidationsFun();
  };

  const WoExpandedFun = () => {
    setInfoViewExpanded(!InfoViewExpanded);
  };

  const datePickerFun = React.useCallback(() => {
    handleDatePickerModal();
  }, [handleDatePickerModal]);
  const dropdownErrorModalScroll = (fieldRef) => {
    setTimeout(() => {
      if (fieldRef && scrollRef.current && typeof fieldRef?.measureLayout === 'function') {
        fieldRef.measureLayout(scrollRef.current, (_, y,) => scrollRef.current.scrollTo({ y, animated: true }));
      }
    }, 300)
  }

  const handleErrorPress = errorFieldName => {
    HandleCloseErrorModal();
    if (errorFieldName === "Work Order Type") {
      dropdownErrorModalScroll(dropdownRefs?.workOrderType.current)
    }
    else if (errorFieldName === "Status") {
      dropdownErrorModalScroll(dropdownRefs?.status.current)
    }
    else if (errorFieldName === "Call Type") {
      dropdownErrorModalScroll(dropdownRefs?.callType.current)
    }
    else if (errorFieldName === "Country") {
      dropdownErrorModalScroll(dropdownRefs?.country.current)
    }
    else if (errorFieldName === "State") {
      dropdownErrorModalScroll(dropdownRefs?.state.current)
    }
    else if (errorFieldName === "City") {
      dropdownErrorModalScroll(dropdownRefs?.city.current)
    }
    else if (errorFieldName === "Zip") {
      dropdownErrorModalScroll(dropdownRefs?.zipCode.current)
    }
    else if (errorFieldName.includes("extra_field_")) {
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

  const handleBackButtonModal = () => {
    if (spinnerSave) {
      return; // 👈 stop navigation if saving
    }
    if (dataChanged) {
      setVisible(true);
    } else if (route?.params?.from_screen === WORK_ORDER_DETAILS) {
      navigateToWoDetails();
    } else {
      navigation.goBack();
    }
  };

  const handleDiscardButton = () => {
    setVisible(false);
    if (route?.params?.from_screen === WORK_ORDER_DETAILS) {
      navigateToWoDetails();
    } else {
      navigation.goBack();
    }
  };

  const navigateToWoDetails = () => {
    SubNavigation({
      to: TOP_TABS_NAVIGATION,
      screen: Strings.DETAILS,
      params: {
        sono: route?.params?.sono,
        interfacenumber:
          route?.params?.interfacenumber,
        custNo: route?.params?.custNo,
        customerName: route?.params?.customerName,
        customerDesc: route?.params?.customerDesc || '',
        cookies: route?.params?.cookies || '',
        woName: route?.params?.woName || '',
        assignmentId: route?.params?.assignmentId || route?.params?.woObject?.assignmentId,
      },
      navigation: navigation,
    });
  };

  const getSelectedFieldDate = () =>
    resolveSelectedFieldDate(getAddFields, selectedAddFieldDate);

  const handleBgColorForDropDown = isTrue => {
    setBgColorHandle(isTrue);
  };

  const handleDropdownOpen = (label, ref) => {
    // 🚫 DO NOTHING ON CLOSE
    if (!label || !ref?.current) {
      // scrollToOriginal();
      // setOpenAboveMap(prev => ({ ...prev, [label]: false }));
      return;
    }

    ref.current.measureInWindow?.((x, y, width, height) => {
      // const screenHeight = Dimensions.get('window').height;
      const spaceBelow = DimensionsHeight - (y + height); // space below input
      const shouldOpenAbove = spaceBelow < 10; // threshold

      setOpenAboveMap(prev => ({ ...prev, [label]: false }));

      // Now scroll to input
      false ? setDropdownScrollDisable(true) : scrollToTarget(ref);
    });
  };

  const handleAdditDropdownOpen = (label, ref) => {
    if (!label || !ref) {
      // scrollToOriginal();
      setOpenAboveMap(prev => ({ ...prev, [label]: false }));
      return;
    }
    // const shouldOpenAbove = true; // spaceAbove > spaceBelow;
    // setOpenAboveMap(prev => ({ ...prev, [label]: shouldOpenAbove }));
    setDropdownScrollDisable(true)
    ref?.measureInWindow?.((x, y, width, height) => {
      //   // const screenHeight = Dimensions.get('window').height;
      const spaceAbove = y;
      const spaceBelow = DimensionsHeight - (y + height); // space below input
      const shouldOpenAbove = spaceAbove > spaceBelow;
      setHeightHandlerValues({ spaceAbove, spaceBelow });
      setOpenAboveMap(prev => ({ ...prev, [label]: false }));

      //   // Now scroll to input
      //   shouldOpenAbove ? setDropdownScrollDisable(true) : 
      scrollToTargetForAddlitonalDropdown(ref);
    });
  };

  const scrollToOriginal = () => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const scrollToTarget = ref => {
    if (!ref?.current || !scrollRef?.current) return;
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

  const getCountryFromSponsor = async () => {
    try {
      const DivisionCountryPlace = useLoginDetailsStore.getState()?.[Strings.SPONSOR_COUNTRY];
      const countryObj = countryArry?.find(item => item?.country_name === DivisionCountryPlace);
      const StatesListByCountryId = await getStatesAync(countryObj?.country_id);
      const insertStatesObj = { tableName: 'state', objects: StatesListByCountryId };
      await insertOrReplaceBulkObjects(insertStatesObj);
      setStateArry(StatesListByCountryId);
      setvalidationErrors(prev => ({
        ...prev,
        country_Err: false,
      }));
      return '';
    } catch (err) { }
  }

  const fetchPreferences = React.useCallback(async () => {
    try {
      const original_fields = [];
      const additional_fields = []

      for (const pref of workorderPreferences) {
        if (pref?.additional) {
          additional_fields.push({
            ...pref,
            value: pref.default_value ?? '',
          });
        } else {
          if (pref.master_field === 'customer_name' && pref.default_value) {
            try {
              const defaultCustomer = JSON.parse(pref?.default_value);
              setCustomerDefaultValue(defaultCustomer);
              setcustomerName(defaultCustomer?.name);
              setCustomerId(defaultCustomer?.customer_id);
              if(defaultCustomer?.contact_id){
                const primaryContact = await getDbContactdata(defaultCustomer?.contact_id);
                if(primaryContact[0]){
                  const formattedPhone = await fetchFormattedPhone(primaryContact[0]);
                  setcustomerContact({ ...primaryContact[0], telephone: formattedPhone });
                  setWorkOrderData(prev => ({
                    ...prev,
                    contact_id: defaultCustomer?.contact_id,
                  }));
                  setiscontactEmpty(false);
                }
              }
              await applyCustomerWorkOrderContacts(defaultCustomer?.customer_id);
            } catch (e) {
              console.warn('Failed to parse default_value for customer_name:', e);
            }
          }
          original_fields.push(pref);
        }
      }

      setShowHideWoFields(original_fields);

      const getValue = field =>
        original_fields?.find(i => i?.master_field === field)?.default_value ||
        '';
      const woTypeValue = getValue(ORIGINALWOMASTERFIELDS.WOTYPE);
      const statusValue = getValue(ORIGINALWOMASTERFIELDS.WOSTATUS);
      const callTypeValue = getValue(ORIGINALWOMASTERFIELDS.CALLTYPECODE);
      const reasonTypeValue = getValue("reason");
      const woTypeObj =
        getWoType?.find(
          it =>
            it?.work_order_type_code?.toString().trim().toLowerCase() ===
            woTypeValue?.toString().trim().toLowerCase(),
        ) ?? {};

      const statusObj =
        statusType?.find(
          it =>
            it?.status?.toString().trim().toLowerCase() ===
            statusValue?.toString().trim().toLowerCase(),
        ) ?? {};

      const callTypeobj =
        woCallType?.find(
          it =>
            it?.call_type_code?.toString().trim().toLowerCase() ===
            callTypeValue?.toString().trim().toLowerCase(),
        ) ?? {};

      const reasonTypeobj =
        woReasonType?.find(
          it =>
            it?.request_code?.toLowerCase() === reasonTypeValue?.toLowerCase(),
        ) ?? {};

      if (creationType !== creationTypes.DUPLICATE) {
        setWorkOrderTypeObj(woTypeObj);
        setStatusTypeObj(statusObj);
        setCallTypeObj(callTypeobj);
        Object.keys(reasonTypeobj).length > 0 && setReasonTypeObj([reasonTypeobj])
        const defaultScheduledPref = getValue(ORIGINALWOMASTERFIELDS.WODATE);
        const defaultSheduledTimePref = getValue(ORIGINALWOMASTERFIELDS.WOTIME);
        const countryValue = await getCountryFromSponsor();
        setWorkOrderData(prev => ({
          ...prev,
          address: getValue(ORIGINALWOMASTERFIELDS.ADDRESS),
          city: getValue(ORIGINALWOMASTERFIELDS.CUSTOMERCITY),
          state: getValue(ORIGINALWOMASTERFIELDS.CUSTOMERSTATE),
          country: countryValue,
          zip_code: getValue(ORIGINALWOMASTERFIELDS.CUSTOMERZIPCODE),
          name:
            getValue(ORIGINALWOMASTERFIELDS.WORKORDERNAME) ||
            createworkorderUI_keys.Work_Order,
          reason: reasonTypeobj?.request_code || '',
          description: getValue(ORIGINALWOMASTERFIELDS.WODESCRIPTION),
          work_comment: getValue(ORIGINALWOMASTERFIELDS.WOCOMMENT),
          bill_comment: getValue(ORIGINALWOMASTERFIELDS.BILLCOMMENT),
          email_id: getValue(ORIGINALWOMASTERFIELDS.EMAIL),
          scheduled:
            resolveScheduledDate(defaultScheduledPref) || scheduledDateFun(),
          scheduled_time:
            resolveScheduledTime(defaultSheduledTimePref) || scheduledTimeFun(),
          work_order_type: woTypeObj?.work_order_type_code || '',
          call_type_code: callTypeobj?.call_type_code || '',
          status: statusObj?.status || '',
        }));
      }
      if (creationType !== creationTypes.DUPLICATE) {
        setgetAddFields(additional_fields);

        setWorkOrderData(prev => ({
          ...prev,
          work_order_additional_fields: additional_fields,
        }));
      }
    } catch (err) {
      console.error('Error while fetching preferences:', err);
    }
  }, [getWoType, statusType, woCallType,woReasonType]);

  React.useEffect(() => {
    setCreationType(route?.params?.creation_type);
    if (route?.params?.type === 'Add' || creationType === creationTypes.DUPLICATE) {
      fetchPreferences();
    }
  }, [route?.params?.type, fetchPreferences]);

  const isEditingExistingWorkOrder = route?.params?.type === 'Edit' && creationType !== creationTypes.DUPLICATE;

  // Role checks only apply when editing an existing WO - Add/Duplicate is ungated
  // here since equipment.list.create-style permissions gate whether the user can
  // create a WO at all, not individual fields on that create form.
  // These only change when the permissions store (re)hydrates, not on every
  // render, so recomputing is tied to that readiness flag instead of running
  // on every keystroke.
  const rolePermissionsReady = useRolePermissionsReady();
  // getField*PermissionsByMasterField() read the permissions store via
  // getState() rather than a reactive selector, so eslint can't see that they
  // depend on it - rolePermissionsReady is the deliberate invalidation signal.
  const fieldViewPermissionsByMasterField = useMemo(
    () => getFieldViewPermissionsByMasterField(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rolePermissionsReady],
  );
  const fieldEditPermissionsByMasterField = useMemo(
    () => getFieldEditPermissionsByMasterField(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rolePermissionsReady],
  );

  const isWoAddressFieldRoleVisible = useMemo(
    () => getWoAddressFieldViewPermission(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rolePermissionsReady],
  );
  const isWoAddressFieldRoleEditable = useMemo(
    () => getWoAddressFieldEditPermission(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rolePermissionsReady],
  );

  const isFieldVisible = fieldName =>
    isFieldVisibleUtil(fieldName, {
      showHideWoFields,
      isAddOrDuplicate,
      isEditingExistingWorkOrder,
      fieldViewPermissionsByMasterField,
      isWoAddressFieldRoleVisible,
    });

  const getFieldCharLength = React.useCallback(
    (fieldName, defaultLength) =>
      getFieldCharLengthUtil(fieldName, defaultLength, showHideWoFields),
    [showHideWoFields],
  );

  const handleDisabledField = fieldName =>
    handleDisabledFieldUtil(fieldName, {
      showHideWoFields,
      isEditingExistingWorkOrder,
      isWoAddressFieldRoleEditable,
      fieldEditPermissionsByMasterField,
    });
  const isCustNameFieldVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.CUSTOMERNAME,
  );
  const isWoNameFieldVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.WORKORDERNAME,
  );
  const isAddressFieldVisible = isFieldVisible(ORIGINALWOMASTERFIELDS.ADDRESS);
  const isWoDateFieldVisible = isFieldVisible(ORIGINALWOMASTERFIELDS.WODATE);
  const isTimeFieldVisible = isFieldVisible(ORIGINALWOMASTERFIELDS.WOTIME);
  const isWoTypeFieldVisible = isFieldVisible(ORIGINALWOMASTERFIELDS.WOTYPE);
  const isStatusFieldVisible = isFieldVisible(ORIGINALWOMASTERFIELDS.WOSTATUS);
  const isCallTypeFieldVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.CALLTYPECODE,
  );
  const isReasonFieldVisible = isFieldVisible(ORIGINALWOMASTERFIELDS.WOREASON);
  const isDescriptionFieldVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.WODESCRIPTION,
  );
  const isTechniciansFieldVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.WOTECHNICIAN,
  );
  const isContactFieldVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.CONTACT,
  );
  const isEmailFieldVisible = isFieldVisible(ORIGINALWOMASTERFIELDS.EMAIL);
  //WorkorderComment
  const isworkCommentFieldVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.WOCOMMENT
  );
  //Billcomment
  const isbillCommentFieldVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.BILLCOMMENT,
  );

  const dateIcon = React.useCallback(() => {
    return (
      <CalendarIcon
        width={theme.iconSize.sm}
        height={theme.iconSize.sm}
      />
    )
  }, []);

  const timeIcon = React.useCallback(() => {
    return (
      <Icon
        name={'time'}
        size={theme.iconSize.px15}
        color={'gray'}
      />
    )
  }, []);

  const commentFieldsConfig = useMemo(
    () =>
      getCommentFieldsConfig({
        route,
        customername,
        showHideWoFields,
        workOrderDataRef,
        activeDropdownId,
        isCustNameFieldVisible,
        isWoDateFieldVisible,
        isTimeFieldVisible,
        isWoNameFieldVisible,
        isEmailFieldVisible,
        isDescriptionFieldVisible,
        isworkCommentFieldVisible,
        isbillCommentFieldVisible,
        handlePressAllCustomers,
        datePickerFun,
        scheduledDateFun,
        convertToDateFormat,
        dateIcon: () => dateIcon(),
        timeIcon: () => timeIcon(),
        convertTo12HourFormat,
        scheduledTimeFun,
        handleTimePickerModal,
      }),
    [
      route,
      customername,
      showHideWoFields,
      activeDropdownId,
      isCustNameFieldVisible,
      isWoDateFieldVisible,
      isTimeFieldVisible,
      isWoNameFieldVisible,
      isEmailFieldVisible,
      isDescriptionFieldVisible,
      isworkCommentFieldVisible,
      isbillCommentFieldVisible,
      handlePressAllCustomers,
      datePickerFun,
      scheduledDateFun,
      dateIcon,
      timeIcon,
      scheduledTimeFun,
      handleTimePickerModal,
    ],
  );

  const dropdownFieldsConfig = useMemo(
    () =>
      getDropdownFieldsConfig({
        dropdownRefs,
        getWoType,
        formatWoType,
        WorkOrderTypeObj,
        setWorkOrderTypeObj,
        setWorkOrderData,
        setvalidationErrors,
        setdataChanged,
        statusType,
        StatusTypeObj,
        setStatusTypeObj,
        woCallType,
        CallTypeObj,
        formatCallType,
        setCallTypeObj,
        isWoTypeFieldVisible,
        isStatusFieldVisible,
        isCallTypeFieldVisible,
        getFieldCharLength,
      }),
    [
      dropdownRefs,
      getWoType,
      WorkOrderTypeObj,
      setWorkOrderTypeObj,
      setWorkOrderData,
      setvalidationErrors,
      setdataChanged,
      statusType,
      StatusTypeObj,
      setStatusTypeObj,
      woCallType,
      CallTypeObj,
      setCallTypeObj,
      isWoTypeFieldVisible,
      isStatusFieldVisible,
      isCallTypeFieldVisible,
      getFieldCharLength,
    ],
  );

  const getFieldLabel = (fieldName, defaultLabel) =>
    getFieldLabelUtil(fieldName, defaultLabel, showHideWoFields);

  const getFormattedFieldLabel = (fieldName, defaultLabel) =>
    getFieldLabel(fieldName, defaultLabel)
      ?.replace(/_/g, ' ')
      ?.replace(/\b\w/g, c => c.toUpperCase());

  const isFieldRequired = fieldName =>
    isFieldRequiredUtil(fieldName, showHideWoFields);

  const renderCommentField = cfg => {
    if (!cfg) return null;
    const fieldLabel = getFormattedFieldLabel(cfg.masterField, cfg.defaultLabel);
    const fieldElement = (
      <CustomTextInputField
        onLayout={event => {
          fieldRefs.current[
            getFieldLabel(cfg.masterField, cfg.defaultLabel)
          ] = event.nativeEvent.layout;
        }}
        testID={cfg.testID}
        accessible={true}
        accessibilityLabel={cfg.testID}
        placeholder={
          cfg.fieldType
            ? `Please enter ${fieldLabel}.`
            : cfg.placeholder
        }
        keyboardType={FIELD_TYPE_CONFIG[cfg.fieldType]?.keyboardType}
        value={
          cfg.getValue
            ? cfg.getValue()
            : String(workOrderData?.[cfg.dataKey])
        }
        editable={cfg.editable ?? !Boolean(activeDropdownId)}
        maxLength={
          cfg.noMaxLength
            ? undefined
            : getFieldCharLength(cfg.masterField, cfg.maxLength ?? 8000)
        }
        showCounter={cfg.showCounter ?? true}
        label={fieldLabel}
        required={isFieldRequired(cfg.masterField)}
        errorBorder={validationErrors[cfg.errorKey]}
        onChangeText={
          cfg.dataKey
            ? text => handleFieldChange(cfg.dataKey, text, cfg.errorKey)
            : undefined
        }
        preferancesVisibilty={cfg.isVisible}
        isDisabled={handleDisabledField(cfg.masterField) || Boolean(cfg.extraDisabled)}
        rightIconRequire={cfg.rightIconRequire}
        LogoComponent={cfg.LogoComponent}
      />
    );

    if (!cfg.onPress) {
      return <React.Fragment key={cfg.masterField}>{fieldElement}</React.Fragment>;
    }

    return (
      <Pressable
        key={cfg.masterField}
        onPress={cfg.onPress}
        disabled={cfg.pressableDisabled}
        testID={cfg.pressableTestID}
        accessible={cfg.pressableTestID ? true : undefined}
        accessibilityLabel={cfg.pressableTestID}>
        {cfg.wrapWithPointerEventsNone ? (
          <View pointerEvents="none">{fieldElement}</View>
        ) : (
          fieldElement
        )}
      </Pressable>
    );
  };

  const renderDropdownField = cfg => {
    if (!cfg) return null;
    return (
      <CustomSearchDropdown
        key={cfg.key}
        isLabelRequired={true}
        ref={cfg.ref}
        data={cfg.data}
        dropDownLabel={getFieldLabel(
          cfg.masterField,
          cfg.defaultLabel,
        )}
        dropDownDescription={cfg.dropDownDescription}
        dropdownIdLabel={cfg.dropdownIdLabel}
        dropdownNameLabel={cfg.dropdownNameLabel}
        isHighlight={validationErrors[cfg.errorKey]}
        isRequired={isFieldRequired(cfg.masterField)}
        value={cfg.value}
        placeholder={rt(cfg.placeholder)}
        activeDropdownId={activeDropdownId}
        setActiveDropdownId={setActiveDropdownId}
        openAbove={openAboveMap[cfg.openAboveKey]}
        onDropDownActive={label => {
          handleBgColorForDropDown(label);
          if (!label) {
            setDropdownScrollDisable(Boolean(label));
          }
          handleDropdownOpen(label, cfg.ref);
        }}
        onItemSelect={cfg.onItemSelect}
        pointerEvents={Boolean(activeDropdownId)}
        dropdownMargin={8}
        isDisabled={handleDisabledField(cfg.masterField)}
        preferancesVisibilty={cfg.isVisible}
        maxLength={cfg.maxLength}
      />
    );
  };

  const getCommentField = masterField =>
    commentFieldsConfig.find(cfg => cfg.masterField === masterField);

  const getDropdownField = key =>
    dropdownFieldsConfig.find(cfg => cfg.key === key);
  const filteredAdditionalFields = getFilteredAdditionalFieldsUtil(getAddFields, { route, creationType, creationTypes });

  const handleDisabledAdditionalField = item =>
    isAdditionalFieldDisabledUtil(item, { route, creationType, creationTypes });

  const iconSizeValue = 22;
  const zIndexHandler = (id) => activeDropdownId === id ? 999 : 0

  const showNoteWarning = message => {
    setNoteWarningMessage(message);
    setNoteFormatWarning(true);
  };

  const handleFieldChange = (field, text, resetErrorField = null) => {
    let formattedText = text;
    formattedText = formattedText.replace(/^\s+/, '');
    formattedText = formattedText.replace(/\s{2,}$/, ' ');

    if (NOTE_COMMENT_FIELDS.includes(field)) {
      const previousValue = workOrderData[field] || '';
      if (
        hasInvalidWoColumnNoteFormatChange(
          { [field]: previousValue },
          { [field]: formattedText },
        )
      ) {
        showNoteWarning(NOTE_STRUCTURE_WARNING);
        return; // reject the keystroke — keep the previous value
      }
    }

    setWorkOrderData(prev => ({
      ...prev,
      [field]: formattedText,
    }));
    if (resetErrorField) {
      setvalidationErrors(prev => ({
        ...prev,
        [resetErrorField]: false,
      }));
    }
    setdataChanged(true);
  };

  const handleContactDeleteModal = () => {
    setContactDeleteModal(!contactDeleteModal);
  }

  const deletePrimaryContact = () => {
    const removedId = String(customerContact?.contact_id);
    setcustomerContact('');
    setWorkOrderData({ ...workOrderData, contact_id: 0 });
    const remaining = woContacts.filter(contact => String(contact?.contact_id) !== removedId);
    setWoContacts(remaining);
    setWoContactIds(toContactIds(remaining));
    handleContactDeleteModal();
    setdataChanged(true);
  }
  const handleSyncPress = () => {
    setDataSyncModalVisible(true);
  };
  const closeSyncErrorModal = () => {
    setDataSyncModalVisible(false)
  }

  const personIcon = () => {
    return (
      <Icon
        name={'person'}
        size={theme.iconSize.px15}
        color={'black'}
        style={{}}
      />
    )
  }
  const handleMaps = async () => {
    if (isEditingExistingWorkOrder && !isWoAddressFieldRoleEditable) return;
    const location = await openMapsWithPriority({
      workOrderData,
      customerDefaultValue,
    });

    if (location) {
      setMapLocation(location);
      setMapModalVisible(true);
    }
  };

  const handleMapSave = ({ city, state, zip, address, country }) => {
    setWorkOrderData(prev => ({
      ...prev,
      city: city || '',
      state: state || '',
      zip_code: zip || '',
      address: address || '',
      country: country || '',
    }));
    const matchedCountry = country
      ? countryArry?.find(c => c.country_name?.toLowerCase() === country.toLowerCase())
      : null;
    setCountryTypeObj(matchedCountry || {});
    setStateTypeObj({});
    setvalidationErrors(prev => ({
      ...prev,
      city_Err: false,
      state_Err: false,
      zip_code_Err: false,
      address_Err: false,
      country_Err: false,
    }));
    setdataChanged(true);
    setMapModalVisible(false);
  };

  const locationIcon = () => {
    return (
      <Pressable
        testID={work_order_test_ids.create_work_order_address_icon}
        accessible={true}
        accessibilityLabel={work_order_test_ids.create_work_order_address_icon}
        onPress={handleMaps}
        hitSlop={{
          top: 12,
          bottom: 12,
          left: 12,
          right: 12,
        }}>
        <LocationIcon
          width={theme.iconSize.sm}
          height={theme.iconSize.sm}
        />
      </Pressable>
    );
  };

  const renderAdditionalField = (item, index) => {
    const isDisabled = handleDisabledAdditionalField(item);
    const isBrowse =
      item?.additional === true &&
      item?.name &&
      (item?.control_type === 'Browse' || Number(item?.browse) > 0);

    const hasError = dynamicFieldErrors[item?.field_id];

    const isDate =
      item?.additional === true &&
      item?.name &&
      item?.control_type === 'Date';

    const { placeholder, keyboardType, multiline } =
      getAdditionalFieldDisplayConfig(item?.control_type);

    const renderBrowse = () => (
      <BrowseDropdownTemp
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
        onChangeTextUpdate={handleChangeText}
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
        setdataChanged={setdataChanged}
      />
    );

    const renderTextInput = () => (
      <CustomTextInputField
        testID={work_order_test_ids.create_work_order_additional_field_input(item?.field_id)}
        placeholder={placeholder}
        value={item?.value}
        editable={!Boolean(activeDropdownId)}
        label={item?.name}
        required={item?.required}
        errorBorder={hasError}
        onChangeText={text => handleChangeText(text, item)}
        multiline={multiline}
        keyboardType={keyboardType}
        isDisabled={isDisabled}
        maxLength={item?.characterlength ? Number(item.characterlength) : 100}
      />
    );

    const renderDate = () => (
      <Pressable
        testID={work_order_test_ids.add_fields_work_order_date}
        accessible={true}
        accessibilityLabel={work_order_test_ids.add_fields_work_order_date}
        onPress={() =>
          showDatePicker(index, item.field_id, item)
        }
        disabled={Boolean(activeDropdownId)}
      >
        <CustomTextInputField
          placeholder="Select Date"
          value={formatViewDate(item?.value)}
          editable={false}
          label={item?.name}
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
        key={index}
        ref={ref => {
          fieldRefs.current[item?.name] = ref;
        }}
        style={[
          Platform.OS === 'ios' && {
            zIndex: item?.name === activeDropdownId ? 999 : 0,
          },
        ]}
        pointerEvents={isDisabled ? 'none' : 'auto'}
      >
        {isDate
          ? renderDate()
          : isBrowse
            ? renderBrowse()
            : renderTextInput()}
      </View>
    );
  };

  return (
    <>
      {mapModalVisible && (
        <MapModal
          visible={mapModalVisible}
          location={mapLocation}
          onMapSave={handleMapSave}
          onClose={() => setMapModalVisible(false)}
        />
      )}
      <View
        style={{
          flex: 1,
          backgroundColor: bgColorHandle ? 'rgba(0,0,0,.2)' : '#fff',
        }}
        pointerEvents={spinnerSave ? 'none' : 'auto'}
      >
        <View style={CreateWoUiStyles.mainView}>
          <Pressable
            testID={work_order_test_ids.create_work_order_back_arrow}
            accessible={true}
            accessibilityLabel={work_order_test_ids.create_work_order_back_arrow}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            onPress={handleBackButtonModal}
            disabled={Boolean(activeDropdownId) || spinnerSave}>
            <View
              style={[
                CreateWoUiStyles.emailIcon,
                { opacity: spinnerSave ? 0.1 : 1 },
              ]}>
              <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
            </View>

          </Pressable>
          {!isConnected && <View ref={syncTourRef} collapsable={false}><CommonSyncIcon
            SyncErrorMsgModal={handleSyncPress}
          /></View>}
          <View style={CreateWoUiStyles.woNumView}>
            <Pressable
              ref={titleTourRef}
              testID={work_order_test_ids.work_order_name_on_header}
              accessible={true}
              accessibilityLabel={work_order_test_ids.work_order_name_on_header}
              onPress={() => expandAllWoSectionsHandle()}
              disabled={Boolean(activeDropdownId)}
              style={{ alignSelf: 'stretch', alignItems: 'center' }}
            >
              {isAddOrDuplicate ? (
                <Text style={CreateWoUiStyles.woText(fontSize)} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>{rt(title)}</Text>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%', justifyContent: 'center' }}>
                  <Text style={[CreateWoUiStyles.woText(fontSize), { flexShrink: 1, width: undefined, textAlign: 'right' }]} numberOfLines={1}>{woDisplayName}</Text>
                  <Text style={[CreateWoUiStyles.woText(fontSize), { flexShrink: 0, width: undefined, textAlign: 'left' }]}> {woNumber}</Text>
                </View>
              )}
            </Pressable>
          </View>

          <View ref={aiTourRef} collapsable={false} style={CreateWoUiStyles.moleculeIcon}>
            <AiEnableDisableHandler
              isConnected={isConnected}
              aiLoading={aiLoading}
              aiHandler={aiFunction}
              iconSizeValue={22} // optional
              showCloseButton={false}
            />
          </View>

          <View ref={saveTourRef} collapsable={false} style={CreateWoUiStyles.savebtn}>
            {!spinnerSave ? (
              <Pressable
                testID={work_order_test_ids.create_work_order_save}
                accessible={true}
                accessibilityLabel={work_order_test_ids.create_work_order_save}
                onPress={woValidationFun}
                disabled={Boolean(activeDropdownId)}>
                <SaveIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
              </Pressable>
            ) : (
              <WorkflowSaveLoader />
            )}
          </View>
        </View>

        <View style={CreateWoUiStyles.verticalLine} />
        <KeyboardAwareScrollView
          keyboardShouldPersistTaps={'handled'}
          enableOnAndroid={true}
          extraHeight={150}
          scrollEnabled={!dropdownScrollDisable}
          style={CreateWoUiStyles.scrollTopView}
          nestedScrollEnabled={!dropdownScrollDisable}
          onScroll={handleTourScroll}
          ref={scrollRef}>
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}
            accessible={false}>
            <View style={styles.marginParentView}>
              <Pressable
                ref={infoTourRef}
                testID={work_order_test_ids.create_work_order_info_toggle}
                accessible={true}
                accessibilityLabel={work_order_test_ids.create_work_order_info_toggle}
                onPress={WoExpandedFun}
                disabled={Boolean(activeDropdownId)}>
                <View style={CreateWoUiStyles.InfoView}>
                  <View>
                    <ListIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />
                  </View>
                  <Text style={CreateWoUiStyles.InfoText(fontSize)}>
                    {createworkorderUI_keys.Info}
                  </Text>
                </View>
              </Pressable>
              {InfoViewExpanded === true && (
                <View
                  style={[
                    Platform.OS === 'ios' && {
                      zIndex: dropdownZIndex ? 0 : 999,
                    },
                  ]}>
                  {/* Customer Name, Work Order Name, Work Order Type, Email */}
                  {renderCommentField(getCommentField(ORIGINALWOMASTERFIELDS.CUSTOMERNAME))}
                  {renderCommentField(getCommentField(ORIGINALWOMASTERFIELDS.WORKORDERNAME))}
                  {renderDropdownField(getDropdownField('workOrderType'))}
                  {renderCommentField(getCommentField(ORIGINALWOMASTERFIELDS.EMAIL))}

                  {/* address View */}
                  <Pressable
                    ref={addressTourRef}
                    testID={work_order_test_ids.create_work_order_address_input}
                    accessible={true}
                    accessibilityLabel={work_order_test_ids.create_work_order_address_input}
                    onPress={handleMaps}
                    disabled={Boolean(activeDropdownId) || !isAddressFieldVisible || (isEditingExistingWorkOrder && !isWoAddressFieldRoleEditable)}>

                    <CustomTextInputField
                      onLayout={event => {
                        fieldRefs.current[
                          getFieldLabel(
                            ORIGINALWOMASTERFIELDS.ADDRESS,
                            createworkorderUI_keys.Address,
                          )
                        ] = event.nativeEvent.layout;
                      }}
                      placeholder={createworkorderUI_keys.Address_Placeholder}
                      value={[
                        workOrderData.address || customerDefaultValue?.address,
                        CityTypeObj?.city_name || workOrderData?.city || customerDefaultValue?.city,
                        StateTypeObj?.state_name || workOrderData?.state || customerDefaultValue?.state,
                        (CityTypeObj?.zip_code || workOrderData?.zip_code || customerDefaultValue?.zip_code)?.toString(),
                        CountryTypeObj?.country_name || workOrderData?.country || customerDefaultValue?.country,
                      ].filter(Boolean).join(', ')
                      }
                      editable={false}
                      label={
                        getFieldLabel(
                          ORIGINALWOMASTERFIELDS.ADDRESS,
                          createworkorderUI_keys.Address,
                        )
                      }
                      required={isFieldRequired(
                        ORIGINALWOMASTERFIELDS.ADDRESS
                      )}
                      errorBorder={validationErrors.address_Err}
                      onChangeText={text => handleFieldChange('address', text, 'address_Err')}
                      preferancesVisibilty={isAddressFieldVisible}
                      isDisabled={handleDisabledField(ORIGINALWOMASTERFIELDS.ADDRESS)}
                      LogoComponent={locationIcon}
                      rightIconRequire={true}

                    />
                  </Pressable>

                  {/* Status, Call Type */}
                  {renderDropdownField(getDropdownField('status'))}
                  {renderDropdownField(getDropdownField('callType'))}

                  {/* Date, Time */}
                  {renderCommentField(getCommentField(ORIGINALWOMASTERFIELDS.WODATE))}
                  {renderCommentField(getCommentField(ORIGINALWOMASTERFIELDS.WOTIME))}

                  {/* {reason view} */}
                  <View
                    style={{
                      zIndex: zIndexHandler(getFieldLabel(
                        ORIGINALWOMASTERFIELDS.WOREASON,
                        createworkorderUI_keys.Reason,
                      ))
                    }}
                    onLayout={event => {
                      fieldRefs.current[
                        getFieldLabel(
                          ORIGINALWOMASTERFIELDS.WOREASON,
                          createworkorderUI_keys.Reason,
                        )
                      ] = event.nativeEvent.layout;
                    }}>
                    <MultiSelectDropDown
                      isLabelRequired={true}
                      ref={dropdownRefs.reason}
                      data={woReasonType}
                      dropDownLabel={getFieldLabel(
                        ORIGINALWOMASTERFIELDS.WOREASON,
                        createworkorderUI_keys.Reason,
                      )}
                      dropDownDescription={ORIGINALWOMASTERFIELDS.WOREASON}
                      dropdownIdLabel={'request_code'}
                      dropdownNameLabel={
                        'request_code'
                        // ORIGINALWOMASTERFIELDS.WOREASON
                      }
                      isHighlight={validationErrors.reason_Err}
                      isRequired={isFieldRequired(
                        ORIGINALWOMASTERFIELDS.WOREASON,
                      )}
                      value={ReasonTypeObj}
                      maxLength={getFieldCharLength(ORIGINALWOMASTERFIELDS.WOREASON, 150)}
                      placeholder={'Search for reasons to display'}
                      activeDropdownId={activeDropdownId}
                      setActiveDropdownId={setActiveDropdownId}
                      openAbove={
                        openAboveMap[createworkorderUI_keys.Reason]
                      } // Pass it in
                      onDropDownActive={label => {
                        handleBgColorForDropDown(label);
                        if (!label) {
                          setDropdownScrollDisable(Boolean(label));
                        }
                        handleDropdownOpen(
                          label,
                          dropdownRefs.reason,
                        );
                      }}
                      onItemSelect={selectedItems => {
                        setReasonTypeObj(selectedItems);
                        // Convert selected items to comma-separated codes
                        const selectedCodes = selectedItems
                          .map(i => i.request_code)
                          .join(', ');
                        setWorkOrderData(prev => ({
                          ...prev,
                          reason: selectedCodes, // store as comma-separated string
                        }));
                        setvalidationErrors({
                          ...validationErrors,
                          reason_Err: false,
                        });
                        setdataChanged(true);
                      }}
                      pointerEvents={Boolean(activeDropdownId)}
                      dropdownMargin={8}
                      isDisabled={handleDisabledField(ORIGINALWOMASTERFIELDS.WOREASON)}
                      preferancesVisibilty={isReasonFieldVisible}
                    />
                  </View>

                  {/* Description, Work Comment, Bill Comment */}
                  {renderCommentField(getCommentField(ORIGINALWOMASTERFIELDS.WODESCRIPTION))}
                  {renderCommentField(getCommentField(ORIGINALWOMASTERFIELDS.WOCOMMENT))}
                  {renderCommentField(getCommentField(ORIGINALWOMASTERFIELDS.BILLCOMMENT))}

                  {/* technician err */}
                  <Pressable
                    ref={techniciansTourRef}
                    onPress={handleAllTechnicians}
                    disabled={Boolean(activeDropdownId) || handleDisabledField(ORIGINALWOMASTERFIELDS.WOTECHNICIAN)}
                  >
                    <CustomTextInputField
                      onLayout={event => {
                        fieldRefs.current[
                          getFieldLabel(
                            ORIGINALWOMASTERFIELDS.WOTECHNICIAN,
                            createworkorderUI_keys.Technicians,
                          )
                        ] = event.nativeEvent.layout;
                      }}
                      testID={work_order_test_ids.create_work_order_technician_input}
                      accessible={true}
                      accessibilityLabel={work_order_test_ids.create_work_order_technician_input}
                      placeholder={
                        createworkorderUI_keys.Technician_Placeholder
                      }
                      value={Technicianname || showHideWoFields?.find(
                        i => i?.master_field === ORIGINALWOMASTERFIELDS.WOTECHNICIAN,
                      )?.default_value}
                      editable={false}
                      label={
                        getFieldLabel(
                          ORIGINALWOMASTERFIELDS.WOTECHNICIAN,
                          createworkorderUI_keys.Technicians,
                        )
                      }
                      required={isFieldRequired(
                        ORIGINALWOMASTERFIELDS.WOTECHNICIAN,
                      )}
                      errorBorder={validationErrors.technician_Err}
                      // onChangeText={handleEquipmentLocationChange}
                      preferancesVisibilty={isTechniciansFieldVisible}
                      isDisabled={handleDisabledField(ORIGINALWOMASTERFIELDS.WOTECHNICIAN)}
                      rightIconRequire={true}
                      LogoComponent={personIcon}
                    />
                  </Pressable>

                  <View style={CreateWoUiStyles.bottomView} />
                </View>
              )}

              {isContactFieldVisible && (
                <>
                  <View
                    onLayout={event => {
                      fieldRefs.current[workorderErrorModal.CONTACT] =
                        event.nativeEvent.layout;
                    }}>
                    <View ref={contactsTourRef} collapsable={false} style={CreateWoUiStyles.InfoView1}>
                      <Pressable
                        testID={work_order_test_ids.create_work_order_contacts_toggle}
                        accessible={true}
                        accessibilityLabel={work_order_test_ids.create_work_order_contacts_toggle}
                        onPress={() =>
                          setContactsViewExpanded(!ContactsViewExpanded)
                        }
                        disabled={Boolean(activeDropdownId)}>
                        <View style={CreateWoUiStyles.contactSymb}>
                          <PersonsIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                          />

                          <View style={{ flexDirection: 'row' }}>
                            <Text
                              style={CreateWoUiStyles.InfoText(fontSize)}>
                              Contacts:
                            </Text>
                            {isFieldRequired(
                              ORIGINALWOMASTERFIELDS.CONTACT,
                            ) && (
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              )}
                          </View>
                        </View>
                      </Pressable>

                      {createCnctenable === true && (
                        <View style={CreateWoUiStyles?.contactPlus}>
                          {CustomerId ? (
                            <View
                              testID={work_order_test_ids.add_work_order_contact}
                              accessible={true}
                              accessibilityLabel={work_order_test_ids.add_work_order_contact}>
                              <Pressable
                                hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
                                testID={work_order_test_ids.create_work_order_accounting}
                                onPress={handleCustomerContacts}
                                disabled={Boolean(activeDropdownId)}>
                                <AddIcon
                                  width={iconSizeValue}
                                  height={iconSizeValue}
                                />
                              </Pressable>
                            </View>
                          ) : (
                            ''
                          )}
                        </View>
                      )}
                    </View>
                  </View>

                  {iscontactEmpty ? (
                    <EmptyListView
                      message={Strings.CONTACT_REQUIRED}
                    />
                  ) : (
                    ''
                  )}
                  {ContactsViewExpanded === true && (
                    <View>
                      <View style={CreateWoUiStyles.contactNameView}>
                        <View>
                          {!customerContact && woContacts.length === 0 && (
                            <EmptyListView
                              message={Strings.NO_PRIMARY_CONTACT}
                            />
                          )}
                        </View>
                      </View>
                      <View style={CreateWoUiStyles.marginView}>
                        {customerContact ? (
                          <ContactCard
                            item={{
                              ...customerContact,
                              picture:
                                storeContactsById[customerContact?.contact_id]?.picture ||
                                customerContact?.picture,
                            }}
                            size={{ avatar: 30, icon: 22, }}
                            onPressEdit={handleAllContactModal}
                            onLongPressDelete={handleContactDeleteModal}
                            navigation={navigation}
                            disabled={Boolean(activeDropdownId)}
                          />
                        ) : (
                          ''
                        )}
                        {/* The work order's other contacts (contact_list), under the primary. */}
                        {woContacts
                          ?.filter(contact => String(contact?.contact_id) !== String(customerContact?.contact_id))
                          .map(contact => (
                            <ContactCard
                              key={`wo-contact-${contact?.contact_id}`}
                              item={{
                                ...contact,
                                picture:
                                  storeContactsById[contact?.contact_id]?.picture || contact?.picture,
                              }}
                              size={{ avatar: 30, icon: 22 }}
                              onPressEdit={handleCustomerContacts}
                              navigation={navigation}
                              disabled={Boolean(activeDropdownId)}
                            />
                          ))}
                      </View>
                    </View>
                  )}
                </>
              )}

              {filteredAdditionalFields?.length > 0 && (
                <Pressable
                  ref={additionalFieldsTourRef}
                  testID={work_order_test_ids.create_work_order_additional_fields_toggle}
                  accessible={true}
                  accessibilityLabel={work_order_test_ids.create_work_order_additional_fields_toggle}
                  onPress={() =>
                    setAddFieldsExpanded(!AddFieldsExpanded)
                  }
                  disabled={Boolean(activeDropdownId)}>
                  <View style={CreateWoUiStyles.InfoView}>
                    <View>
                      <AddFieldsIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                      />
                    </View>
                    <Text style={CreateWoUiStyles.InfoText(fontSize)}>
                      {createworkorderUI_keys.Additional_Fields}:
                    </Text>
                    {isAtleastOneRequiredAdditionalField(filteredAdditionalFields) &&
                      (<View style={CreateWoUiStyles.MarginProp}>
                        <Text style={CreateWoUiStyles.StarMandate}>
                          *
                        </Text>
                      </View>
                      )}
                  </View>
                </Pressable>
              )}
              {AddFieldsExpanded === true && (
                <View>
                  {filteredAdditionalFields?.map((item, index) => (
                    renderAdditionalField(item, index)
                  ))}
                </View>
              )}

              <View style={{ marginTop: 30 }}></View>
            </View>
          </TouchableWithoutFeedback>

        </KeyboardAwareScrollView>
      </View>

      {isVisible && (
        <CreateWoSaveDiscardModal
          isVisible={isVisible}
          onClose={() => setVisible(false)}
          route={route}
          navigation={navigation}
          handleDiscardButton={handleDiscardButton}
        />
      )}

      {errorModal && (
        <WorkOrderErrorModal
          errorModal={errorModal}
          HandleCloseErrorModal={HandleCloseErrorModal}
          dynamicFieldErrors={dynamicFieldErrors}
          modalErrors={modalErrors}
          onErrorPress={handleErrorPress}
        />
      )}

      {noteFormatWarning && (
        <ShowMessageModal
          messageModalVisible={noteFormatWarning}
          showMessage={noteWarningMessage}
          multipleActions={false}
          primaryResponseButton={Strings.BTNPOSITIVE}
          primaryButtonIcon={CheckRing}
          handleMessageModal={() => setNoteFormatWarning(false)}
        />
      )}

      {visibleAI && (
        <AIModal
          isVisible={visibleAI}
          workOrderData={workOrderData}
          onClose={() => setVisibleAI(false)}
          onDiscard={() => setVisibleAI(false)}
          onSave={handleModalSave}
          route={route}
          navigation={navigation}
        />
      )}

      {datePickerStatus && (
        <DateTimePickerModal
          isVisible={datePickerStatus}
          mode={Strings.DATEE}
          modalPropsIOS={styles.modalPropsIOS}
          backdropStyleIOS={styles.backdropStyleIOS}
          pickerStyleIOS={styles.pickerStyleIOS}
          pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
          pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
          onConfirm={handleDateConfirm}
          date={new Date(workOrderData?.scheduled || previousDate)}
          onCancel={() => handleDatePickerModal()}
          minimumDate={new Date()}
        // onReset={() => handleDateConfirm(new Date())}
        />
      )}
      {timePickerStatus && (
        <DateTimePickerModal
          isVisible={timePickerStatus}
          key={orientation}
          mode={Strings.TIME}
          modalPropsIOS={styles.modalPropsIOS}
          backdropStyleIOS={styles.backdropStyleIOS}
          pickerStyleIOS={styles.pickerStyleIOS}
          pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
          pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
          is24Hour={false}
          date={
            workOrderData?.scheduled_time
              ? moment(workOrderData.scheduled_time, ['hh:mm A', 'hh:mm a']).toDate()
              : new Date(prevTime)
          }
          onConfirm={handleTimeConfirm}
          onCancel={() => handleTimePickerModal()}
        />
      )}

      {addfieldsDatePickerStatus && (
        <DateTimePickerModal
          isVisible={addfieldsDatePickerStatus}
          mode={Strings.DATEE}
          modalPropsIOS={styles.modalPropsIOS}
          backdropStyleIOS={styles.backdropStyleIOS}
          pickerStyleIOS={styles.pickerStyleIOS}
          pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
          pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
          minimumDate={new Date()}
          onConfirm={handleAddDateConfirm}
          onCancel={() => handleAddFieldDateModal()}
          date={getSelectedFieldDate()}
        />
      )}

      {(createContactModal || editContactModal) && (
        <CreateContactModal
          handleModalContact={() => {
            setCreateContactModal(false);
            setEditContactModal(false);
          }}
          handleModal={createContactModal || editContactModal}
          cidNo={cidNo}
          contactObj={contactObj}
          setNewContact={setcustomerContact}
          editContactModal={editContactModal}
          editData={contactObj}
          isCustomerFlow={false}
        />
      )}
      {contactDeleteModal && (<ContactDeleteModal
        isDeleteModal={contactDeleteModal}
        closeModal={handleContactDeleteModal}
        handleDeleteItem={deletePrimaryContact}
        deleteText={'Are you sure you want to remove the contact?'}
        deleteButtonText={Strings.REMOVE}
        deleteProgressButtonText={Strings.REMOVE1}
      />)}
      {DataSyncModalVisible && <DataSyncModal
        ModalVisible={closeSyncErrorModal}
        handleModal={DataSyncModalVisible}
      />}
      {/* Starts once the work order preferences (which fields show) have loaded. */}
      <Walkthrough
        tourId={CREATE_WORK_ORDER_FORM_TOUR_ID}
        steps={CREATE_WORK_ORDER_FORM_WALKTHROUGH_STEPS}
        ready={showHideWoFields?.length > 0}
      />
    </>
  );
};

export default CreateWorkOrderUi;

const styles = StyleSheet.create({
  marginParentView: { marginHorizontal: 8, },
  pickerComponentStyleIOS: (orientation) => ({ height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto', }),
  pickerContainerStyleIOS: (orientation) => ({
    flexDirection:
      orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
    justifyContent: 'center', marginTop: Platform.OS === 'ios' && orientation === Varaitions.LANDSCAPE && '10%'
  }),
  pickerStyleIOS: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdropStyleIOS: { width: 'auto', },
  modalPropsIOS: {
    supportedOrientations: ['portrait',
      'landscape'],
  },
  fieldDisable: (value) => ({
    backgroundColor: value ? Colors.gray5 : '',
  }),
})
