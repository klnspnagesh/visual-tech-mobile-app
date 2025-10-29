import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  TouchableWithoutFeedback,
  Alert,
  InteractionManager,
  useWindowDimensions,
  Platform,
  KeyboardAvoidingView,
  Keyboard,
  StyleSheet,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import CreateWoUiStyles from '../createWo/CreateWoUiStyles';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import UserAvatar from 'react-native-user-avatar';
import {
  ORIGINALWOMASTERFIELDS,
  PREFERENCES,
  TOP_TABS_NAVIGATION,
  TransactionTable_Values,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  WORK_ORDER_DETAILS,
  action,
  createworkorderUI_keys,
  getCountryCodeFromName,
  notesTagsTypes,
  workorderErrorModal,
} from '../../../../utils/constants';
import CreateWoSaveDiscardModal from '../modals/CreateWoSaveDiscardModal';
import {
  createWorkOrderasync,
  getDbContactdata,
  getWoAdditionalFieldsAync,
  getContactList,
} from '../../../../services/CreateWoService';
import { getSponsorCountry, getUserFromStorageAsync } from '../../../../services/LocalStorage';
import Strings from '../../../../utils/Strings';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import EquipmentInfoStyles from '../../../equipment/info/EquipmentInfoStyles';

import db from '../../../../sqlDatabase/SqliteMainDb';
import moment from 'moment';
import InternetConnectionCheck from '../../../../components/molecules/InternetConnectionCheck';
import { getTechnicianAync } from '../../../../services/TechnicianService';
import { getCustDeatils } from '../../../../sqlDatabase/LocalDbComponents/DbCustomer';
import { useFontSize } from '../../../../components/FontSizeContext';

import { EventRegister } from 'react-native-event-listeners';
import CreateContactModal from './CreateContactModal';
import { WorkOrderUseContext } from './CreateWorkOrderContext/WorkOrderContext';

import { WoDetailsStyles } from '../../../workorderdetails/WoDetailsStyles';
import WorkflowSaveLoader from '../../../workflow/WorkFlowModals/WorkflowSaveLoader';

import {
  alignProps,
  creationTypes,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';
import { generateUuidGlobal, generateUuiduuidv4, generateUuidV32, Uuid } from '../../../../services/Uuid';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import { HandleModeChange } from '../../../../utils/OrientationChange';

import {
  loadAllDropdownData,
  selectAllCallTypes,
  selectAllStatus,
  selectAllWorkOrderTypes,
  selectWoReasonTypes,
} from '../../../equipment/components/EquipDropDownAPI';
import AIModal from '../../../../components/AIModal/AIModal';

import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import Colors from '../../../../utils/Colors';
import BrowseDropdownTemp from '../../../../utils/BrowseDropdownTemp';
import WorkOrderErrorModal from '../modals/WorkOrderErrorModal';
import { convertToBase64, getImageUri } from '../workOrderUtils/WorkOrderUtils';
import { insertWorkflowData } from '../../../../services/WorkFlowService';
import CustomSearchDropdown from '../../../../components/CustomSearchDropdown';
import { GoogleGenAI } from '@google/genai';
import { getDynamicPreferences } from '../../../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';

import MoleculeIcon from '../../../../assets/Images/Molecule.svg';
import SaveIcon from '../../../../assets/Images/save.svg';
import ListIcon from '../../../../assets/Images/list.svg';
import PersonsIcon from '../../../../assets/Images/Persons.svg';
import AddFieldsIcon from '../../../../assets/Images/addFields.svg';
import AddIcon from '../../../../assets/Images/plus.svg';
import ChatIcon from '../../../../assets/Images/chat.svg';
import PhoneIcon from '../../../../assets/Images/phone.svg';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { disableBackButton, enableBackButton } from '../../../../utils/BackButtonHandler';
import {CreateWoDuplicate, equipmentDuplicateDetails } from '../../../../services/CustomerService';
import { handleBulkEquipmentSaveDeleteOfline } from '../../../../services/EquipmentServices';
import { getTagsByReferenceId, insertWorkorderEquipment } from '../../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import { getTransactionIdFun } from '../../../../sqlDatabase/LocalDbComponents/CommonTransaction';
import { postTagsAsync } from '../../../../services/TagService';
import MultiSelectDropDown from '../../../../components/MultiSelectDropDown';
import parsePhoneNumberFromString, { isValidPhoneNumber } from 'libphonenumber-js';
import CustomAddressField from './CustomCreateUIComponents/CustomAddressField';
import { workorderListAsync } from '../../../../services/AuthService';
import insertOrReplaceBulkObjects from '../../../../sqlDatabase/DownloadWoData';


let previousDate = new Date();

const CreateWorkOrderUi = ({ route, navigation }) => {
  const { fontSize, iconSize } = useFontSize();
  const [InfoViewExpanded, setInfoViewExpanded] = React.useState(true);
  const [ContactsViewExpanded, setContactsViewExpanded] = React.useState(true);
  const [AddFieldsExpanded, setAddFieldsExpanded] = React.useState(true);
  const [isVisible, setVisible] = React.useState(false);
  const [dataChanged, setdataChanged] = React.useState(false);
  const [getAddFields, setgetAddFields] = React.useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [getWoType, setgetWoType] = React.useState([]);
  const [statusType, setstatusType] = React.useState([]);
  const [woCallType, setwoCallType] = React.useState([]);
    const [woReasonType, setwoReasonType] =  
    React.useState([]);
  const [customername, setcustomerName] = React.useState('');
  const [customerEmail, setcustomerEmail] = React.useState('');
  const [customerPhNum, setcustomerPhNum] = React.useState('');
  const [Technicianname, setTechnicianName] = React.useState('');
  const [customerContact, setcustomerContact] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [spinnerSave, setSpinnerSave] = React.useState(false);
  const [errorModal, setErrorModal] = useState(false);
  const inputRef = React.useRef(null);
  const [createContactModal, setCreateContactModal] = useState(false);
  const [WorkOrderTypeObj, setWorkOrderTypeObj] = React.useState({});
  const [StatusTypeObj, setStatusTypeObj] = React.useState({});
  const [CallTypeObj, setCallTypeObj] = React.useState({});
  const [ReasonTypeObj, setReasonTypeObj] = React.useState({});
  const [CustomerId, setCustomerId] = React.useState(0);
  const [cidNo, setCIdNo] = React.useState(null);
  const [contactidNo, setcontactidNo] = React.useState(null);
  const [dynamicFieldErrors, setDynamicFieldErrors] = React.useState({});
  const [iscontactEmpty, setiscontactEmpty] = React.useState(false);
  const [contData, setContData] = useState([]);
  const [customerAllContactsList, setcustomerAllContactsList] =
    React.useState('');
  const [assignmentsarary, setassignmentsarary] = useState([]);
  const [defaultDropDownValues, setdefaultDropDownValues] = useState({});
  const [editContactModal, setEditContactModal] = React.useState(false);
  const [contactObj, setContactObj] = React.useState({});
  const [inputHeight, setInputHeight] = React.useState(40);
  const [selectedAddFieldDate, setSelectedAddFieldDate] = React.useState({});
  const [browseData, setbrowseData] = useState([]);
  const [createCnctenable, setCreateCnctenable] = useState(false);
  const [showHideWoFields, setShowHideWoFields] = useState([]);
  const ContextData = WorkOrderUseContext();

 
  const IsConnected = useIsConnected();
  const { saveFlagForTabRender } = useTabData();

  const orientation = HandleModeChange();

  const {width:dynamicDeviceWidth,height:DimensionsHeight} = useWindowDimensions();

  const [inputHeights, setInputHeights] = React.useState(
    workOrderData?.description?.length ?? 36,
  );
  const [customerInputHeights, setCustomerInputHeights] = React.useState(
    customername?.length ?? 36,
  );
  const [addressInputHeights, setAddressInputHeights] = React.useState(
    workOrderData?.address?.length ?? 36,
  );
  const [inputnameHeights, setInputnameHeights] = React.useState(
    workOrderData?.name?.length ?? 36,
  );
  const [inputReasonHeights, setInputReasonHeights] = React.useState(
    workOrderData?.reason?.length ?? 36,
  );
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
  const [savedData, setSavedData] = useState({
    responseLabel: [],
    responseValue: [],
  });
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
    billComment_Err: false
  });
  const [workOrderData, setWorkOrderData] = React.useState({
    work_order_id: 0,
    sponsor_id: 1,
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
    country:'',
    zip_code: '',
    reason: ReasonTypeObj?.request_code || '',
    work_order_additional_fields: [],
    browse_type: browseData?.name || '',
    scheduled: '',
    scheduled_time: '',
    contact_id: 0,
    work_comment: '',
    bill_comment: '',
  });
  const [bgColorHandle, setBgColorHandle] = useState(null);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [openAboveMap, setOpenAboveMap] = useState(false);
  const [dropdownZIndex, setDropdownZIndex] = useState(false);
  const [heightHandlerValues, setHeightHandlerValues] = useState({});
  const [dropdownScrollDisable, setDropdownScrollDisable] = useState(false);
  const dropdownRefs = {
    workOrderType: useRef(null),
    status: useRef(null),
    callType: useRef(null),
    reason:useRef(null),
    additionalField: useRef(new Map()),
  };
  const [creationType, setCreationType] = useState(route?.params?.creation_type || '')

  const expandAllWoSectionsHandle = async () => {
    EventRegister.emit('SHOW_OPEN_WORKORDER_SECTIONS', true);
    ContextData.handleContactModal();
  };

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

  const title =
    (route?.params?.type === 'Add' || creationType === creationTypes.DUPLICATE)
      ? 'Create Work Order'
      : `Work Order #${route?.params?.interfacenumber || ''}`;

const roundUpToNextHalfHour = timeString => {
  // Parse the given time (e.g., "2:35 PM")
  let m = moment(timeString, 'hh:mm A');

  let minutes = m.minutes();
  let hours = m.hours();

  // ✅ Round up logic
  if (minutes === 0) {
    // keep same
  } else if (minutes <= 30) {
    minutes = 30;
  } else {
    minutes = 0;
    hours += 1;
  }

  // Apply the new time
  m.set({ hour: hours, minute: minutes, second: 0, millisecond: 0 });

  // Return in desired format ("HH:mm")
  return m.format('HH:mm');
};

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
            ? MathTruncHandler(route?.params?.sono)
            : IsConnected === false
            ? uuid
            : 0,
        status: workOrderData?.status || defaultDropDownValues.default_status,
        name: workOrderData.name,
        note: '',
        call_type_code:
          workOrderData?.call_type_code ||
          defaultDropDownValues.default_call_type,
        address: workOrderData.address || '',
        city: workOrderData?.city || '',
        state: workOrderData?.state || '',
        zip_code: workOrderData?.zip_code || '',
        country: workOrderData?.country || '',
        reason: workOrderData?.reason || defaultDropDownValues.request_code,
        scheduled: formattedscheduledDate,
        scheduled_time: formattedscheduledTime,
        description: workOrderData.description,
        contact_id: customerContact.contact_id,
        uuid_id: uuid,
        show_on_grid: true,
        work_order_type:
          workOrderData?.work_order_type ||
          defaultDropDownValues.default_work_order_type,
        browse_type: workOrderData?.browse_type || '',
        work_comment: workOrderData.work_comment,
        bill_comment: workOrderData.bill_comment,
      };
      const sanitizeInput = obj => {
        const sanitized = {};
        Object.keys(obj).forEach(key => {
          sanitized[key] =
            obj[key] === undefined || obj[key] === null ? '' : obj[key];
        });
        return sanitized;
      };
      const sanitizedInpObj = sanitizeInput(createWorkOrderData);
      const res = await createWorkOrderasync(sanitizedInpObj, uuid, route);

      if (creationType === creationTypes.DUPLICATE && res?.success && IsConnected) {
        const uuidNo = await generateUuidGlobal();
        const newWoId = res?.data?.workOrderResponse?.data?.work_order_id;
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

        const duplicateRes = await workorderListAsync(newWoId);

        await insertOrReplaceBulkObjects(duplicateRes.data);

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
              const eqpTags = await getTagsByReferenceId(MathTruncHandler(allEqptData[i]?.equipment_id));
              if (eqpTags?.length > 0) {
                for (let i = 0; i < eqpTags?.length; i++) {
                  const tagObj = {
                    work_order_id: res?.data?.workOrderResponse?.data?.work_order_id,
                    referenceType: notesTagsTypes.equipment,
                    referenceId: allEqptData[i]?.equipment_id,
                    name: eqpTags[i]?.tag_data,
                    color: eqpTags[i]?.color,
                  };
                  const uuid = await generateUuidGlobal();
                  await postTagsAsync(tagObj, uuid);
                }
              }
            }
          }
        }
      }
      const autoWkflwData = res?.data?.workOrderResponse?.data?.autoworkflows;
      let result = null;

      autoWkflwData?.flatMap(async innerArray => {
        await insertWorkflowData(innerArray);
      });

      return res;
    } catch (error) {
      setSpinnerSave(false);
      if (customerContact?.contact_id === undefined) {
        Alert.alert('Contact is required');
      } else {
        Alert.alert(error.message);
      }
    }
  };

  const handlePressAllCustomers = () => {
    SubNavigation({
      to: 'AllCustomers',
      params: {
        getUserFromStorage,
        IsConnected,
      },
      navigation,
    });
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

  const handleCustomerContacts = () => {
    SubNavigation({
      to: 'CustomerContacts',
      navigation: navigation,
      customerIdforContact: CustomerId,
      params: {
        getContactFromStorage,
        customerIdforContact: CustomerId,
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
    const typeObj = resType?.find(item => item?.call_type_code === field_setup);
    typeObj === undefined ? setCallTypeObj({}) : setCallTypeObj(typeObj);
    return typeObj?.call_type_code;
  };
//     const getWoReasonType = (field_setup, resType) => {
//     const typeObj = resType?.find(item => item?.request_code === field_setup);
//     typeObj === undefined ? setReasonTypeObj({}) : setReasonTypeObj(typeObj);
//     return typeObj?.request_code;
//   };

  const getWoReasonType = (field_setup, resType) => {
  if (!field_setup) return [];
  // Split by comma and trim spaces
  const codes = field_setup.split(',').map(code => code.trim());

  // Find matching objects from resType
  const selectedReasons = resType.filter(item =>
    codes.includes(item.request_code)
  );
  // Update state for dropdown
  setReasonTypeObj(selectedReasons);

  // Return comma-separated string for workOrderData.reason
  return selectedReasons.map(item => item.request_code).join(', ');
};


  const getWOTypeName = (field_setup, resType) => {
    const typeObj = resType?.find(
      item => item?.work_order_type_code === field_setup,
    );
    typeObj === undefined
      ? setWorkOrderTypeObj({})
      : setWorkOrderTypeObj(typeObj);
    return typeObj?.work_order_type_code;
  };

  const getStatusType = (field_setup, resType) => {
    const typeObj = resType?.find(item => item?.status === field_setup);
    typeObj === undefined ? setStatusTypeObj() : setStatusTypeObj(typeObj);
    return typeObj?.status;
  };

  const getTechniciansList = React.useCallback(
    async ids => {
      let techItems = [];
      const idsArray = Array.isArray(ids) ? ids : [ids];
      try {
        const network = await InternetConnectionCheck();
        const res = await getTechnicianAync();

        if (network) {
          techItems = res?.data?.filter(item => idsArray.includes(item?.id));
        } else {
          techItems = res?.filter(item => idsArray.includes(item?.id));
        }
        setWorkOrderData(prev => ({
          ...prev,
          technician_code: [],
        }));

        const technicianNames = techItems.map(item => item.name).join(', ');
        setTechnicianName(technicianNames);
        const Techids = techItems.map(item => item.id);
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
    setSelectedDate(formattedDate);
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
    setLoading(true);
 const res = await getWoAdditionalFieldsAync();
    // 1️⃣ Load user & dropdown data
    const techId = await getUserFromStorageAsync(Strings.TECH_ID);
    const data = await loadAllDropdownData();
    const workOrderTyperes = data?.allWorkOrderTypes || [];
    const statusTypeRes = data?.allStatus || [];
    const callTyperes = data?.allCallTypes || [];
    const reasonTyperes = data?.woReasons || [];
 
    setgetWoType(workOrderTyperes);
    setstatusType(statusTypeRes);
    setwoCallType(callTyperes);
    setwoReasonType(reasonTyperes);
 
    const defaultDuplicateStatus = 'To Do';
    const resolveStatus = (statusValue) => {
      return getStatusType(
        statusValue || defaultDuplicateStatus,
        statusTypeRes
      );
    };
 
    const resolveWOType = (field_setup) => {
      return getWOTypeName(field_setup, workOrderTyperes);
    };
      const resolvecallType = (field_setup) => {
      return getCallTypeName(field_setup, callTyperes);
    };
    // getWoReasonType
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
 
            // 3️⃣ Prepare additional fields if editing
            let updatedFields = [];
            if (route?.params?.type === 'Edit') {
              const prefData = await getDynamicPreferences(PREFERENCES.WorkOrder);
              const parsedPreferences = JSON.parse(prefData[0].work_order_preferences || '[]');
 
              const original_fields = parsedPreferences.filter(item => !item?.additional);
              if (creationType !== creationTypes.DUPLICATE) {
                setShowHideWoFields(original_fields);
              }
 
              const additional_fields = parsedPreferences.filter(item => item?.additional);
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
                  ? defaultDuplicateStatus
                  : workOrderDetails?.status,
              ),
              work_order_type: resolveWOType(workOrderDetails?.work_order_type),
              description: workOrderDetails.description,
              work_comment: workOrderDetails.work_comment,
              bill_comment: workOrderDetails.bill_comment,
              created_by: techId,
              technician_code: technicianId,
              call_type_code: resolvecallType(workOrderDetails?.call_type_code),
              customer_id:
                workOrderDetails.customer_id || workOrderDetails?.cust_id,
              customer_name: workOrderDetails.customer_name,
              telephone: workOrderDetails.customer_telephone,
              address: workOrderDetails.cust_address,
              city: workOrderDetails.cust_city,
              country: workOrderDetails.cust_country,
              state: workOrderDetails.cust_state,
              zip_code: workOrderDetails.cust_zip_code,
              reason: resolveReasonType(workOrderDetails?.reason),
              work_order_additional_fields: route?.params?.type === 'Edit' ? updatedFields : getAddFields,
              scheduled: moment(workOrderDetails.scheduled).local().format('YYYY-MM-DD'),
              scheduled_time: creationType === creationTypes.DUPLICATE
                ? ''
                : formattedTime,
              contact_id: workOrderDetails.contact_id > 0 ? workOrderDetails.contact_id : 0,
            });
 
            // 7️⃣ Fetch contact details if available
            if (workOrderDetails.contact_id > 0) {
              const Contactitem = await customerContactEdit(workOrderDetails.contact_id);
              const formattedPhone = await fetchFormattedPhone(Contactitem[0]);
              setcustomerContact(
                Contactitem.length > 0
                  ? { ...Contactitem[0], telephone: formattedPhone }
                  : ''
              );
              setiscontactEmpty(false);
            }
          },
          _error => console.log('SQLite query error')
        );
      });
    } else {
      // If no specific work order, just fetch technicians
      await getTechniciansList(techId);
    }
  } catch (error) {
    console.log('Error in getAdditionalFields:', error);
  } finally {
    setLoading(false);
  }
  }, [getTechniciansList, route]);

const fetchFormattedPhone = async (contactList) => {
  try {
    const sponsorCountry = await getSponsorCountry();
    
    if (!sponsorCountry) {
      throw new Error('Sponsor country could not be fetched');
    }

    const parsedNumber = parsePhoneNumberFromString(
      contactList?.telephone,
      getCountryCodeFromName(sponsorCountry?.country) || 'US'
    );

    if (!parsedNumber) {
      throw new Error(`Could not parse phone number: ${contactList?.telephone}`);
    }

    const formattedPhone =
      parsedNumber && isValidPhoneNumber(parsedNumber.number)
        ? parsedNumber.formatNational()
        : contactList?.telephone;
    return formattedPhone;
    
  } catch (error) {
    console.error('Error fetching or formatting phone number:', error);
    return contactList?.telephone; // Fallback to original phone number if there's an error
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
      contact_id: item.contact_id,
    }));
    setiscontactEmpty(false);
    setdataChanged(true);
  });

  const getUserFromStorage = async item => {
    const contactstoredId = await getUserFromStorageAsync('CONTACT_ID');
    setcontactidNo(contactstoredId);
    const res = await getDbContactdata(contactstoredId);
    setWorkOrderData(prev => ({
      ...prev,
      address: item?.address,
      city: item?.city,
      state: item?.state,
      zip_code: item?.zip_code,
      country: item?.country,
      contact_id: res[0]?.contact_id ? res[0].contact_id : 0,
    }));
    setCustomerId(item.customer_id);
    setcustomerContact(res[0]);
    setcustomerName(item.name);
    setcustomerEmail(item?.email);
    setcustomerPhNum(item?.telephone);
    setiscontactEmpty(false);
    setvalidationErrors(prevState => ({
      ...prevState,
      customer_NameErr: false,
    }));
    setvalidationErrors(prevState => ({
      ...prevState,
      address_Err: false,
      country_Err: false,
      state_Err: false,
      city_Err: false,
      zip_code_Err: false,
    }));
    setdataChanged(true);
  };

  const getTechFromStorage = items => {
    if (items.length === 0) {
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

    const techCodes = items.map(item => item.id);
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
    setgetAddFields(prevValues => {
      const updatedFields = prevValues.map(field => {
        if (field.field_id === item?.field_id) {
          return {
            ...field,
            value: value,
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
    setSavedData({
      responseLabel: responseLabel,
      responseValue: responseValue,
    });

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

  const woShowHideValidation = valid_name => {
    console.log(valid_name,'valid_namevalid_name',showHideWoFields)
    const item = showHideWoFields?.find(
      item => item?.master_field === valid_name,
    );
    const check =
      (route?.params?.type === 'Add' || creationType === creationTypes.DUPLICATE)
        ? item?.create && item?.required
        : (route?.params?.type === 'Edit' && creationType !== creationTypes.DUPLICATE)
          ? item?.edit && item?.required
          : false;
    return check;
  };

  const ValidationsFun = async () => {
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
      !workOrderData.address &&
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
      !workOrderData.city &&
      woShowHideValidation(ORIGINALWOMASTERFIELDS.CUSTOMERCITY)
    ) {
      setvalidationErrors(prevState => ({
        ...prevState,
        city_Err: true,
      }));
      setModalErrors(prevState => [
        ...prevState,
        getFieldLabel(ORIGINALWOMASTERFIELDS.CUSTOMERCITY, 'City'),
      ]);
      Errormsg = Errormsg + 1;
    }
    if (
      !workOrderData.country &&
      woShowHideValidation(ORIGINALWOMASTERFIELDS.CUSTOMERCOUNTRY)
    ) {
      setvalidationErrors(prevState => ({
        ...prevState,
        country_Err: true,
      }));
      setModalErrors(prevState => [
        ...prevState,
        getFieldLabel(ORIGINALWOMASTERFIELDS.CUSTOMERCOUNTRY, 'Country'),
      ]);
      Errormsg = Errormsg + 1;
    }
    if (
      !workOrderData.state &&
      woShowHideValidation(ORIGINALWOMASTERFIELDS.CUSTOMERSTATE)
    ) {
      setvalidationErrors(prevState => ({
        ...prevState,
        state_Err: true,
      }));
      setModalErrors(prevState => [
        ...prevState,
        getFieldLabel(ORIGINALWOMASTERFIELDS.CUSTOMERSTATE, 'State'),
      ]);
      Errormsg = Errormsg + 1;
    }
    if (
      !workOrderData.zip_code &&
      woShowHideValidation(ORIGINALWOMASTERFIELDS.CUSTOMERZIPCODE)
    ) {
      setvalidationErrors(prevState => ({
        ...prevState,
        zip_code_Err: true,
      }));
      setModalErrors(prevState => [
        ...prevState,
        getFieldLabel(ORIGINALWOMASTERFIELDS.CUSTOMERZIPCODE, 'Zip'),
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
console.log( Object.keys(ReasonTypeObj).length ===
      0,'dsfjkgeirht',woShowHideValidation("request_code"))
    if (
     Object.keys(ReasonTypeObj).length ===
      0  &&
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

    if (workOrderData.contact_id === 0) {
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
      const res = await CreateWoFun();
      saveFlagForTabRender(true);
      if (res.success) {
        enableBackButton(navigation)

      const getWorkOrderName = () => {
        return workOrderData?.name?.trim()
          || route?.params?.woName?.trim()
          || '';
      };

      const woName = getWorkOrderName();

          const obj = {
            sono: res?.data?.workOrderResponse?.data?.work_order_id || 0,
            interfacenumber:
              res?.data?.workOrderResponse?.data?.interface_number || 0,
            custNo: res?.data?.workOrderResponse?.data?.customer_id || 0,
            customerName: customername,
            customerDesc: res?.data?.workOrderResponse?.data?.note || '',
            jobStatus: res?.data?.workOrderResponse?.data?.status || 'No Staus',
            cookies: res?.data?.workOrderResponse?.data?.cookies || '',
            woObject: workOrderData || {},
            woName: woName,
            route: route?.params?.route ? route?.params?.route : {},
            screen: route?.params?.screen ? route?.params?.screen : '',
            from_screen: route?.params?.from_screen || '',
          }
          SubNavigation({
            to: TOP_TABS_NAVIGATION,
            screen: Strings.DETAILS,
            params: obj,
            navigation: navigation,
          });
       
        setSpinnerSave(false);
        setdataChanged(false);
      } else {
        setSpinnerSave(false);
        enableBackButton(navigation)
        Alert.alert('not success');
      }
    }
  };

  const HandleCloseErrorModal = () => {
    setErrorModal(false);
    setModalErrors([]);
  };
  const renderItemPartNum = (item, index, _isSelected) => {
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem(orientation)}>
        <Text style={{ color: Colors.black }}>{item.work_order_type_code}</Text>
      </View>
    );
  };

  const handleBrowseDropdown = value => {
    setbrowseData(value);
    setWorkOrderData(prev => ({
      ...prev,
      browse_type: value?.name || '',
    }));
    setDynamicFieldErrors(prevState => ({
      ...prevState,
      [value.field_id]: false,
    }));
  };

  const renderStatusType = (item, index, _isSelected) => {
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem(orientation)}>
        <Text style={{ color: Colors.black }}>{item.status}</Text>
      </View>
    );
  };

  const renderCallType = (item, index, _isSelected) => {
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem(orientation)}>
        <Text style={{ color: Colors.black }}>{item?.call_type_code}</Text>
      </View>
    );
  };

  const contactModalOpen = item => {
    setCreateContactModal(!createContactModal);
    setContactObj(item);
  };

  React.useEffect(() => {
    const fetchData = async () => {
      const create_contact = await getUserFromStorageAsync('create_contact');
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

  const convertToDateFormat = date => {
    if (!date) return '';

    const parsedDate = moment(
      date,
      ['YYYY/MM/DD', 'YYYY-MM-DD', 'MM/DD/YYYY'],
      true,
    );

    return parsedDate.isValid() ? parsedDate.format('MM/DD/YY') : '';
  };

  const scheduledDateFun = () => {
    if (!workOrderData?.scheduled) {
      const formattedDate = moment().format('YYYY-MM-DD');
      setWorkOrderData(prev => ({
        ...prev,
        scheduled: formattedDate,
      }));
    }
  };

  const getAvatarInitials = item => {
    return item?.name?.trim()
      ? item.name
      : `${item?.first_name ?? ''} ${item?.last_name ?? ''}`.trim();
  };



  const convertTo12HourFormat = time24 => {
    if (!time24 || typeof time24 !== 'string' || !time24.includes(':')) {
      return '';
    }

    const [hours, minutes] = time24.split(':');
    const hoursInt = parseInt(hours, 10);

    if (isNaN(hoursInt) || isNaN(parseInt(minutes, 10))) {
      return '';
    }

    const hours12 = hoursInt % 12 || 12;
    return `${hours12}:${minutes}`;
  };
const scheduledTimeFun = () => {
  if (!workOrderData?.scheduled_time) {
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
    roundedDate.setMinutes(minutes);   roundedDate.setSeconds(0);
    roundedDate.setMilliseconds(0);
    const formattedTime = roundedDate.toTimeString().split(' ')[0];
  const times = convertTo12HourFormat(formattedTime);
    const suffix = roundedDate.getHours() >= 12 ? 'PM' : 'AM';
    const finalTime = `${times} ${suffix}`;

    setWorkOrderData(prev => ({
      ...prev,
      scheduled_time: finalTime,
    }));
  }
};

  const setNewContact = item => {
    setcustomerAllContactsList(contactList => [item, ...contactList]);
  };

  const aiFunction = async () => {
    const ai = new GoogleGenAI({
      apiKey: 'AIzaSyA_sVYR4A8Ffzqu1smTtA1YeCtrzNEVrqM',
    });

    const aiObject = {
      name: workOrderData?.name,
      reason: workOrderData?.reason,
      description: workOrderData?.description,
    };
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: `
          I will give you a JSON and I need that you paraphrase each field avoiding bad words. 
          The response needs to be only a JSON. 
          This is the JSON: ${JSON.stringify(aiObject)}
          `,
    });

    let raw = response.text.trim();
    const fencedMatch = raw.match(/```json\s*([\s\S]*?)\s*```/i);
    const jsonString = fencedMatch
      ? fencedMatch[1]
      : raw.replace(/(^`|`$)/g, '');
    try {
      const data = JSON.parse(jsonString);
      setWorkOrderData(prev => ({
        ...prev,
        name: data['name'],
        reason: data['reason'],
        description: data['description'],
      }));
    } catch (e) { }
  };

  const woValidationFun = () => {
    ValidationsFun();
  };

  const WoExpandedFun = () => {
    setInfoViewExpanded(!InfoViewExpanded);
  };

  const datePickerFun = () => {
    handleDatePickerModal();
  };
  const handleErrorPress = errorFieldName => {
    HandleCloseErrorModal();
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
  };

  const getPlaceholder = controlType => {
    const placeholders = {
      Numeric: 'Enter Numeric Value',
      integer: 'Enter Numbers',
      Character: 'Enter Text',
      Date: 'Select Date',
    };
    return placeholders[controlType] || 'Enter Value';
  };

  const getKeyboardType = controlType => {
    const keyboardTypes = {
      Numeric: 'numeric',
      integer: 'phone-pad',
    };
    return keyboardTypes[controlType] || 'default';
  };

const handleBackButtonModal = () => {
  if (spinnerSave) {
    return; // 👈 stop navigation if saving
  }
  if (dataChanged) {
    setVisible(true);
  } else if(route?.params?.from_screen === WORK_ORDER_DETAILS){
    navigateToWoDetails();
  }else{
    navigation.goBack();
  }
};

  const handleDiscardButton = () => {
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
        jobStatus: route?.params?.jobStatus,
        cookies: route?.params?.cookies || '',
        woName: route?.params?.woName || '',
        // woObject: workOrderData,
        // route: route?.params?.route ? route?.params?.route : {},
        // screen: route?.params?.screen ? route?.params?.screen : '',
        // from_screen: route?.params?.from_screen,
      },
      navigation: navigation,
    });
  };


  const getSelectedFieldDate = () => {
    const rawValue = getAddFields?.[selectedAddFieldDate?.index]?.value;

    if (rawValue) {
      const [month, day, year] = rawValue.split('/').map(Number);
      const parsedDate = new Date(year, month - 1, day);

      return isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
    }

    return new Date();
  };

  const handleBgColorForDropDown = isTrue => {
    setBgColorHandle(isTrue);
  };

  const handleDropdownOpen = (label, ref) => {
    if (!label || !ref?.current) {
      scrollToOriginal();
      setOpenAboveMap(prev => ({ ...prev, [label]: false }));
      return;
    }

    ref.current.measureInWindow?.((x, y, width, height) => {
      // const screenHeight = Dimensions.get('window').height;
      const spaceBelow = DimensionsHeight - (y + height); // space below input
      const shouldOpenAbove = spaceBelow < 150; // threshold

      setOpenAboveMap(prev => ({ ...prev, [label]: shouldOpenAbove }));

      // Now scroll to input
      shouldOpenAbove ? setDropdownScrollDisable(true) : scrollToTarget(ref);
    });
  };

  const handleAdditDropdownOpen = (label, ref) => {
    if (!label || !ref) {
      // scrollToOriginal();
      setOpenAboveMap(prev => ({ ...prev, [label]: false }));
      return;
    }

    ref?.measureInWindow?.((x, y, width, height) => {
      // const screenHeight = Dimensions.get('window').height;
      const spaceAbove = y;
      const spaceBelow = DimensionsHeight - (y + height); // space below input
      const shouldOpenAbove = spaceAbove > spaceBelow;
      setHeightHandlerValues({ spaceAbove, spaceBelow });
      setOpenAboveMap(prev => ({ ...prev, [label]: shouldOpenAbove }));

      // Now scroll to input
      shouldOpenAbove ? setDropdownScrollDisable(true) : scrollToTargetForAddlitonalDropdown(ref);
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

  const fetchPreferences = React.useCallback(async () => {
    try {
      const data = await getDynamicPreferences(PREFERENCES.WorkOrder);
      if (!data?.[0]?.work_order_preferences) {
        console.warn('No preferences found for equipment.');
        return;
      }

      let parsedPreferences;
      try {
        parsedPreferences = JSON.parse(data[0].work_order_preferences);
      } catch (jsonError) {
        console.error(
          'Failed to parse work_order_preferences JSON:',
          jsonError,
        );
        return;
      }

      const original_fields = parsedPreferences?.filter(
        item => !item?.additional,
      );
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
            it?.work_order_type_code?.toLowerCase() ===
            woTypeValue?.toLowerCase(),
        ) ?? {};

      const statusObj =
        statusType?.find(
          it => it?.status?.toLowerCase() === statusValue?.toLowerCase(),
        ) ?? {};

      const callTypeobj =
        woCallType?.find(
          it =>
            it?.call_type_code?.toLowerCase() === callTypeValue?.toLowerCase(),
        ) ?? {};

      const reasonTypeobj =
        woReasonType?.find(
          it =>
            it?.request_code?.toLowerCase() === reasonTypeValue?.toLowerCase(),
        ) ?? {};


      if(creationType !== creationTypes.DUPLICATE){
      setWorkOrderTypeObj(woTypeObj);
      setStatusTypeObj(statusObj);
      setCallTypeObj(callTypeobj);
      setReasonTypeObj(reasonTypeobj)
      setWorkOrderData(prev => ({
        ...prev,
        address: getValue(ORIGINALWOMASTERFIELDS.ADDRESS),
        city: getValue(ORIGINALWOMASTERFIELDS.CUSTOMERCITY),
        state: getValue(ORIGINALWOMASTERFIELDS.CUSTOMERSTATE),
        country: getValue(ORIGINALWOMASTERFIELDS.CUSTOMERCOUNTRY),
        zip_code: getValue(ORIGINALWOMASTERFIELDS.CUSTOMERZIPCODE),
        name:
          getValue(ORIGINALWOMASTERFIELDS.WORKORDERNAME) ||
          createworkorderUI_keys.Work_Order,
        reason: reasonTypeobj?.request_code || '',
        description: getValue(ORIGINALWOMASTERFIELDS.WODESCRIPTION),
        work_comment: getValue(ORIGINALWOMASTERFIELDS.WOCOMMENT),
        bill_comment: getValue(ORIGINALWOMASTERFIELDS.BILLCOMMENT),
        scheduled:
          getValue(ORIGINALWOMASTERFIELDS.WODATE) || scheduledDateFun(),
        scheduled_time:
          getValue(ORIGINALWOMASTERFIELDS.WOTIME) || scheduledTimeFun(),
        work_order_type: woTypeObj?.work_order_type_code || '',
        call_type_code: callTypeobj?.call_type_code || '',
        status: statusObj?.status || '',
      }));
      }
      const additional_fields = parsedPreferences?.filter(
        item => item?.additional,
      );

      creationType !== creationTypes.DUPLICATE && setgetAddFields(
        additional_fields?.map(item => ({
          ...item,
          value: item?.default_value || '',
        })),
      );

      creationType !== creationTypes.DUPLICATE && setWorkOrderData(prev => ({
        ...prev,
        work_order_additional_fields: additional_fields,
      }));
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

  const isFieldVisible = fieldName =>
    showHideWoFields?.some(
      item =>
        item?.master_field === fieldName &&
        (((route?.params?.type === 'Add' || creationType === creationTypes.DUPLICATE) && item?.create) ||
          (route?.params?.type === 'Edit' && creationType !== creationTypes.DUPLICATE && (item?.edit || item?.view))),
    );

  const handleDisabledField = fieldName => {
    return showHideWoFields?.some(
      item =>
        item?.master_field === fieldName &&
        (route?.params?.type === 'Edit' && creationType !== creationTypes.DUPLICATE && (!item?.edit && item?.view))
    );
  }
  const isCustNameFieldVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.CUSTOMERNAME,
  );
  const isWoNameFieldVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.WORKORDERNAME,
  );
  const isAddressFieldVisible = isFieldVisible(ORIGINALWOMASTERFIELDS.ADDRESS);
      const isCustCountryFieldVisible = isFieldVisible(
      ORIGINALWOMASTERFIELDS.CUSTOMERCOUNTRY,
    );
      const isCustStateFieldVisible = isFieldVisible(
      ORIGINALWOMASTERFIELDS.CUSTOMERSTATE,
    );
    const isCustCityFieldVisible = isFieldVisible(
      ORIGINALWOMASTERFIELDS.CUSTOMERCITY,
    );
      const isCustZipCodeFieldVisible = isFieldVisible(
      ORIGINALWOMASTERFIELDS.CUSTOMERZIPCODE,
    );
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
  //WorkorderComment
  const isworkCommentFieldVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.WOCOMMENT
  );
  //Billcomment
  const isbillCommentFieldVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.BILLCOMMENT,
  );

  const getFieldLabel = (fieldName, defaultLabel) => {
    return (
      showHideWoFields?.find(item => item?.master_field === fieldName)?.name ||
      defaultLabel
    );
  };

  const isFieldRequired = fieldName => {
    return showHideWoFields?.find(item => item?.master_field === fieldName)
      ?.required;
  };
    const handleMatchedMasterField = fieldName => {
    return showHideWoFields?.find(item => item?.master_field === fieldName);
  };
  const filteredAdditionalFields = getAddFields
    ?.sort((a, b) => a.field_id - b.field_id)
    ?.filter(
      item =>
        item?.additional &&
        (
          ((route?.params?.type === 'Add' || creationType === creationTypes.DUPLICATE) && item?.create) ||
          (route?.params?.type === 'Edit' && creationType !== creationTypes.DUPLICATE && (item?.edit || item?.view))
        )
    );

  const handleDisabledAdditionalField = item => {
    return (route?.params?.type === 'Edit' && creationType !== creationTypes.DUPLICATE && (!item?.edit && item?.view));
  }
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

  const iconSizeValue = increaseIconSize(22, iconSize);

  return (
    <>
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: bgColorHandle ? 'rgba(0,0,0,.2)' : '#fff',
        }}>
        <View style={CreateWoUiStyles.mainView}>
          <TouchableOpacity
            testID='createWoBackArrow'
            onPress={handleBackButtonModal}
            disabled={Boolean(activeDropdownId) || spinnerSave}>
            <View
              style={[
                CreateWoUiStyles.emailIcon,
                {opacity: spinnerSave ? 0.1 : 1}, // 👈 decrease opacity
              ]}>
              <ArrowIcon width={28} height={28} />
            </View>
          </TouchableOpacity>

          <View style={CreateWoUiStyles.woNumView}>
            <TouchableOpacity
              onPress={() => expandAllWoSectionsHandle()}
              disabled={Boolean(activeDropdownId)}>
              <Text style={CreateWoUiStyles.woText(fontSize)}>{title}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={aiFunction}
            testID='woAiIcon'
            disabled={Boolean(activeDropdownId)}>
            <View style={CreateWoUiStyles.moleculeIcon}>
              <MoleculeIcon width={26}
                height={26} style=
                {{marginTop: 2}} />
            </View>
          </TouchableOpacity>

          <View style={CreateWoUiStyles.savebtn}>
            {!spinnerSave ? (
              <TouchableOpacity
                onPress={woValidationFun}
                testID='WoSave'
                disabled={Boolean(activeDropdownId)}>
                <SaveIcon width={26} height={26} />
              </TouchableOpacity>
            ) : (
              <WorkflowSaveLoader />
            )}
          </View>
        </View>

        <View style={CreateWoUiStyles.verticalLine} />
        <KeyboardAvoidingView
          style={{flex: 1}}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={0}>
          <ScrollView
            ref={scrollRef}
            scrollEnabled={!dropdownScrollDisable}
            contentContainerStyle={{flexGrow: 1}}
            keyboardShouldPersistTaps={'handled'}
            automaticallyAdjustKeyboardInsets={true}>
            <TouchableWithoutFeedback>
              <View>
                <View style={CreateWoUiStyles.scrollTopView}>
                  <ScrollView
                    scrollEnabled={!dropdownScrollDisable}
                    nestedScrollEnabled={!dropdownScrollDisable}
                    keyboardShouldPersistTaps={'handled'}>
                    <TouchableWithoutFeedback>
                      <View>
                        <TouchableOpacity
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
                        </TouchableOpacity>
                        {InfoViewExpanded === true && (
                          <View
                            style={[
                              Platform.OS === 'ios' && {
                                zIndex: dropdownZIndex ? 0 : 999,
                              },
                            ]}>
                            {isCustNameFieldVisible && (
                              <View
                                style={CreateWoUiStyles.custEquipNbrView}
                                pointerEvents={handleDisabledField(ORIGINALWOMASTERFIELDS.CUSTOMERNAME) ? 'none' : 'auto'}
                                onLayout={event => {
                                  fieldRefs.current[
                                    getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.CUSTOMERNAME,
                                      createworkorderUI_keys.Customer_Name,
                                    )
                                  ] = event.nativeEvent.layout;
                                }}>
                                <View style={{flexDirection: 'row'}}>
                                  <Text
                                    style={CreateWoUiStyles.headingText(
                                      fontSize,
                                    )}>
                                    {getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.CUSTOMERNAME,
                                      createworkorderUI_keys.Customer_Name,
                                    )}
                                    :
                                  </Text>
                                  {isFieldRequired(
                                    ORIGINALWOMASTERFIELDS.CUSTOMERNAME,
                                  ) && (
                                    <View style={CreateWoUiStyles.MarginProp}>
                                      <Text style={CreateWoUiStyles.starfields}>
                                        *
                                      </Text>
                                    </View>
                                  )}
                                </View>
                                <TouchableOpacity
                                  onPress={handlePressAllCustomers}
                                  disabled={Boolean(activeDropdownId)}>
                                  <View
                                    style={[CreateWoUiStyles.custnameInputView(
                                      validationErrors.customer_NameErr,
                                      customerInputHeights,
                                      orientation,
                                    ),
                                    styles.fieldDisable(handleDisabledField(ORIGINALWOMASTERFIELDS.CUSTOMERNAME))
                                    ]}>
                                    <View
                                      style={CreateWoUiStyles.textinputIcon}>
                                      <TextInput
                                        style={[
                                          CreateWoUiStyles.custEquipNbrInput(
                                            fontSize,
                                          ),
                                          // { height: customerInputHeights },
                                        ]}
                                        testID='WoCustName'
                                        multiline={true}
                                        editable={false}
                                        placeholder={
                                          createworkorderUI_keys.Select_Placeholder
                                        }
                                        placeholderTextColor={Colors.black}
                                        value={
                                          route?.params?.type === 'Add'
                                            ? String(customername)
                                              ? String(customername)
                                              : showHideWoFields?.find(
                                                  i =>
                                                    i?.master_field ===
                                                    ORIGINALWOMASTERFIELDS.CUSTOMERNAME,
                                                )?.default_value
                                            : String(customername)
                                        }
                                        onContentSizeChange={e => {
                                          if (customername?.length > 0) {
                                            setCustomerInputHeights(
                                              17 +
                                                e.nativeEvent.contentSize
                                                  .height,
                                            );
                                          } else {
                                            setCustomerInputHeights(36);
                                          }
                                        }}
                                      />
                                      <View
                                        style={CreateWoUiStyles.edgeiconStyle}>
                                        <Icon
                                          name={'person'}
                                          size={increaseIconSize(
                                            IconSizes.LITTLESMALL,
                                            iconSize,
                                          )}
                                          color={'black'}
                                          style={{}}
                                        />
                                      </View>
                                    </View>
                                  </View>
                                </TouchableOpacity>
                              </View>
                            )}

                            {/* Workorder name view/ */}
                            {isWoNameFieldVisible && (
                              <View
                                style={CreateWoUiStyles.custEquipNbrView}
                                pointerEvents={handleDisabledField(ORIGINALWOMASTERFIELDS.WORKORDERNAME) ? 'none' : 'auto'}
                                onLayout={event => {
                                  fieldRefs.current[
                                    getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.WORKORDERNAME,
                                      createworkorderUI_keys.Name,
                                    )
                                  ] = event.nativeEvent.layout;
                                }}>
                                <View style={{flexDirection: 'row'}}>
                                  <Text
                                    style={CreateWoUiStyles.headingText(
                                      fontSize,
                                    )}>
                                    {getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.WORKORDERNAME,
                                      createworkorderUI_keys.Name,
                                    )}
                                    :
                                  </Text>
                                  {isFieldRequired(
                                    ORIGINALWOMASTERFIELDS.WORKORDERNAME,
                                  ) && (
                                    <View style={CreateWoUiStyles.MarginProp}>
                                      <Text style={CreateWoUiStyles.starfields}>
                                        *
                                      </Text>
                                    </View>
                                  )}
                                </View>
                                <View
                                  style={[CreateWoUiStyles.wonameInputView(
                                    validationErrors.name_Err,
                                    inputnameHeights,
                                    orientation,
                                  ),
                                  styles.fieldDisable(handleDisabledField(ORIGINALWOMASTERFIELDS.WORKORDERNAME))
                                  ]}>
                                  <View style={CreateWoUiStyles.textinputIcon}>
                                    <TextInput
                                      style={[
                                        CreateWoUiStyles.custEquipNbrInput(
                                          fontSize,
                                          orientation,
                                        ),
                                        // { height: inputnameHeights },
                                      ]}
                                      multiline={true}
                                      placeholder={
                                        createworkorderUI_keys.Name_Placeholder
                                      }
                                      placeholderTextColor={Colors.black}
                                      editable={!Boolean(activeDropdownId)}
                                      // value={workOrderData?.name}
                                      value={workOrderData?.name}
                                      maxLength={500}
                                      onChangeText={text => {
                                        setvalidationErrors(prevState => ({
                                          ...prevState,
                                          name_Err: false,
                                        }));

                                        setWorkOrderData(prev => ({
                                          ...prev,
                                          name: text,
                                        }));
                                        setdataChanged(true);
                                      }}
                                      onContentSizeChange={e => {
                                        if (workOrderData.name?.length > 0) {
                                          setInputnameHeights(
                                            17 +
                                              e.nativeEvent.contentSize.height,
                                          );
                                        } else {
                                          setInputnameHeights(36);
                                        }
                                      }}
                                      returnKeyType="done"
                                      submitBehavior="blurAndSubmit"
                                      onSubmitEditing={() => Keyboard.dismiss()} // 👈 closes keyboard
                                    />
                                  </View>
                                </View>
                              </View>
                            )}

                            {/* address View */}
                            {isAddressFieldVisible && (
                              <View
                                style={CreateWoUiStyles.custEquipNbrView}
                                pointerEvents={handleDisabledField(ORIGINALWOMASTERFIELDS.ADDRESS) ? 'none' : 'auto'}
                                onLayout={event => {
                                  fieldRefs.current[
                                    getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.ADDRESS,
                                      createworkorderUI_keys.Address,
                                    )
                                  ] = event.nativeEvent.layout;
                                }}>
                                <View style={{flexDirection: 'row'}}>
                                  <Text
                                    style={CreateWoUiStyles.headingText(
                                      fontSize,
                                    )}>
                                    {getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.ADDRESS,
                                      createworkorderUI_keys.Address,
                                    )}
                                    :
                                  </Text>

                                  {isFieldRequired(
                                    ORIGINALWOMASTERFIELDS.ADDRESS,
                                  ) && (
                                    <View style={CreateWoUiStyles.MarginProp}>
                                      <Text style={CreateWoUiStyles.starfields}>
                                        *
                                      </Text>
                                    </View>
                                  )}
                                </View>
                                <View
                                  style={[CreateWoUiStyles.custdiscInputView(
                                    validationErrors.address_Err,
                                    addressInputHeights,
                                    orientation,
                                  ),
                                  styles.fieldDisable(handleDisabledField(ORIGINALWOMASTERFIELDS.ADDRESS))
                                  ]}>
                                  <View style={CreateWoUiStyles.textinputIcon}>
                                    <TextInput
                                      style={[
                                        CreateWoUiStyles.custEquipNbrInput(
                                          fontSize,
                                        ),
                                        Platform.OS === 'android' && { height: addressInputHeights },
                                        CreateWoUiStyles.textInput,
                                      ]}
                                      placeholder={
                                        createworkorderUI_keys.Address_Placeholder
                                      }
                                      placeholderTextColor={Colors.black}
                                      editable={false}
                                      multiline={true}
                                      // value={String(workOrderData.address)}
                                      value={String(workOrderData.address)}
                                       onContentSizeChange={e => {
  const newHeight = e.nativeEvent.contentSize.height;
  setInputHeights(Math.max(36, newHeight)); // minimum height 40
}}
                                      // onContentSizeChange={e => {
                                      //   if (workOrderData.address?.length > 0) {
                                      //     setAddressInputHeights(
                                      //       17 +
                                      //         e.nativeEvent.contentSize.height,
                                      //     );
                                      //   } else {
                                      //     setAddressInputHeights(36);
                                      //   }
                                      // }}
                                    />
                                    <View
                                      style={CreateWoUiStyles.edgeiconStyle}>
                                      <Icon
                                        name={'location'}
                                        size={increaseIconSize(
                                          IconSizes.LITTLESMALL,
                                          iconSize,
                                        )}
                                        color={'gray'}
                                      />
                                    </View>
                                  </View>
                                </View>
                              </View>
                            )}
                            <View>
                              <CustomAddressField
                                fieldKey={ORIGINALWOMASTERFIELDS.CUSTOMERCITY}
                                labelKey="city_Err"
                                placeholder="City"
                                value={workOrderData?.city}
                                onChangeText={text => setWorkOrderData({ ...workOrderData, city: text })}
                                fontSize={fontSize}
                                orientation={orientation}
                                validationErrors={validationErrors}
                                activeDropdownId={activeDropdownId}
                                handleMatchedMasterField={handleMatchedMasterField}
                                isFieldRequired={isFieldRequired}
                                handleDisabledField={handleDisabledField}
                                visible={isCustCityFieldVisible} 
                              />

                              <CustomAddressField
                                fieldKey={ORIGINALWOMASTERFIELDS.CUSTOMERSTATE}
                                labelKey="state_Err"
                                placeholder="State"
                                value={workOrderData?.state}
                                onChangeText={text => setWorkOrderData({ ...workOrderData, state: text })}
                                fontSize={fontSize}
                                orientation={orientation}
                                validationErrors={validationErrors}
                                activeDropdownId={activeDropdownId}
                                handleMatchedMasterField={handleMatchedMasterField}
                                isFieldRequired={isFieldRequired}
                                handleDisabledField={handleDisabledField}
                                visible={isCustStateFieldVisible}
                              />

                              <CustomAddressField
                                fieldKey={ORIGINALWOMASTERFIELDS.CUSTOMERCOUNTRY}
                                labelKey="country_Err"
                                placeholder="Country"
                                value={workOrderData?.country}
                                onChangeText={text => setWorkOrderData({ ...workOrderData, country: text })}
                                fontSize={fontSize}
                                orientation={orientation}
                                validationErrors={validationErrors}
                                activeDropdownId={activeDropdownId}
                                handleMatchedMasterField={handleMatchedMasterField}
                                isFieldRequired={isFieldRequired}
                                handleDisabledField={handleDisabledField}
                                visible={isCustCountryFieldVisible}
                              />

                              <CustomAddressField
                                fieldKey={ORIGINALWOMASTERFIELDS.CUSTOMERZIPCODE}
                                labelKey="zip_code_Err"
                                placeholder="Zip"
                                value={workOrderData?.zip_code}
                                onChangeText={text => setWorkOrderData({ ...workOrderData, zip_code: text })}
                                fontSize={fontSize}
                                orientation={orientation}
                                validationErrors={validationErrors}
                                activeDropdownId={activeDropdownId}
                                handleMatchedMasterField={handleMatchedMasterField}
                                isFieldRequired={isFieldRequired}
                                handleDisabledField={handleDisabledField}
                                visible={isCustZipCodeFieldVisible}
                              />
                            </View>
                            {/* //Date View  */}
                            {isWoDateFieldVisible && (
                              <View
                                style={CreateWoUiStyles.custEquipNbrView}
                                pointerEvents={handleDisabledField(ORIGINALWOMASTERFIELDS.WODATE) ? 'none' : 'auto'}
                                onLayout={event => {
                                  fieldRefs.current[
                                    getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.WODATE,
                                      createworkorderUI_keys.Date,
                                    )
                                  ] = event.nativeEvent.layout;
                                }}>
                                <View style={{flexDirection: 'row'}}>
                                  <Text
                                    style={CreateWoUiStyles.headingText(
                                      fontSize,
                                    )}>
                                    {getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.WODATE,
                                      createworkorderUI_keys.Date,
                                    )}
                                    :
                                  </Text>

                                  {isFieldRequired(
                                    ORIGINALWOMASTERFIELDS.WODATE,
                                  ) && (
                                    <View style={CreateWoUiStyles.MarginProp}>
                                      <Text style={CreateWoUiStyles.starfields}>
                                        *
                                      </Text>
                                    </View>
                                  )}
                                </View>

                                <TouchableOpacity
                                  onPress={datePickerFun}
                                  disabled={Boolean(activeDropdownId)}>
                                  <View
                                    style={[CreateWoUiStyles.custdateInputView(
                                      validationErrors.date_Err,
                                      orientation,
                                    ),
                                    styles.fieldDisable(handleDisabledField(ORIGINALWOMASTERFIELDS.WODATE))
                                    ]}>
                                    <View
                                      style={CreateWoUiStyles.textinputIcon}>
                                      <TextInput
                                        style={[
                                          CreateWoUiStyles.custEquipNbrInput(
                                            fontSize,
                                          ),
                                        ]}
                                        editable={false}
                                        placeholder={
                                          createworkorderUI_keys.customer_Placeholder
                                        }
                                        placeholderTextColor={Colors.black}
                                        value={
                                          (workOrderData?.scheduled &&
                                            convertToDateFormat(
                                              workOrderData.scheduled,
                                            )) ||
                                          scheduledDateFun()
                                        }
                                      />
                                      <View
                                        style={CreateWoUiStyles.edgeiconStyle}>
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
                                  </View>
                                </TouchableOpacity>
                              </View>
                            )}

                            {/* time errr */}
                            {isTimeFieldVisible && (
                              <View
                                style={CreateWoUiStyles.custEquipNbrView}
                                pointerEvents={handleDisabledField(ORIGINALWOMASTERFIELDS.WOTIME) ? 'none' : 'auto'}
                                onLayout={event => {
                                  fieldRefs.current[
                                    getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.WOTIME,
                                      createworkorderUI_keys.Time,
                                    )
                                  ] = event.nativeEvent.layout;
                                }}>
                                <View style={{flexDirection: 'row'}}>
                                  <Text
                                    style={CreateWoUiStyles.headingText(
                                      fontSize,
                                    )}>
                                    {getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.WOTIME,
                                      createworkorderUI_keys.Time,
                                    )}
                                    :
                                  </Text>

                                  {isFieldRequired(
                                    ORIGINALWOMASTERFIELDS.WOTIME,
                                  ) && (
                                    <View style={CreateWoUiStyles.MarginProp}>
                                      <Text style={CreateWoUiStyles.starfields}>
                                        *
                                      </Text>
                                    </View>
                                  )}
                                </View>
                                <TouchableOpacity
                                  onPress={() => {
                                    handleTimePickerModal();
                                  }}
                                  disabled={Boolean(activeDropdownId)}>
                                  <View
                                    style={[CreateWoUiStyles.custtimeInputView(
                                      validationErrors.time_Err,
                                      orientation,
                                    ),
                                    styles.fieldDisable(handleDisabledField(ORIGINALWOMASTERFIELDS.WOTIME))
                                    ]}>
                                    <View
                                      style={CreateWoUiStyles.textinputIcon}>
                                      <TextInput
                                        style={[
                                          CreateWoUiStyles.custEquipNbrInput(
                                            fontSize,
                                          ),
                                        ]}
                                        editable={false}
                                        placeholder={
                                          createworkorderUI_keys.Time_Placeholder
                                        }
                                        placeholderTextColor={Colors.black}
                                        value={
                                          workOrderData?.scheduled_time
                                            ? convertTo12HourFormat(
                                                workOrderData?.scheduled_time,
                                              )
                                            : scheduledTimeFun()
                                        }
                                      />
                                      <View
                                        style={CreateWoUiStyles.edgeiconStyle}>
                                        <Icon
                                          name={'time'}
                                          size={increaseIconSize(
                                            IconSizes.LITTLESMALL,
                                            iconSize,
                                          )}
                                          color={'gray'}
                                        />
                                      </View>
                                    </View>
                                  </View>
                                </TouchableOpacity>
                              </View>
                            )}

                            {/* type view */}
                            {isWoTypeFieldVisible && (
                              <View
                              style={{zIndex:999}}
                                onLayout={event => {
                                  fieldRefs.current[
                                    getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.WOTYPE,
                                      createworkorderUI_keys.WorkOrder_Type,
                                    )
                                  ] = event.nativeEvent.layout;
                                }}>
                                <CustomSearchDropdown
                                  isLabelRequired={true}
                                  ref={dropdownRefs.workOrderType}
                                  data={getWoType}
                                  dropDownLabel={getFieldLabel(
                                    ORIGINALWOMASTERFIELDS.WOTYPE,
                                    createworkorderUI_keys.WorkOrder_Type,
                                  )}
                                  dropdownIdLabel={'work_order_type_id'}
                                  dropdownNameLabel={'work_order_type_code'}
                                  isHighlight={
                                    validationErrors.workOrder_TypeErr
                                  }
                                  isRequired={isFieldRequired(
                                    ORIGINALWOMASTERFIELDS.WOTYPE,
                                  )}
                                  value={
                                    WorkOrderTypeObj?.['work_order_type_code']
                                  }
                                  placeholder={
                                    createworkorderUI_keys.Select_WoType
                                  }
                                  activeDropdownId={activeDropdownId}
                                  setActiveDropdownId={setActiveDropdownId}
                                  openAbove={
                                    openAboveMap[
                                      createworkorderUI_keys.WorkOrder_Type
                                    ]
                                  }
                                  onDropDownActive={label => {
                                    handleBgColorForDropDown(label);
                                    if (!label) {
                                      setDropdownScrollDisable(Boolean(label));
                                    }
                                    handleDropdownOpen(
                                      label,
                                      dropdownRefs.workOrderType,
                                    );
                                  }}
                                  onItemSelect={item => {
                                    setWorkOrderTypeObj(item);
                                    setWorkOrderData(prev => ({
                                      ...prev,
                                      work_order_type:
                                        item?.work_order_type_code || '',
                                    }));
                                    setvalidationErrors({
                                      ...validationErrors,
                                      workOrder_TypeErr: false,
                                    });
                                    setdataChanged(true);
                                  }}
                                  pointerEvents={Boolean(activeDropdownId)}
                                  dropdownMargin={8}
                                  isDisabled={handleDisabledField(ORIGINALWOMASTERFIELDS.WOTYPE)}
                                />
                              </View>
                            )}

                            {/* Status view */}
                            {isStatusFieldVisible && (
                              <View
                                style={{zIndex:998}}
                                onLayout={event => {
                                  fieldRefs.current[
                                    getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.WOSTATUS,
                                      createworkorderUI_keys.WorkOrder_Status,
                                    )
                                  ] = event.nativeEvent.layout;
                                }}>
                                <CustomSearchDropdown
                                  isLabelRequired={true}
                                  ref={dropdownRefs.status}
                                  data={statusType}
                                  dropDownLabel={getFieldLabel(
                                    ORIGINALWOMASTERFIELDS.WOSTATUS,
                                    createworkorderUI_keys.WorkOrder_Status,
                                  )}
                                  dropdownIdLabel={'status_id'}
                                  dropdownNameLabel={
                                    ORIGINALWOMASTERFIELDS.WOSTATUS
                                  }
                                  isHighlight={validationErrors.statusType_Err}
                                  isRequired={isFieldRequired(
                                    ORIGINALWOMASTERFIELDS.WOSTATUS,
                                  )}
                                  value={
                                    StatusTypeObj?.[
                                      ORIGINALWOMASTERFIELDS.WOSTATUS
                                    ]
                                  }
                                  placeholder={
                                    createworkorderUI_keys.Select_WoStatus
                                  }
                                  activeDropdownId={activeDropdownId}
                                  setActiveDropdownId={setActiveDropdownId}
                                  openAbove={
                                    openAboveMap[
                                      createworkorderUI_keys.WorkOrder_Status
                                    ]
                                  } // Pass it in
                                  onDropDownActive={label => {
                                    handleBgColorForDropDown(label);
                                    if (!label) {
                                      setDropdownScrollDisable(Boolean(label));
                                    }
                                    handleDropdownOpen(
                                      label,
                                      dropdownRefs.status,
                                    );
                                  }}
                                  onItemSelect={item => {
                                    setStatusTypeObj(item);
                                    setWorkOrderData(prev => ({
                                      ...prev,
                                      status: item.status,
                                    }));
                                    setvalidationErrors({
                                      ...validationErrors,
                                      statusType_Err: false,
                                    });
                                    setdataChanged(true);
                                  }}
                                  pointerEvents={Boolean(activeDropdownId)}
                                  dropdownMargin={8}
                                  isDisabled={handleDisabledField(ORIGINALWOMASTERFIELDS.WOSTATUS)}
                                />
                              </View>
                            )}

                            {/* calltypestatus */}
                            {isCallTypeFieldVisible && (
                              <View
                                style={{zIndex:997}}
                                onLayout={event => {
                                  fieldRefs.current[
                                    getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.CALLTYPECODE,
                                      createworkorderUI_keys.WorkOrder_CallTypes,
                                    )
                                  ] = event.nativeEvent.layout;
                                }}>
                                <CustomSearchDropdown
                                  isLabelRequired={true}
                                  ref={dropdownRefs.callType}
                                  data={woCallType}
                                  dropDownLabel={getFieldLabel(
                                    ORIGINALWOMASTERFIELDS.CALLTYPECODE,
                                    createworkorderUI_keys.WorkOrder_CallTypes,
                                  )}
                                  dropdownIdLabel={'call_type_id'}
                                  dropdownNameLabel={
                                    ORIGINALWOMASTERFIELDS.CALLTYPECODE
                                  }
                                  isHighlight={validationErrors.type_Err}
                                  isRequired={isFieldRequired(
                                    ORIGINALWOMASTERFIELDS.CALLTYPECODE,
                                  )}
                                  value={
                                    CallTypeObj?.[
                                      ORIGINALWOMASTERFIELDS.CALLTYPECODE
                                    ]
                                  }
                                  placeholder={
                                    createworkorderUI_keys.Select_WoCallType
                                  }
                                  activeDropdownId={activeDropdownId}
                                  setActiveDropdownId={setActiveDropdownId}
                                  openAbove={
                                    openAboveMap[
                                      createworkorderUI_keys.WorkOrder_CallTypes
                                    ]
                                  } // Pass it in
                                  onDropDownActive={label => {
                                    handleBgColorForDropDown(label);
                                    if (!label) {
                                      setDropdownScrollDisable(Boolean(label));
                                    }
                                    handleDropdownOpen(
                                      label,
                                      dropdownRefs.callType,
                                    );
                                  }}
                                  onItemSelect={item => {
                                    setCallTypeObj(item);
                                    setWorkOrderData(prev => ({
                                      ...prev,
                                      call_type_code: item.call_type_code,
                                    }));
                                    setvalidationErrors({
                                      ...validationErrors,
                                      type_Err: false,
                                    });
                                    setdataChanged(true);
                                  }}
                                  pointerEvents={Boolean(activeDropdownId)}
                                  dropdownMargin={8}
                                  isDisabled={handleDisabledField(ORIGINALWOMASTERFIELDS.CALLTYPECODE)}
                                />
                              </View>
                            )}
                            {/* {reason view} */}
                            {isReasonFieldVisible && (
                              <View
                                style={{zIndex: 996}}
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
                                  // value={
                                  //   ReasonTypeObj?.[
                                  //   // ORIGINALWOMASTERFIELDS.WOREASON
                                  //   'request_code'
                                  //   ]
                                  // }
                                  placeholder={createworkorderUI_keys.Reason}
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
                                />
                              </View>
                            )}

                            {/* //Description */}
                            {isDescriptionFieldVisible && (
                              <View
                                style={CreateWoUiStyles.custEquipNbrView}
                                pointerEvents={handleDisabledField(ORIGINALWOMASTERFIELDS.WODESCRIPTION) ? 'none' : 'auto'}
                                onLayout={event => {
                                  fieldRefs.current[
                                    getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.WODESCRIPTION,
                                      createworkorderUI_keys.Description,
                                    )
                                  ] = event.nativeEvent.layout;
                                }}>
                                <View style={{flexDirection: 'row'}}>
                                  <Text
                                    style={CreateWoUiStyles.headingText(
                                      fontSize,
                                    )}>
                                    {getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.WODESCRIPTION,
                                      createworkorderUI_keys.Description,
                                    )}
                                    :
                                  </Text>

                                  {isFieldRequired(
                                    ORIGINALWOMASTERFIELDS.WODESCRIPTION,
                                  ) && (
                                    <View style={CreateWoUiStyles.MarginProp}>
                                      <Text style={CreateWoUiStyles.starfields}>
                                        *
                                      </Text>
                                    </View>
                                  )}
                                </View>

                                <View
                                  style={[CreateWoUiStyles.custdiscInputView(
                                    validationErrors.note_Err,
                                    inputHeights,
                                    orientation,
                                  ),
                                  styles.fieldDisable(handleDisabledField(ORIGINALWOMASTERFIELDS.WODESCRIPTION))
                                  ]}>
                                  <View style={CreateWoUiStyles.textinputIcon}>
                                    <TextInput
                                    testID='DescInputWo'
                                      style={[
                                        CreateWoUiStyles.custEquipNbrInput(
                                          fontSize,
                                        ),
                                        Platform.OS === 'android' && {height: inputHeights},
                                      ]}
                                      maxLength={2000}
                                      editable={!Boolean(activeDropdownId)}
                                      multiline={true}
                                      placeholder={
                                        createworkorderUI_keys.Description_Placeholder
                                      }
                                      placeholderTextColor={Colors.black}
                                      value={String(workOrderData?.description)}
                                      onChangeText={text => {
                                        setWorkOrderData(prev => ({
                                          ...prev,
                                          description: text,
                                        }));
                                        setvalidationErrors(prevState => ({
                                          ...prevState,
                                          note_Err: false,
                                        }));
                                        setdataChanged(true);
                                      }}
                                     onContentSizeChange={e => {
  const newHeight = e.nativeEvent.contentSize.height;
  setInputHeights(Math.max(36, newHeight)); // minimum height 40
}}
                                      returnKeyType="done"
                                      submitBehavior="submit"
                                      onSubmitEditing={() => Keyboard.dismiss()} // 👈 closes keyboard
                                    />
                                  </View>
                                </View>
                              </View>
                            )}

                            {/* //Wocomment */}

                            {isworkCommentFieldVisible && (
                              <View
                                style={CreateWoUiStyles.custEquipNbrView}
                                pointerEvents={handleDisabledField(ORIGINALWOMASTERFIELDS.WOCOMMENT) ? 'none' : 'auto'}
                                onLayout={event => {
                                  fieldRefs.current[
                                    getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.WOCOMMENT,
                                      createworkorderUI_keys.Work_Comment,
                                    )
                                  ] = event.nativeEvent.layout;
                                }}>
                                <View style={{flexDirection: 'row'}}>
                                  <Text
                                    style={CreateWoUiStyles.headingText(
                                      fontSize,
                                    )}>
                                    {getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.WOCOMMENT,
                                      createworkorderUI_keys.Work_Comment,
                                    )}
                                    :
                                  </Text>

                                  {isFieldRequired(
                                    ORIGINALWOMASTERFIELDS.WOCOMMENT,
                                  ) && (
                                    <View style={CreateWoUiStyles.MarginProp}>
                                      <Text style={CreateWoUiStyles.starfields}>
                                        *
                                      </Text>
                                    </View>
                                  )}
                                </View>

                                <View
                                  style={[CreateWoUiStyles.custWoCommentView(
                                    validationErrors.woComment_Err,
                                    orientation,
                                  ),
                                  styles.fieldDisable(handleDisabledField(ORIGINALWOMASTERFIELDS.WOCOMMENT))
                                  ]}>
                                  <View style={CreateWoUiStyles.textinputIcon}>
                                    <TextInput
                                      multiline={true}
                                      // maxLength={20}
                                      editable={!Boolean(activeDropdownId)}
                                      style={[
                                        CreateWoUiStyles.custEquipNbrInput(
                                          fontSize,
                                        ),
                                      ]}
                                      placeholder={
                                        createworkorderUI_keys.Work_Comment_Placeholder
                                      }
                                      placeholderTextColor={Colors.black}
                                      value={String(
                                        workOrderData?.work_comment,
                                      )}
                                      onChangeText={text => {
                                        setWorkOrderData(prev => ({
                                          ...prev,
                                          work_comment: text,
                                        }));
                                        setvalidationErrors(prevState => ({
                                          ...prevState,
                                          woComment_Err: false,
                                        }));
                                        setdataChanged(true);
                                      }}
                                      returnKeyType="done"
                                      submitBehavior="blurAndSubmit"
                                      onSubmitEditing={() => Keyboard.dismiss()} // 👈 closes keyboard
                                    />
                                  </View>
                                </View>
                              </View>
                            )}

                            {/* //BillComment */}
                            {isbillCommentFieldVisible && (
                              <View
                                style={CreateWoUiStyles.custEquipNbrView}
                                pointerEvents={handleDisabledField(ORIGINALWOMASTERFIELDS.BILLCOMMENT) ? 'none' : 'auto' }
                                onLayout={event => {
                                  fieldRefs.current[
                                    getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.BILLCOMMENT,
                                      createworkorderUI_keys.Bill_Comment,
                                    )
                                  ] = event.nativeEvent.layout;
                                }}>
                                <View style={{flexDirection: 'row'}}>
                                  <Text
                                    style={CreateWoUiStyles.headingText(
                                      fontSize,
                                    )}>
                                    {getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.BILLCOMMENT,
                                      createworkorderUI_keys.Bill_Comment,
                                    )}
                                    :
                                  </Text>

                                  {isFieldRequired(
                                    ORIGINALWOMASTERFIELDS.BILLCOMMENT,
                                  ) && (
                                    <View style={CreateWoUiStyles.MarginProp}>
                                      <Text style={CreateWoUiStyles.starfields}>
                                        *
                                      </Text>
                                    </View>
                                  )}
                                </View>

                                <View
                                  style={[CreateWoUiStyles.custReasonView(
                                    validationErrors.billComment_Err,
                                    orientation,
                                  ),
                                  styles.fieldDisable(handleDisabledField(ORIGINALWOMASTERFIELDS.BILLCOMMENT))
                                  ]}>
                                  <View style={CreateWoUiStyles.textinputIcon}>
                                    <TextInput
                                      multiline={true}
                                      maxLength={100}
                                      editable={!Boolean(activeDropdownId)}
                                      style={[
                                        CreateWoUiStyles.custEquipNbrInput(
                                          fontSize,
                                        ),
                                      ]}
                                      placeholder={
                                        createworkorderUI_keys.Bill_Comment_Placeholder
                                      }
                                      placeholderTextColor={Colors.black}
                                      value={String(
                                        workOrderData?.bill_comment,
                                      )}
                                      onChangeText={text => {
                                        setWorkOrderData(prev => ({
                                          ...prev,
                                          bill_comment: text,
                                        }));
                                        setvalidationErrors(prevState => ({
                                          ...prevState,
                                          billComment_Err: false,
                                        }));
                                        setdataChanged(true);
                                      }}
                                      returnKeyType="done"
                                      submitBehavior="blurAndSubmit"
                                      onSubmitEditing={() => Keyboard.dismiss()} // 👈 closes keyboard
                                    />
                                  </View>
                                </View>
                              </View>
                            )}
                            {/* technician err */}
                            {isTechniciansFieldVisible && (
                              <View
                                style={CreateWoUiStyles.custEquipNbrView}
                                onLayout={event => {
                                  fieldRefs.current[
                                    getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.WOTECHNICIAN,
                                      createworkorderUI_keys.Technicians,
                                    )
                                  ] = event.nativeEvent.layout;
                                }}>
                                <View style={{flexDirection: 'row'}}>
                                  <Text
                                    style={CreateWoUiStyles.headingText(
                                      fontSize,
                                    )}>
                                    {getFieldLabel(
                                      ORIGINALWOMASTERFIELDS.WOTECHNICIAN,
                                      createworkorderUI_keys.Technicians,
                                    )}
                                    :
                                  </Text>

                                  {isFieldRequired(
                                    ORIGINALWOMASTERFIELDS.WOTECHNICIAN,
                                  ) && (
                                    <View style={CreateWoUiStyles.MarginProp}>
                                      <Text style={CreateWoUiStyles.starfields}>
                                        *
                                      </Text>
                                    </View>
                                  )}
                                </View>

                                <TouchableOpacity
                                  onPress={handleAllTechnicians}
                                  disabled={Boolean(activeDropdownId) || handleDisabledField(ORIGINALWOMASTERFIELDS.WOTECHNICIAN)}>
                                  <View
                                    style={[CreateWoUiStyles.custTechNameView(
                                      validationErrors.technician_Err,
                                      orientation,
                                    ),
                                    styles.fieldDisable(handleDisabledField(ORIGINALWOMASTERFIELDS.WOTECHNICIAN))
                                    ]}>
                                    <View
                                      style={CreateWoUiStyles.textinputIcon}>
                                      {/* <TextInput
                                        editable={false}
                                        multiline={true}
                                        style={[
                                          CreateWoUiStyles.custEquipNbrInput(
                                            fontSize,
                                          ),
                                          // {
                                          //   height: inputHeight,
                                          // },
                                        ]}
                                        placeholder={
                                          createworkorderUI_keys.Technician_Placeholder
                                        }
                                        value={
                                          route?.params?.type === 'Add'
                                            ? Technicianname
                                              ? Technicianname
                                              : showHideWoFields?.find(
                                                  i =>
                                                    i?.master_field ===
                                                    ORIGINALWOMASTERFIELDS.WOTECHNICIAN,
                                                )?.default_value
                                            : Technicianname
                                        }
                                        onContentSizeChange={e => {
                                          if (Technicianname.length > 0) {
                                            setInputHeight(
                                              17 +
                                                e.nativeEvent.contentSize
                                                  .height,
                                            );
                                          } else {
                                            setInputHeight(36);
                                          }
                                        }}
                                      /> */}
                                      <TextInput
  editable={false}
  multiline={true}
  style={[
    CreateWoUiStyles.custEquipNbrInput(fontSize),
    { height: inputHeight }, // <-- make sure height is applied
  ]}
  placeholder={createworkorderUI_keys.Technician_Placeholder}
  value={Technicianname || showHideWoFields?.find(
    i => i?.master_field === ORIGINALWOMASTERFIELDS.WOTECHNICIAN,
  )?.default_value}
  onContentSizeChange={e => {
    setInputHeight(e.nativeEvent.contentSize.height + 10); // some padding
  }}
/>
                                      <View
                                        style={CreateWoUiStyles.edgeiconStyle}>
                                        <Icon
                                          name={'person'}
                                          size={increaseIconSize(
                                            IconSizes.LITTLESMALL,
                                            iconSize,
                                          )}
                                          color={'black'}
                                        />
                                      </View>
                                    </View>
                                  </View>
                                </TouchableOpacity>
                              </View>
                            )}
                            <View style={CreateWoUiStyles.bottomView} />
                          </View>
                        )}

                        <View
                          onLayout={event => {
                            fieldRefs.current[workorderErrorModal.CONTACT] =
                              event.nativeEvent.layout;
                          }}>
                          <View style={CreateWoUiStyles.InfoView1}>
                            <TouchableOpacity
                              onPress={() =>
                                setContactsViewExpanded(!ContactsViewExpanded)
                              }
                              disabled={Boolean(activeDropdownId)}>
                              <View style={CreateWoUiStyles.contactSymb}>
                                <PersonsIcon
                                  width={iconSizeValue}
                                  height={iconSizeValue}
                                />

                                <View style={{flexDirection: 'row'}}>
                                  <Text
                                    style={CreateWoUiStyles.InfoText(fontSize)}>
                                    Contacts:
                                  </Text>
                                  <View style={CreateWoUiStyles.MarginProp}>
                                    <Text style={CreateWoUiStyles.starfields}>
                                      *
                                    </Text>
                                  </View>
                                </View>
                              </View>
                            </TouchableOpacity>
                            {createCnctenable === true && (
                              <View style={CreateWoUiStyles?.contactPlus}>
                                {CustomerId ? (
                                  <View>
                                    <TouchableOpacity
                                      testID="ACC"
                                      onPress={handleCustomerContacts}
                                      disabled={Boolean(activeDropdownId)}>
                                      <AddIcon
                                        width={iconSizeValue}
                                        height={iconSizeValue}
                                      />
                                    </TouchableOpacity>
                                  </View>
                                ) : (
                                  ''
                                )}
                              </View>
                            )}
                          </View>
                        </View>

                        {iscontactEmpty ? (
                          <View style={CreateWoUiStyles.custEquipNbrView}>
                            <Text
                              style={CreateWoUiStyles.headingcontactText(
                                fontSize,
                              )}>
                              At least one contact is required.
                            </Text>
                          </View>
                        ) : (
                          ''
                        )}
                        {ContactsViewExpanded === true && (
                          <View>
                            <View style={CreateWoUiStyles.contactNameView}>
                              <View>
                                {!customerContact && (
                                  <View
                                    style={CreateWoUiStyles.custEquipNbrView}>
                                    <Text
                                      style={CreateWoUiStyles.headingText(
                                        fontSize,
                                      )}>
                                      Please input a customer in order to pull
                                      up any data or input a new contact.
                                    </Text>
                                  </View>
                                )}
                              </View>
                            </View>

                            <View style={CreateWoUiStyles.marginView}>
                              {customerContact ? (
                                <View style={CreateWoUiStyles.custContact}>
                                  <View
                                    style={CreateWoUiStyles.custContactBorderView(
                                      orientation
                                    )}>
                                    <View>
                                      <View style={CreateWoUiStyles.contactRow}>
                                        <View style={CreateWoUiStyles.rowView}>
                                          <TouchableOpacity
                                            onPress={handleAllContactModal}
                                            disabled={Boolean(
                                              activeDropdownId,
                                            )}>
                                            <View
                                              style={CreateWoUiStyles.iconImg}>
                                              {(customerContact?.picture && customerContact?.picture !== "null") ? (
                                                <Image
                                                  source={{
                                                    uri: getImageUri(
                                                      customerContact?.picture,
                                                    ),
                                                  }}
                                                  style={WoDetailsStyles.contactUserPic(
                                                    iconSize,
                                                  )}
                                                />
                                              ) : (
                                                <View
                                                  style={{
                                                    height: 40,
                                                    width: 40,
                                                    justifyContent: 'center',
                                                    alignItems: 'center',
                                                  }}>
                                                  <View
                                                    style={{
                                                      flexDirection: 'row',
                                                      alignItems: 'center',
                                                    }}>
                                                    <UserAvatar
                                                      size={30}
                                                      name={getAvatarInitials(
                                                        customerContact,
                                                      )}
                                                      bgColor="#dddddd"
                                                      textColor="black"
                                                      style={{marginRight: 8}}
                                                    />
                                                  </View>
                                                </View>
                                              )}
                                            </View>
                                          </TouchableOpacity>
                                          <View
                                            style={
                                              CreateWoUiStyles.customerNameView
                                            }>
                                            <View style={{width: '60%'}}>
                                              <Text
                                                style={CreateWoUiStyles.headingTextNAME(
                                                  fontSize,
                                                )}>
                                                {customerContact?.name
                                                  ? customerContact?.name
                                                  : `${customerContact.first_name} ${customerContact.last_name}`}
                                              </Text>
                                            </View>
                                            {customerContact?.telephone && (
                                              <Text
                                                style={CreateWoUiStyles.headingPhoneText(
                                                  fontSize,
                                                )}>
                                                {customerContact?.telephone}
                                              </Text>
                                            )}

                                            {customerContact?.email && (
                                              <Text
                                                numberOfLines={1}
                                                style={CreateWoUiStyles.headingEmailText(
                                                  fontSize,
                                                )}>
                                                {customerContact?.email}
                                              </Text>
                                            )}
                                            {customerContact?.note && (
                                              <Text
                                                numberOfLines={1}
                                                style={CreateWoUiStyles.headingEmailText(
                                                  fontSize,
                                                )}>
                                                {customerContact?.note}
                                              </Text>
                                            )}
                                          </View>
                                        </View>
                                        <View
                                          style={
                                            CreateWoUiStyles.mainContactView
                                          }>
                                          {customerContact?.telephone ? (
                                            <TouchableOpacity onPress={handleCall}>
                                            <PhoneIcon
                                              width={iconSizeValue}
                                              height={iconSizeValue}
                                              style={{marginRight:
                                                10}}
                                            />
                                            </TouchableOpacity>
                                          ) : (
                                            // <Image
                                            //   resizeMode="contain"
                                            //   source={require('../../../../assets/Images/Callimg.png')}
                                            //   style={CreateWoUiStyles.callImg(
                                            //     iconSize,
                                            //   )}
                                            // />
                                            <View>
                                              <Icon
                                                name={'call'}
                                                size={increaseIconSize(
                                                  IconSizes.SMALL,
                                                  iconSize,
                                                )}
                                                color={Colors.shadow}
                                                style={WoDetailsStyles.callusericonImg(
                                                  iconSize,
                                                )}
                                              />
                                            </View>
                                          )}
                                          <ChatIcon
                                            width={iconSizeValue}
                                            height={iconSizeValue}
                                          />
                                        </View>
                                      </View>
                                    </View>
                                  </View>
                                </View>
                              ) : (
                                ''
                              )}
                            </View>
                          </View>
                        )}

                        {filteredAdditionalFields?.length > 0 && (
                          <TouchableOpacity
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
                              <View style={CreateWoUiStyles.MarginProp}>
                                <Text style={CreateWoUiStyles.StarMandate}>
                                  *
                                </Text>
                              </View>
                            </View>
                          </TouchableOpacity>
                        )}
                        {AddFieldsExpanded === true && (
                          <View>
                            {filteredAdditionalFields?.map((item, index) => (
                              <>
                                <View
                                  ref={ref => {
                                    fieldRefs.current[item?.name] = ref;
                                  }}
                                  key={item?.field_id}
                                  style={[
                                    CreateWoUiStyles.addFields,
                                    Platform.OS === 'ios' && {
                                      zIndex:
                                        item?.name === activeDropdownId
                                          ? 999
                                          : 0,
                                    },
                                  ]}
                                  pointerEvents={handleDisabledAdditionalField(item) ? 'none' : 'auto'}
                                  >
                                  <View
                                    style={CreateWoUiStyles.addFieldsSubView}>
                                    <View style={CreateWoUiStyles.extraFields}>
                                      {item?.name && (
                                        <Text
                                          style={CreateWoUiStyles.extrafieldText(
                                            fontSize,
                                          )}>
                                          {item?.name}
                                        </Text>
                                      )}
                                      {/* <ChatIcon
                                            width={iconSizeValue}
                                            height={iconSizeValue}
                                          /> */}
                                    </View>
                                  </View>
                                  {item?.additional === true && (
                                    <View>
                                      <Text>:</Text>
                                    </View>
                                  )}
                                  <View
                                    style={{
                                      marginBottom: 5,
                                      marginLeft: 3,
                                    }}>
                                    {item?.required === true ? (
                                      <View style={CreateWoUiStyles.MarginProp}>
                                        <Text
                                          style={CreateWoUiStyles.StarMandate}>
                                          *
                                        </Text>
                                      </View>
                                    ) : (
                                      <View>
                                        <Text>{'   '}</Text>
                                      </View>
                                    )}
                                  </View>
                                  <View>
                                    {item?.additional === true &&
                                    item?.name &&
                                    item?.control_type === 'Browse' ? (
                                      <View
                                        style={{
                                          marginLeft: 10,
                                          // marginTop: 4,
                                          width:
                                            orientation === Varaitions.LANDSCAPE
                                              ? (WINDOWHEIGHT * 55) / 100
                                              : (WINDOWWIDTH * 60) / 100,
                                        }}>
                                        <BrowseDropdownTemp
                                          ref={el => {
                                            if (el)
                                              dropdownRefs.additionalField.current.set(
                                                item?.field_id,
                                                el,
                                              );
                                          }}
                                          browseData={item}
                                          validationError={
                                            dynamicFieldErrors[item.field_id]
                                          }
                                          onChangeTextUpdate={handleChangeText}
                                          activeDropdownId={activeDropdownId}
                                          setActiveDropdownId={
                                            setActiveDropdownId
                                          }
                                          openAbove={openAboveMap[item?.name]}
                                          onDropDownActive={bool => {
                                            setDropdownZIndex(Boolean(bool));
                                            if (!bool) {
                                              setDropdownScrollDisable(
                                                Boolean(bool),
                                              );
                                            }
                                            handleBgColorForDropDown(bool);
                                            handleAdditDropdownOpen(
                                              bool,
                                              dropdownRefs.additionalField.current.get(
                                                item?.field_id,
                                              ),
                                            );
                                          }}
                                          heightHandlerValues={
                                            heightHandlerValues
                                          }
                                          isDisabled={handleDisabledAdditionalField(item)}
                                        />
                                      </View>
                                    ) : (
                                      item?.additional === true &&
                                      item?.name && (
                                        <View
                                          style={[CreateWoUiStyles.custAdditionalFields(
                                            dynamicFieldErrors[item.field_id],
                                            orientation,
                                          ),
                                          styles.fieldDisable(handleDisabledAdditionalField(item))
                                          ]}>
                                          <View
                                            style={
                                              CreateWoUiStyles.textinputIcon
                                            }>
                                            {item.control_type !== 'Date' ? (
                                              <TextInput
                                                multiline={
                                                  item.control_type ===
                                                  'Numeric'
                                                    ? false
                                                    : true
                                                }
                                                textAlignVertical="top"
                                                maxLength={100}
                                                style={[
                                                  CreateWoUiStyles.custEquipNbrInput(
                                                    fontSize,
                                                    {paddingVertical: 6},
                                                  ),
                                                ]}
                                                placeholder={getPlaceholder(
                                                  item.control_type,
                                                )}
                                                editable={
                                                  !Boolean(activeDropdownId)
                                                }
                                                placeholderTextColor={
                                                  Colors.black
                                                }
                                                keyboardType={getKeyboardType(
                                                  item.control_type,
                                                )}
                                                value={item?.value}
                                                onChangeText={text =>
                                                  handleChangeText(text, item)
                                                }
                                              returnKeyType="done"
                                              submitBehavior="blurAndSubmit"
                                              onSubmitEditing={() => Keyboard.dismiss()}
                                              />
                                            ) : (
                                              <TouchableOpacity
                                                testID="addFieldsWoDate"
                                                onPress={() =>
                                                  showDatePicker(
                                                    index,
                                                    item.field_id,
                                                    item,
                                                  )
                                                }
                                                disabled={Boolean(
                                                  activeDropdownId,
                                                )}>
                                                <View
                                                  style={{
                                                    flexDirection: 'row',
                                                    justifyContent: 'center',
                                                    alignItems: 'center',
                                                    height: 34,
                                                  }}>
                                                  <Icon
                                                    name="calendar"
                                                    size={18}
                                                    color="gray"
                                                  />
                                                  <Text
                                                    style={{
                                                      marginRight: 8,
                                                      // marginTop: 2,

                                                      fontSize:
                                                        increaseFontSize(
                                                          FontsValues.SMALL,
                                                          fontSize,
                                                        ),
                                                      color:
                                                        item?.value || item?.default_value
                                                          ? '#000'
                                                          : Colors.black,
                                                    }}>
                                                    {' '}
                                                    {formatViewDate(
                                                      item?.value,
                                                    )}
                                                  </Text>
                                                </View>
                                              </TouchableOpacity>
                                            )}
                                          </View>
                                        </View>
                                      )
                                    )}
                                  </View>
                                </View>
                              </>
                            ))}
                          </View>
                        )}

                        <View style={{marginTop: 30}}></View>
                      </View>
                    </TouchableWithoutFeedback>
                  </ScrollView>
                </View>
              </View>
            </TouchableWithoutFeedback>

            <View style={CreateWoUiStyles.buttonSubView} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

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
          modalPropsIOS={{supportedOrientations: ['portrait', 'landscape']}}
          mode={Strings.TIME}
          is24Hour={false}
          date={new Date(prevTime)}
          onConfirm={handleTimeConfirm}
          onCancel={() => handleTimePickerModal()}
        />
      )}

      {addfieldsDatePickerStatus && (
        <DateTimePickerModal
          isVisible={addfieldsDatePickerStatus}
          mode={Strings.DATEE}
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
        />
      )}
    </>
  );
};

export default CreateWorkOrderUi;

const styles = StyleSheet.create({
  fieldDisable: (value) => ({
     backgroundColor: value ? Colors.gray5 : '',
    }),
})
