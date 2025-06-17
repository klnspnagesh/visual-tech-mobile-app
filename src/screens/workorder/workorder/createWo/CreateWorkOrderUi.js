import React, {useRef, useState} from 'react';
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
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import CreateWoUiStyles from '../createWo/CreateWoUiStyles';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import {
  PREFERENCES,
  TOP_TABS_NAVIGATION,
  TransactionTable_Values,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  createworkorderUI_keys,
  workorderErrorModal,
  workorderPreferencesDummy,
} from '../../../../utils/constants';
import CreateWoSaveDiscardModal from '../modals/CreateWoSaveDiscardModal';
import {
  createWorkOrderasync,
  getDbContactdata,
  getWoAdditionalFieldsAync,
  getContactList,
} from '../../../../services/CreateWoService';
import {getUserFromStorageAsync} from '../../../../services/LocalStorage';
import Strings from '../../../../utils/Strings';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import EquipmentInfoStyles from '../../../equipment/info/EquipmentInfoStyles';

import db from '../../../../sqlDatabase/SqliteMainDb';
import moment from 'moment';
import InternetConnectionCheck from '../../../../components/molecules/InternetConnectionCheck';
import {getTechnicianAync} from '../../../../services/TechnicianService';
import {getCustDeatils} from '../../../../sqlDatabase/LocalDbComponents/DbCustomer';
import {useFontSize} from '../../../../components/FontSizeContext';

import {EventRegister} from 'react-native-event-listeners';
import CreateContactModal from './CreateContactModal';
import {WorkOrderUseContext} from './CreateWorkOrderContext/WorkOrderContext';

import {WoDetailsStyles} from '../../../workorderdetails/WoDetailsStyles';
import WorkflowSaveLoader from '../../../workflow/WorkFlowModals/WorkflowSaveLoader';

import {
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';
import {generateUuidV32, Uuid} from '../../../../services/Uuid';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import {HandleModeChange} from '../../../../utils/OrientationChange';

import {
  selectAllCallTypes,
  selectAllStatus,
  selectAllWorkOrderTypes,
} from '../../../equipment/components/EquipDropDownAPI';
import AIModal from '../../../../components/AIModal/AIModal';

import {useTabData} from '../../../../navigation/CreateTopTabContext/TabDataContext';
import Colors from '../../../../utils/Colors';
import BrowseDropdown from '../../../../utils/BrowseDropdown';
import BrowseDropdownTemp from '../../../../utils/BrowseDropdownTemp';
import WorkOrderErrorModal from '../modals/WorkOrderErrorModal';
import EMAIL_ICON from '../../../../assets/Images/backArroweimg.png';
import INFO_ICON from '../../../../assets/Images/detailsImg.png';
import FIELD_ICON from '../../../../assets/Images/Left_Icon.png';
import CONTACT_ICON from '../../../../assets/Images/contactsimg.png';
import ADD_MAIN from '../../../../assets/Images/Addimg.png';
import AI_ICON from '../../../../assets/Images/AI.png';
import {convertToBase64, getImageUri} from '../workOrderUtils/WorkOrderUtils';
import {insertWorkflowData} from '../../../../services/WorkFlowService';
import CustomSearchDropdown from '../../../../components/CustomSearchDropdown';
import {GoogleGenAI} from '@google/genai';
import {
  fieldsShowHidePreference,
  getDynamicPreferences,
} from '../../../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';

let previousDate = new Date();

const CreateWorkOrderUi = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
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
  const [customername, setcustomerName] = React.useState('');
  const [customerEmail, setcustomerEmail] = React.useState('');
  const [customerPhNum, setcustomerPhNum] = React.useState('');
  const [Technicianname, setTechnicianName] = React.useState('');
  const [customerContact, setcustomerContact] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [spinnerSave, setSpinnerSave] = React.useState(false);
  const [errorModal, setErrorModal] = useState(false);
  const inputRef = React.useRef(null);
  const [dropdownError, setdropDownError] = React.useState(false);
  const [createContactModal, setCreateContactModal] = useState(false);
  const [WorkOrderTypeObj, setWorkOrderTypeObj] = React.useState({});
  const [StatusTypeObj, setStatusTypeObj] = React.useState({});
  const [CallTypeObj, setCallTypeObj] = React.useState({});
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
  // const uuid = Uuid();
  const DimensionsHeight = useWindowDimensions().height;
  const IsConnected = useIsConnected();
  const {saveFlagForTabRender} = useTabData();

  const orientation = HandleModeChange();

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
    reason: '',
    work_order_additional_fields: [],
    browse_type: browseData?.name || '',
    scheduled: '',
    scheduled_time: '',
    contact_id: 0,
  });
  const [bgColorHandle, setBgColorHandle] = useState(null);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [openAboveMap, setOpenAboveMap] = useState(false);
  const [dropdownZIndex, setDropdownZIndex] = useState(false);
  const [heightHandlerValues, setHeightHandlerValues] = useState({});
  const dropdownRefs = {
    workOrderType: useRef(null),
    status: useRef(null),
    callType: useRef(null),
    additionalField: useRef(new Map()),
  };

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
    route?.params?.type === 'Add'
      ? 'Create Work Order'
      : `Work Order #${route?.params?.interfacenumber || ''}`;

  const CreateWoFun = async () => {
    // const CombinedScheduledDate = moment.utc(
    //   workOrderData.scheduled,
    //   'YYYY-MM-DD',
    // );

    const CombinedScheduledDate = moment(workOrderData.scheduled, 'YYYY-MM-DD');
    const formattedscheduledDate = CombinedScheduledDate.format('YYYY-MM-DD');
    const uuid = await generateUuidV32();
    const CombinedScheduledTime = moment(
      `${workOrderData.scheduled_time}`,
      'HH:mm A',
    );

    const utcScheduledTime = CombinedScheduledTime;
    const formattedscheduledTime = utcScheduledTime.format('HH:mm');

    try {
      const createWorkOrderData = {
        customer_id: CustomerId ? CustomerId : 0,
        technician_code: workOrderData?.technician_code,
        work_order_id: route?.params?.sono
          ? route?.params?.sono
          : IsConnected === false
          ? uuid
          : 0,
        status: workOrderData?.status || defaultDropDownValues.default_status,
        name: workOrderData.name,
        note: '',
        call_type_code:
          workOrderData?.call_type_code ||
          defaultDropDownValues.default_call_type,
        address: workOrderData.address,
        reason: workOrderData.reason,
        scheduled: formattedscheduledDate,
        scheduled_time: formattedscheduledTime,
        description: workOrderData.description,
        contact_id: customerContact.contact_id,
        extra_field_1: getAddFields[0]?.value ? getAddFields[0]?.value : '',
        extra_field_2: getAddFields[1]?.value ? getAddFields[1]?.value : '',
        extra_field_3: getAddFields[2]?.value ? getAddFields[2]?.value : '',
        extra_field_4: getAddFields[3]?.value ? getAddFields[3]?.value : '',
        extra_field_5: getAddFields[4]?.value ? getAddFields[4]?.value : '',
        extra_field_6: getAddFields[5]?.value ? getAddFields[5]?.value : '',
        extra_field_7: getAddFields[6]?.value ? getAddFields[6]?.value : '',
        extra_field_8: getAddFields[7]?.value ? getAddFields[7]?.value : '',
        extra_field_9: getAddFields[8]?.value ? getAddFields[8]?.value : '',
        extra_field_10: getAddFields[9]?.value ? getAddFields[9]?.value : '',
        extra_field_11: getAddFields[10]?.value ? getAddFields[10]?.value : '',
        extra_field_12: getAddFields[11]?.value ? getAddFields[11]?.value : '',
        extra_field_13: getAddFields[12]?.value ? getAddFields[12]?.value : '',
        extra_field_14: getAddFields[13]?.value ? getAddFields[13]?.value : '',
        extra_field_15: getAddFields[14]?.value ? getAddFields[14]?.value : '',
        extra_field_16: getAddFields[15]?.value ? getAddFields[15]?.value : '',
        extra_field_17: getAddFields[16]?.value ? getAddFields[16]?.value : '',
        extra_field_18: getAddFields[17]?.value ? getAddFields[17]?.value : '',
        extra_field_19: getAddFields[18]?.value ? getAddFields[18]?.value : '',
        extra_field_20: getAddFields[19]?.value ? getAddFields[19]?.value : '',
        extra_field_21: getAddFields[20]?.value ? getAddFields[20]?.value : '',
        extra_field_22: getAddFields[21]?.value ? getAddFields[21]?.value : '',
        extra_field_23: getAddFields[22]?.value ? getAddFields[22]?.value : '',
        extra_field_24: getAddFields[23]?.value ? getAddFields[23]?.value : '',
        extra_field_25: getAddFields[24]?.value ? getAddFields[24]?.value : '',
        extra_field_26: getAddFields[25]?.value ? getAddFields[25]?.value : '',
        extra_field_27: getAddFields[26]?.value ? getAddFields[26]?.value : '',
        extra_field_28: getAddFields[27]?.value ? getAddFields[27]?.value : '',
        extra_field_29: getAddFields[28]?.value ? getAddFields[28]?.value : '',
        extra_field_30: getAddFields[29]?.value ? getAddFields[29]?.value : '',
        uuid_id: uuid,
        show_on_grid: true,
        work_order_type:
          workOrderData?.work_order_type ||
          defaultDropDownValues.default_work_order_type,
        browse_type: workOrderData?.browse_type || '',
      };

      const res = await createWorkOrderasync(createWorkOrderData, uuid, route);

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

  const getDefaultDropDownValues = (callTypes, Statuses, workOrderTypes) => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql('SELECT * FROM sponsor', [], async (_tx, tes) => {
          try {
            const sponsorValues = [];
            for (let i = 0; i < tes.rows.length; i++) {
              sponsorValues.push(tes.rows.item(i));
            }
            const parsedSettings = JSON.parse(
              sponsorValues[0]?.setting || '{}',
            );
            setdefaultDropDownValues(parsedSettings);

            const typeResObj = callTypes?.find(
              item =>
                item?.call_type_code === parsedSettings?.default_call_type,
            );

            const statusResObj = Statuses?.find(
              item => item?.status === parsedSettings?.default_status,
            );

            const workOrderTypesObj = workOrderTypes?.find(
              item =>
                item?.work_order_type_code ===
                parsedSettings?.default_work_order_type,
            );

            if (typeResObj === undefined) {
              setCallTypeObj({});
            } else {
              setCallTypeObj(typeResObj);
              setWorkOrderData(prev => ({
                ...prev,
                call_type_code: typeResObj.call_type_code,
              }));
              setvalidationErrors({
                ...validationErrors,
                type_Err: false,
              });

              setdropDownError(false);
            }

            if (statusResObj === undefined) {
              setStatusTypeObj({});
            } else {
              setStatusTypeObj(statusResObj);
              setWorkOrderData(prev => ({
                ...prev,
                status: statusResObj.status,
              }));
              setvalidationErrors({
                ...validationErrors,
                statusType_Err: false,
              });

              setdropDownError(false);
            }

            if (workOrderTypesObj === undefined) {
              setWorkOrderTypeObj({});
            } else {
              setWorkOrderTypeObj(workOrderTypesObj);

              setWorkOrderData(prev => ({
                ...prev,
                work_order_type: workOrderTypesObj.work_order_type_code,
              }));

              setvalidationErrors({
                ...validationErrors,
                workOrder_TypeErr: false,
              });
              setdropDownError(false);
            }

            resolve(parsedSettings);
          } catch (error) {
            setCallTypeObj({});
            setWorkOrderTypeObj({});
            setStatusTypeObj({});
            reject(error);
          }
        });
      });
    });
  };

  React.useEffect(() => {
    getAllAssignments();
    getAdditionalFields();
  }, [getAdditionalFields]);

  const getCallTypeName = (field_setup, resType) => {
    const typeObj = resType?.find(item => item?.call_type_code === field_setup);
    typeObj === undefined ? setCallTypeObj({}) : setCallTypeObj(typeObj);
    return typeObj?.call_type_code;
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
      } catch (error) {}
    },
    [Technicianname],
  );

  const customerContactEdit = contactId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM contact WHERE contact_id = ?',
          [contactId],
          (_, {rows}) => {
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
    setSelectedAddFieldDate({index: index, field_id: field_id});
    setdataChanged(true);
    handleAddFieldDateModal();
  };

  const handleAddDateConfirm = date => {
    const formattedDate = new Intl.DateTimeFormat('en-US').format(date);

    setSelectedDate(formattedDate);
    const updatedFields = getAddFields?.map((field, i) => {
      return i === selectedAddFieldDate?.index
        ? {...field, value: formattedDate}
        : field;
    });

    setDynamicFieldErrors(prevState => ({
      ...prevState,
      [selectedAddFieldDate.field_id]: false,
    }));
    handleAddFieldDateModal();
    setgetAddFields(updatedFields);
  };

  const getAdditionalFields = React.useCallback(async () => {
    setLoading(true);
    const res = await getWoAdditionalFieldsAync();

    const techId = await getUserFromStorageAsync(Strings.TECH_ID);
    let resType;

    const workOrderTyperes = await selectAllWorkOrderTypes();
    setgetWoType(workOrderTyperes);

    const stautsTyperes = await selectAllStatus();
    setstatusType(stautsTyperes);

    const callTyperes = await selectAllCallTypes();
    setwoCallType(callTyperes);

    if (route?.params?.sono) {
      const techId = await getUserFromStorageAsync(Strings.TECH_ID);
      db.transaction(tx => {
        tx.executeSql(
          `SELECT wo.*, a.*
  FROM work_order wo
  INNER JOIN assignment a
    ON wo.work_order_id = a.work_order_id
  WHERE wo.work_order_id = ?`,
          [route?.params?.sono],
          async (_txn, results) => {
            const technicianIds = [];
            try {
              if (results.rows.length > 0) {
                for (let i = 0; i < results.rows.length; i++) {
                  const workOrderDetails = results.rows.item(i);
                  technicianIds.push(workOrderDetails.technician_code);
                }
                const workOrderDetails = results.rows.item(0);

                const custDetails = await getCustDeatils(
                  workOrderDetails.customer_id,
                );

                setcustomerName(custDetails.name);
                setCustomerId(custDetails.customer_id);
                let updatedFields = [];
                if (route?.params?.type === 'Edit') {
                  const data = await getDynamicPreferences(
                    PREFERENCES.WorkOrder,
                  );
                  const parsedPreferences = JSON.parse(
                    data[0].work_order_preferences,
                  );
                  const original_fields = parsedPreferences?.filter(
                    item => !item?.additional,
                  );
                  setShowHideWoFields(original_fields);
                  const additional_fields = parsedPreferences?.filter(
                    item => item?.additional,
                  );
                  updatedFields = additional_fields?.map((field, i) => {
                    const fieldName = field?.master_field;
                    const updatedValue = workOrderDetails[fieldName] ?? '';
                    return {...field, value: updatedValue};
                  });
                  setgetAddFields(updatedFields);
                }

                const technicianId = await getTechniciansList(technicianIds);

                // const parsedTime = moment
                //   .utc(workOrderDetails.scheduled_time, 'HH:mm:ssZ')
                //   .local();

                // const parsedTime = moment(
                //   workOrderDetails.scheduled_time,
                //   'HH:mm:ssZ',
                // );

                const parsedTime = moment(
                  workOrderDetails.scheduled_time,
                  'HH:mm:ss',
                );
                const previousTime = moment(workOrderDetails.scheduled_time, [
                  'hh:mm A',
                ]).toDate();
                setPrevTime(previousTime);
                // Format the parsed time to 'hh:mm'
                const formattedTime = parsedTime.local().format('hh:mm a');

                setWorkOrderData(prevWorkOrderData => ({
                  ...prevWorkOrderData,
                  work_order_id: workOrderDetails.work_order_id,
                  sponsor_id: workOrderDetails.sponsor_id,
                  name: workOrderDetails.name,
                  status: getStatusType(
                    workOrderDetails?.status,
                    stautsTyperes,
                  ),
                  // : getStatusType(
                  //     defaultValuesRes?.default_status,
                  //     stautsTyperes,
                  //   ),
                  work_order_type: getWOTypeName(
                    workOrderDetails.work_order_type,
                    workOrderTyperes,
                  ),
                  description: workOrderDetails.description,
                  created_by: techId,
                  technician_code: technicianId,
                  call_type_code: getCallTypeName(
                    workOrderDetails.call_type_code,
                    callTyperes,
                  ),
                  customer_id: custDetails.customer_id,
                  telephone: workOrderDetails.telephone,
                  address: [
                    custDetails?.address,
                    custDetails?.city,
                    custDetails?.state,
                    custDetails?.zip_code,
                  ]
                    .filter(Boolean)
                    .join(', '),
                  reason:
                    workOrderDetails.reason === null
                      ? ''
                      : workOrderDetails.reason,
                  work_order_additional_fields:
                    route?.params?.type === 'Edit'
                      ? updatedFields
                      : getAddFields,
                  // scheduled: moment
                  //   .utc(workOrderDetails?.scheduled)
                  //   .local()
                  //   .format('YYYY-MM-DD'),

                  scheduled: moment(workOrderDetails?.scheduled)
                    .local()
                    .format('YYYY-MM-DD'),
                  scheduled_time: formattedTime,
                  contact_id:
                    workOrderDetails.contact_id > 0
                      ? workOrderDetails.contact_id
                      : 0,
                }));

                if (workOrderDetails.contact_id > 0) {
                  const Contactitem = await customerContactEdit(
                    workOrderDetails.contact_id,
                  );

                  setcustomerContact(
                    Contactitem.length > 0 ? Contactitem[0] : '',
                  );
                  setiscontactEmpty(false);
                }
              }
            } catch (error) {}
          },
          _error => {},
        );
      });
    } else {
      getTechniciansList(techId);
    }

    const defaultValuesRes = await getDefaultDropDownValues(
      callTyperes,
      stautsTyperes,
      workOrderTyperes,
    );

    // setgetAddFields(res);

    setLoading(false);
  }, [getTechniciansList, route]);

  const handleDateConfirm = date => {
    const formattedDate = date.toISOString().split('T')[0];
    setvalidationErrors(prevState => ({
      ...prevState,
      date_Err: false,
    }));
    setWorkOrderData(prev => ({
      ...prev,
      scheduled: formattedDate,
    }));
    setdataChanged(true);
    handleDatePickerModal();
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

  const getContactFromStorage = React.useCallback(item => {
    setcustomerContact(item);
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
      address: [
        item?.address,
        item?.city,
        item?.state,
        item?.zip_code,
        item?.country,
      ]
        .filter(Boolean)
        .join(', '),
      contact_id: res[0]?.contact_id ? res[0].contact_id : item?.contact_id,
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

    const updatedWorkOrderData = {...workOrderData};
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

  const woShowHideValidation = (valid_name) => {
    const item = showHideWoFields?.find((item)=>item?.master_field === valid_name);
    const check = route?.params?.type === 'Add'
            ? item?.create && item?.required
            : route?.params?.type === 'Edit'
            ? item?.edit && item?.required
            : false

    return check;
  };

  const ValidationsFun = async () => {
    setSpinnerSave(true);
    let Errormsg = 0;
    console.log(woShowHideValidation('customer_name'),showHideWoFields,'yte3hfdhvvhshv')
    if (!customername && woShowHideValidation('customer_name')) {
      setvalidationErrors(prevState => ({
        ...prevState,
        customer_NameErr: true,
      }));
      setModalErrors(prevState => [...prevState, 'Customer']);
      Errormsg = Errormsg + 1;
    }

    if (!workOrderData.name && woShowHideValidation('name')) {
      setvalidationErrors(prevState => ({
        ...prevState,
        name_Err: true,
      }));
      setModalErrors(prevState => [...prevState, 'Work Order name']);
      Errormsg = Errormsg + 1;
    }

    if (!workOrderData.address && woShowHideValidation('address')) {
      setvalidationErrors(prevState => ({
        ...prevState,
        address_Err: true,
      }));
      setModalErrors(prevState => [...prevState, 'Address']);
      Errormsg = Errormsg + 1;
    }

    if (!workOrderData.scheduled && woShowHideValidation('scheduled')) {
      setvalidationErrors(prevState => ({
        ...prevState,
        date_Err: true,
      }));
      setModalErrors(prevState => [...prevState, 'Date']);
      Errormsg = Errormsg + 1;
    }

    if (!workOrderData.scheduled_time && woShowHideValidation('scheduled_time')) {
      setvalidationErrors(prevState => ({
        ...prevState,
        time_Err: true,
      }));
      setModalErrors(prevState => [...prevState, 'Time']);
      Errormsg = Errormsg + 1;
    }

    if (Object.keys(WorkOrderTypeObj)?.length === 0 && woShowHideValidation('work_order_type')) {
      setvalidationErrors(prevState => ({
        ...prevState,
        workOrder_TypeErr: true,
      }));
      setModalErrors(prevState => [...prevState, 'Work Order type']);
      Errormsg = Errormsg + 1;
    }

    if (Object.keys(StatusTypeObj).length === 0 && woShowHideValidation('status')) {
      setvalidationErrors(prevState => ({
        ...prevState,
        statusType_Err: true,
      }));
      setModalErrors(prevState => [...prevState, 'Status type']);
      Errormsg = Errormsg + 1;
    }

    if (Object.keys(CallTypeObj).length === 0 && woShowHideValidation('call_type_code')) {
      setvalidationErrors(prevState => ({
        ...prevState,
        type_Err: true,
      }));
      setModalErrors(prevState => [...prevState, 'Call type']);
      Errormsg = Errormsg + 1;
    }
    if (!workOrderData.description && woShowHideValidation('description')) {
      setvalidationErrors(prevState => ({
        ...prevState,
        note_Err: true,
      }));
      setModalErrors(prevState => [...prevState, 'Description']);
      Errormsg = Errormsg + 1;
    }

    if (!workOrderData.reason && woShowHideValidation('reason')) {
      setvalidationErrors(prevState => ({
        ...prevState,
        reason_Err: true,
      }));
      setModalErrors(prevState => [...prevState, 'Reason']);
      Errormsg = Errormsg + 1;
    }

    if (
      (workOrderData.technician_code.length === 0 ||
      workOrderData.technician_code.length === undefined) && woShowHideValidation('technician_code')
    ) {
      setvalidationErrors(prevState => ({
        ...prevState,
        technician_Err: true,
      }));
      setModalErrors(prevState => [...prevState, 'Technician']);
      Errormsg = Errormsg + 1;
    }

    if (workOrderData.contact_id === 0) {
      setiscontactEmpty(true);
      setModalErrors(prevState => [...prevState, 'Contact']);
      Errormsg = Errormsg + 1;
    }

    getAddFields.forEach(item => {
      if (item.required && !item.value) {
        setDynamicFieldErrors(prevState => ({
          ...prevState,
          [item.field_id]: true,
        }));
        setModalErrors(prevState => [...prevState, item?.name]);
        Errormsg = Errormsg + 1;
      }
    });

    if (Errormsg > 0) {
      setSpinnerSave(false);
      setErrorModal(true);
      return Errormsg;
    } else {
      const res = await CreateWoFun();
      saveFlagForTabRender(true);
      if (res.success) {
        SubNavigation({
          to: TOP_TABS_NAVIGATION,
          screen: Strings.DETAILS,
          params: {
            sono: res?.data?.workOrderResponse?.data?.work_order_id || 0,
            interfacenumber:
              res?.data?.workOrderResponse?.data?.interface_number || 0,
            custNo: res?.data?.workOrderResponse?.data?.customer_id || 0,
            customerName: customername,
            customerDesc: res?.data?.workOrderResponse?.data?.note || '',
            jobStatus: res?.data?.workOrderResponse?.data?.status || 'No Staus',
            cookies: res?.data?.workOrderResponse?.data?.cookies || '',
            woObject: workOrderData,
            route: route?.params?.route ? route?.params?.route : {},
            screen: route?.params?.screen ? route?.params?.screen : '',
            from_screen: route?.params?.from_screen,
          },
          navigation: navigation,
        });
        setSpinnerSave(false);
        setdataChanged(false);
      } else {
        setSpinnerSave(false);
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
        <Text style={{color: Colors.black}}>{item.work_order_type_code}</Text>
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
        <Text style={{color: Colors.black}}>{item.status}</Text>
      </View>
    );
  };

  const renderCallType = (item, index, _isSelected) => {
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem(orientation)}>
        <Text style={{color: Colors.black}}>{item?.call_type_code}</Text>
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
      } catch (error) {}
    };
    fetchData();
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
      const today = new Date();
      const formattedDate = today.toISOString().split('T')[0];

      setWorkOrderData(prev => ({
        ...prev,
        scheduled: formattedDate,
      }));
    }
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
      // const now = new Date();
      // const hour = now.getHours();
      // const minute = now.getMinutes();

      // const roundedMinute = Math.floor(minute / 10) * 10;

      // const roundedDate = new Date(now);
      // roundedDate.setMinutes(roundedMinute);
      // roundedDate.setSeconds(0);
      // roundedDate.setMilliseconds(0);

      // const formattedTime = roundedDate.toTimeString().split(' ')[0];

      // const times = convertTo12HourFormat(formattedTime);
      // const suffix = hour >= 12 ? 'PM' : 'AM';
      // const finalTime = `${times} ${suffix}`;
      const finalTime = moment().format('hh:mm A');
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
    /*  try{
 const ai = new GoogleGenAI({ apiKey: "AIzaSyA_sVYR4A8Ffzqu1smTtA1YeCtrzNEVrqM" });
    
    const aiObject = {
      "name": workOrderData?.name,
      "reason": workOrderData?.reason,
      "description": workOrderData?.description
    }
    const response = await ai.models.generateContent(
      {
        model: "gemini-2.0-flash",
        contents: `
          I will give you a JSON and I need that you paraphrase each field avoiding bad words. 
          The response needs to be only a JSON. 
          This is the JSON: ${JSON.stringify(aiObject)}
          `,
      });
      console.log('response: ', response)
    }catch(err){
      console.log('err: ', err)
    } */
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
    } catch (e) {}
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
            scrollRef.current.scrollTo({y: py, animated: true});
          });
        } else if (fieldRef.y !== undefined) {
          scrollRef.current.scrollTo({y: fieldRef.y, animated: true});
        }
      }
    }, 300);
  };

  const getPlaceholder = controlType => {
    const placeholders = {
      numeric: 'Enter Numeric Value',
      integer: 'Enter Numbers',
      Character: 'Enter Text',
      date: 'Select Date',
    };
    return placeholders[controlType] || 'Enter Value';
  };

  const getKeyboardType = controlType => {
    const keyboardTypes = {
      numeric: 'numeric',
      integer: 'phone-pad',
    };
    return keyboardTypes[controlType] || 'default';
  };

  const handleBackButtonModal = () => {
    if (dataChanged === true) {
      setVisible(true);
    } else {
      navigation.goBack();
    }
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
      setOpenAboveMap(prev => ({...prev, [label]: false}));
      return;
    }

    ref.current.measureInWindow?.((x, y, width, height) => {
      // const screenHeight = Dimensions.get('window').height;
      const spaceBelow = DimensionsHeight - (y + height); // space below input
      const shouldOpenAbove = spaceBelow < 150; // threshold

      setOpenAboveMap(prev => ({...prev, [label]: shouldOpenAbove}));

      // Now scroll to input
      shouldOpenAbove ? null : scrollToTarget(ref);
    });
  };

  const handleAdditDropdownOpen = (label, ref) => {
    if (!label || !ref) {
      // scrollToOriginal();
      setOpenAboveMap(prev => ({...prev, [label]: false}));
      return;
    }

    ref?.measureInWindow?.((x, y, width, height) => {
      // const screenHeight = Dimensions.get('window').height;
      const spaceAbove = y;
      const spaceBelow = DimensionsHeight - (y + height); // space below input
      const shouldOpenAbove = spaceAbove > spaceBelow;
      setHeightHandlerValues({spaceAbove, spaceBelow});
      setOpenAboveMap(prev => ({...prev, [label]: shouldOpenAbove}));

      // Now scroll to input
      shouldOpenAbove ? null : scrollToTargetForAddlitonalDropdown(ref);
    });
  };

  const scrollToOriginal = () => {
    scrollRef.current?.scrollTo({y: 0, animated: true});
  };

  const scrollToTarget = ref => {
    if (!ref?.current || !scrollRef?.current) return;
    InteractionManager.runAfterInteractions(() => {
      ref.current.measureLayout(
        scrollRef.current,
        (x, y) => {
          scrollRef.current.scrollTo({y, animated: true});
        },
        err => console.warn('measureLayout error', err),
      );
    });
  };

  const scrollToTargetForAddlitonalDropdown = viewRef => {
    if (!viewRef || !scrollRef?.current) return;

    InteractionManager.runAfterInteractions(() => {
      viewRef.measureLayout(
        scrollRef.current,
        (x, y) => {
          scrollRef.current.scrollTo({y, animated: true});
        },
        err => console.warn('measureLayout error', err),
      );
    });
  };

  React.useEffect(() => {
    const fetchPreferences = async () => {
      if (route?.params?.type === 'Add') {
        try {
          const data = await getDynamicPreferences(PREFERENCES.WorkOrder);
          console.log(data, 'line1406>>>>>>>>');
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
          console.log(parsedPreferences, 'parsedPreferences>>>>>>>');

          const original_fields = parsedPreferences?.filter(
            item => !item?.additional,
          );
          console.log(original_fields, 'original_fields>>>>>>>>>>');
          setShowHideWoFields(original_fields);
          setWorkOrderData(prev => ({
            ...prev,
            address:
              original_fields?.find(i => i?.master_field === 'address')
                ?.default_value || '',
            name:
              original_fields?.find(i => i?.master_field === 'name')
                ?.default_value || '',
            reason:
              original_fields?.find(i => i?.master_field === 'reason')
                ?.default_value || '',
            description:
              original_fields?.find(i => i?.master_field === 'description')
                ?.default_value || '',
          }));
          const additional_fields = parsedPreferences?.filter(
            item => item?.additional,
          );
          console.log(additional_fields, 'additional_fields>>>>>>>>>>');
          setgetAddFields(
            additional_fields?.map(item => ({
              ...item,
              value: item?.default_value || '',
            })),
          );
          setWorkOrderData(prevWorkOrderData => ({
            ...prevWorkOrderData,
            work_order_additional_fields: additional_fields,
          }));
        } catch (err) {
          console.error('Error while fetching preferences:', err);
        }
      }
    };

    fetchPreferences();
  }, [route?.params?.type]);

  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: bgColorHandle ? 'rgba(0,0,0,.2)' : '#fff',
      }}>
      {console.log(showHideWoFields, 'showHideWoFields>>>>>')}
      <View style={CreateWoUiStyles.mainView}>
        <TouchableOpacity
          onPress={handleBackButtonModal}
          disabled={Boolean(activeDropdownId)}>
          <View style={CreateWoUiStyles.emailIcon}>
            <Image
              source={EMAIL_ICON}
              style={{
                height: increaseIconSize(IconSizes.LARGE, iconSize),
                width: increaseIconSize(IconSizes.LARGE, iconSize),
              }}
            />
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
          disabled={Boolean(activeDropdownId)}>
          <View style={CreateWoUiStyles.emailIcon}>
            <Image
              source={AI_ICON}
              style={{
                height: increaseIconSize(IconSizes.LARGE, iconSize),
                width: increaseIconSize(IconSizes.LARGE, iconSize),
              }}
            />
          </View>
        </TouchableOpacity>

        <View style={CreateWoUiStyles.savebtn}>
          {!spinnerSave ? (
            <TouchableOpacity
              onPress={woValidationFun}
              disabled={Boolean(activeDropdownId)}>
              <Icon
                name={'save'}
                size={increaseIconSize(IconSizes.SMALL, iconSize)}
                color={'black'}
              />
            </TouchableOpacity>
          ) : (
            <WorkflowSaveLoader />
          )}
        </View>
      </View>

      <View style={CreateWoUiStyles.verticalLine} />

      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps={'handled'}
        automaticallyAdjustKeyboardInsets={TransactionTable_Values}>
        <TouchableWithoutFeedback>
          <View>
            <View style={CreateWoUiStyles.scrollTopView}>
              <ScrollView
                nestedScrollEnabled={true}
                keyboardShouldPersistTaps={'handled'}>
                <TouchableWithoutFeedback>
                  <View>
                    <TouchableOpacity
                      onPress={WoExpandedFun}
                      disabled={Boolean(activeDropdownId)}>
                      <View style={CreateWoUiStyles.InfoView}>
                        <View>
                          <Image
                            source={INFO_ICON}
                            style={CreateWoUiStyles.infoImg(iconSize)}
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
                        {showHideWoFields?.some(
                          item =>
                            item?.master_field === 'customer_name' &&
                            ((route?.params?.type === 'Add' && item?.create) ||
                              (route?.params?.type === 'Edit' && item?.edit)),
                        ) && (
                          <View
                            style={CreateWoUiStyles.custEquipNbrView}
                            onLayout={event => {
                              fieldRefs.current[workorderErrorModal.CUSTOMER] =
                                event.nativeEvent.layout;
                            }}>
                            <View style={{flexDirection: 'row'}}>
                              <Text
                                style={CreateWoUiStyles.headingText(fontSize)}>
                                {showHideWoFields?.find(
                                  i => i?.master_field === 'customer_name',
                                )?.name || createworkorderUI_keys.Customer_Name}
                              </Text>
                              {showHideWoFields?.find(
                                i => i?.master_field === 'customer_name',
                              )?.required && (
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
                                style={CreateWoUiStyles.custnameInputView(
                                  validationErrors.customer_NameErr,
                                  customerInputHeights,
                                  orientation,
                                )}>
                                <View style={CreateWoUiStyles.textinputIcon}>
                                  <TextInput
                                    style={[
                                      CreateWoUiStyles.custEquipNbrInput(
                                        fontSize,
                                      ),
                                      {height: customerInputHeights},
                                    ]}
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
                                                'customer_name',
                                            )?.default_value
                                        : showHideWoFields?.find(
                                            i =>
                                              i?.master_field ===
                                              'customer_name',
                                          )?.default_value
                                    }
                                    onContentSizeChange={e => {
                                      if (customername?.length > 0) {
                                        setCustomerInputHeights(
                                          17 + e.nativeEvent.contentSize.height,
                                        );
                                      } else {
                                        setCustomerInputHeights(36);
                                      }
                                    }}
                                  />
                                  <View style={CreateWoUiStyles.edgeiconStyle}>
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
                        {showHideWoFields?.some(
                          item =>
                            item?.master_field === 'name' &&
                            ((route?.params?.type === 'Add' && item?.create) ||
                              (route?.params?.type === 'Edit' && item?.edit)),
                        ) && (
                          <View
                            style={CreateWoUiStyles.custEquipNbrView}
                            onLayout={event => {
                              fieldRefs.current[
                                workorderErrorModal.WORKORDERNAME
                              ] = event.nativeEvent.layout;
                            }}>
                            <View style={{flexDirection: 'row'}}>
                              <Text
                                style={CreateWoUiStyles.headingText(fontSize)}>
                                {showHideWoFields?.find(
                                  i => i?.master_field === 'name',
                                )?.name || createworkorderUI_keys.Name}
                              </Text>
                              {showHideWoFields?.find(
                                i => i?.master_field === 'name',
                              )?.required && (
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              )}
                            </View>
                            <View
                              style={CreateWoUiStyles.wonameInputView(
                                validationErrors.name_Err,
                                inputnameHeights,
                                orientation,
                              )}>
                              <View style={CreateWoUiStyles.textinputIcon}>
                                <TextInput
                                  style={[
                                    CreateWoUiStyles.custEquipNbrInput(
                                      fontSize,
                                      orientation,
                                    ),
                                    {height: inputnameHeights},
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
                                        17 + e.nativeEvent.contentSize.height,
                                      );
                                    } else {
                                      setInputnameHeights(36);
                                    }
                                  }}
                                />
                              </View>
                            </View>
                          </View>
                        )}
                        {/* address View */}
                        {showHideWoFields?.some(
                          item =>
                            item?.master_field === 'address' &&
                            ((route?.params?.type === 'Add' && item?.create) ||
                              (route?.params?.type === 'Edit' && item?.edit)),
                        ) && (
                          <View
                            style={CreateWoUiStyles.custEquipNbrView}
                            onLayout={event => {
                              fieldRefs.current[workorderErrorModal.ADDRESS] =
                                event.nativeEvent.layout;
                            }}>
                            <View style={{flexDirection: 'row'}}>
                              <Text
                                style={CreateWoUiStyles.headingText(fontSize)}>
                                {showHideWoFields?.find(
                                  i => i?.master_field === 'address',
                                )?.name || createworkorderUI_keys.Address}
                              </Text>
                              {showHideWoFields?.find(
                                i => i?.master_field === 'address',
                              )?.required && (
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              )}
                            </View>
                            <View
                              style={CreateWoUiStyles.custdiscInputView(
                                validationErrors.address_Err,
                                addressInputHeights,
                                orientation,
                              )}>
                              <View style={CreateWoUiStyles.textinputIcon}>
                                <ScrollView
                                  style={{flex: 1}}
                                  keyboardShouldPersistTaps={'handled'}>
                                  <TextInput
                                    style={[
                                      CreateWoUiStyles.custEquipNbrInput(
                                        fontSize,
                                      ),
                                      {height: addressInputHeights},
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
                                      if (workOrderData.address?.length > 0) {
                                        setAddressInputHeights(
                                          17 + e.nativeEvent.contentSize.height,
                                        );
                                      } else {
                                        setAddressInputHeights(36);
                                      }
                                    }}
                                  />
                                </ScrollView>
                                <View style={CreateWoUiStyles.edgeiconStyle}>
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
                        {/* //Date View  */}
                        {showHideWoFields?.some(
                          item =>
                            item?.master_field === 'scheduled' &&
                            ((route?.params?.type === 'Add' && item?.create) ||
                              (route?.params?.type === 'Edit' && item?.edit)),
                        ) && (
                          <View
                            style={CreateWoUiStyles.custEquipNbrView}
                            onLayout={event => {
                              fieldRefs.current[workorderErrorModal.DATE] =
                                event.nativeEvent.layout;
                            }}>
                            <View style={{flexDirection: 'row'}}>
                              <Text
                                style={CreateWoUiStyles.headingText(fontSize)}>
                                {showHideWoFields?.find(
                                  i => i?.master_field === 'scheduled',
                                )?.name || createworkorderUI_keys.Date}
                              </Text>
                              {showHideWoFields?.find(
                                i => i?.master_field === 'scheduled',
                              )?.required && (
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
                                style={CreateWoUiStyles.custdateInputView(
                                  validationErrors.date_Err,
                                  orientation,
                                )}>
                                <View style={CreateWoUiStyles.textinputIcon}>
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
                                    // value={
                                    //   workOrderData.scheduled
                                    //     ? convertToDateFormat(
                                    //         workOrderData.scheduled,
                                    //       )
                                    //     : scheduledDateFun()
                                    // }
                                    value={
                                      route?.params?.type === 'Add'
                                        ? (workOrderData?.scheduled &&
                                            convertToDateFormat(
                                              workOrderData.scheduled,
                                            )) ||
                                          scheduledDateFun() ||
                                          showHideWoFields?.find(
                                            i =>
                                              i?.master_field === 'scheduled',
                                          )?.default_value ||
                                          ''
                                        : showHideWoFields?.find(
                                            i =>
                                              i?.master_field === 'scheduled',
                                          )?.default_value || ''
                                    }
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
                              </View>
                            </TouchableOpacity>
                          </View>
                        )}
                        {/* time errr */}
                        {showHideWoFields?.some(
                          item =>
                            item?.master_field === 'scheduled_time' &&
                            ((route?.params?.type === 'Add' && item?.create) ||
                              (route?.params?.type === 'Edit' && item?.edit)),
                        ) && (
                          <View
                            style={CreateWoUiStyles.custEquipNbrView}
                            onLayout={event => {
                              fieldRefs.current[workorderErrorModal.TIME] =
                                event.nativeEvent.layout;
                            }}>
                            <View style={{flexDirection: 'row'}}>
                              <Text
                                style={CreateWoUiStyles.headingText(fontSize)}>
                                {showHideWoFields?.find(
                                  i => i?.master_field === 'scheduled_time',
                                )?.name || createworkorderUI_keys.Time}
                              </Text>
                              {showHideWoFields?.find(
                                i => i?.master_field === 'scheduled_time',
                              )?.required && (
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
                                style={CreateWoUiStyles.custtimeInputView(
                                  validationErrors.time_Err,
                                  orientation,
                                )}>
                                <View style={CreateWoUiStyles.textinputIcon}>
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
                                    // value={
                                    //   workOrderData.scheduled_time
                                    //     ? convertTo12HourFormat(
                                    //         workOrderData.scheduled_time,
                                    //       )
                                    //     : scheduledTimeFun()
                                    // }
                                    value={
                                      route?.params?.type === 'Add'
                                        ? workOrderData?.scheduled_time
                                          ? convertTo12HourFormat(
                                              workOrderData?.scheduled_time,
                                            )
                                          : scheduledTimeFun() ||
                                            showHideWoFields?.find(
                                              i =>
                                                i?.master_field ===
                                                'scheduled_time',
                                            )?.default_value ||
                                            ''
                                        : showHideWoFields?.find(
                                            i =>
                                              i?.master_field ===
                                              'scheduled_time',
                                          )?.default_value || ''
                                    }
                                  />
                                  <View style={CreateWoUiStyles.edgeiconStyle}>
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

                        {showHideWoFields?.some(
                          item =>
                            item?.master_field === 'work_order_type' &&
                            ((route?.params?.type === 'Add' && item?.create) ||
                              (route?.params?.type === 'Edit' && item?.edit)),
                        ) && (
                          <CustomSearchDropdown
                            isLabelRequired={true}
                            ref={dropdownRefs.workOrderType}
                            data={getWoType}
                            // dropDownLabel={
                            //   createworkorderUI_keys.WorkOrder_Type
                            // }
                            dropDownLabel={
                              showHideWoFields?.find(
                                i => i?.master_field === 'work_order_type',
                              )?.name || createworkorderUI_keys.WorkOrder_Type
                            }
                            dropdownIdLabel={'work_order_type_id'}
                            dropdownNameLabel={'work_order_type_code'}
                            isHighlight={validationErrors.workOrder_TypeErr}
                            isRequired={
                              showHideWoFields?.find(
                                i => i?.master_field === 'work_order_type',
                              )?.required
                            }
                            // value={WorkOrderTypeObj?.['work_order_type_code']}
                            value={
                              route?.params?.type === 'Add'
                                ? WorkOrderTypeObj?.['work_order_type_code']
                                  ? WorkOrderTypeObj?.['work_order_type_code']
                                  : showHideWoFields?.find(
                                      i =>
                                        i?.master_field === 'work_order_type',
                                    )?.default_value
                                : showHideWoFields?.find(
                                    i => i?.master_field === 'work_order_type',
                                  )?.default_value
                            }
                            placeholder={createworkorderUI_keys.Select_WoType}
                            activeDropdownId={activeDropdownId}
                            setActiveDropdownId={setActiveDropdownId}
                            openAbove={
                              openAboveMap[
                                createworkorderUI_keys.WorkOrder_Type
                              ]
                            } // Pass it in
                            onDropDownActive={label => {
                              handleBgColorForDropDown(label);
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
                            dropdownMargin={16}
                          />
                        )}
                        {/* Status view */}
                        {showHideWoFields?.some(
                          item =>
                            item?.master_field === 'status' &&
                            ((route?.params?.type === 'Add' && item?.create) ||
                              (route?.params?.type === 'Edit' && item?.edit)),
                        ) && (
                          <CustomSearchDropdown
                            isLabelRequired={true}
                            ref={dropdownRefs.status}
                            data={statusType}
                            dropDownLabel={
                              showHideWoFields?.find(
                                i => i?.master_field === 'status',
                              )?.name || createworkorderUI_keys.WorkOrder_Status
                            }
                            dropdownIdLabel={'status_id'}
                            dropdownNameLabel={'status'}
                            isHighlight={validationErrors.statusType_Err}
                            isRequired={
                              showHideWoFields?.find(
                                i => i?.master_field === 'status',
                              )?.required
                            }
                            value={
                              route?.params?.type === 'Add'
                                ? StatusTypeObj?.['status']
                                  ? StatusTypeObj?.['status']
                                  : showHideWoFields?.find(
                                      i => i?.master_field === 'status',
                                    )?.default_value
                                : showHideWoFields?.find(
                                    i => i?.master_field === 'status',
                                  )?.default_value
                            }
                            placeholder={createworkorderUI_keys.Select_WoStatus}
                            activeDropdownId={activeDropdownId}
                            setActiveDropdownId={setActiveDropdownId}
                            openAbove={
                              openAboveMap[
                                createworkorderUI_keys.WorkOrder_Status
                              ]
                            } // Pass it in
                            onDropDownActive={label => {
                              handleBgColorForDropDown(label);
                              handleDropdownOpen(label, dropdownRefs.status);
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
                            dropdownMargin={16}
                          />
                        )}

                        {/* calltypestatus */}
                        {showHideWoFields?.some(
                          item =>
                            item?.master_field === 'call_type_code' &&
                            ((route?.params?.type === 'Add' && item?.create) ||
                              (route?.params?.type === 'Edit' && item?.edit)),
                        ) && (
                          <CustomSearchDropdown
                            isLabelRequired={true}
                            ref={dropdownRefs.callType}
                            data={woCallType}
                            dropDownLabel={
                              showHideWoFields?.find(
                                i => i?.master_field === 'call_type_code',
                              )?.name ||
                              createworkorderUI_keys.WorkOrder_CallTypes
                            }
                            dropdownIdLabel={'call_type_id'}
                            dropdownNameLabel={'call_type_code'}
                            isHighlight={validationErrors.type_Err}
                            isRequired={
                              showHideWoFields?.find(
                                i => i?.master_field === 'call_type_code',
                              )?.required
                            }
                            value={
                              route?.params?.type === 'Add'
                                ? CallTypeObj?.['call_type_code']
                                  ? CallTypeObj?.['call_type_code']
                                  : showHideWoFields?.find(
                                      i => i?.master_field === 'call_type_code',
                                    )?.default_value
                                : showHideWoFields?.find(
                                    i => i?.master_field === 'call_type_code',
                                  )?.default_value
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
                              handleDropdownOpen(label, dropdownRefs.callType);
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
                            dropdownMargin={16}
                          />
                        )}
                        {console.log(workOrderData, 'workOrderData')}
                        {/* {reason view} */}
                        {showHideWoFields?.some(
                          item =>
                            item?.master_field === 'reason' &&
                            ((route?.params?.type === 'Add' && item?.create) ||
                              (route?.params?.type === 'Edit' && item?.edit)),
                        ) && (
                          <View
                            style={CreateWoUiStyles.custEquipNbrView}
                            onLayout={event => {
                              fieldRefs.current[workorderErrorModal.REASON] =
                                event.nativeEvent.layout;
                            }}>
                            <View style={{flexDirection: 'row'}}>
                              <Text
                                style={CreateWoUiStyles.headingText(fontSize)}>
                                {showHideWoFields?.find(
                                  i => i?.master_field === 'reason',
                                )?.name || createworkorderUI_keys.Reason}
                              </Text>
                              {showHideWoFields?.find(
                                i => i?.master_field === 'reason',
                              )?.required && (
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              )}
                            </View>

                            <View
                              style={CreateWoUiStyles.custReasonView(
                                validationErrors.reason_Err,
                                orientation,
                              )}>
                              <View style={CreateWoUiStyles.textinputIcon}>
                                <TextInput
                                  multiline={true}
                                  maxLength={20}
                                  editable={!Boolean(activeDropdownId)}
                                  style={[
                                    CreateWoUiStyles.custEquipNbrInput(
                                      fontSize,
                                    ),
                                  ]}
                                  placeholder={
                                    createworkorderUI_keys.Reason_Placeholder
                                  }
                                  placeholderTextColor={Colors.black}
                                  value={String(workOrderData?.reason)}
                                  onChangeText={text => {
                                    setWorkOrderData(prev => ({
                                      ...prev,
                                      reason: text,
                                    }));
                                    setvalidationErrors(prevState => ({
                                      ...prevState,
                                      reason_Err: false,
                                    }));
                                    setdataChanged(true);
                                  }}
                                />
                              </View>
                            </View>
                          </View>
                        )}
                        {/* //Description */}
                        {showHideWoFields?.some(
                          item =>
                            item?.master_field === 'description' &&
                            ((route?.params?.type === 'Add' && item?.create) ||
                              (route?.params?.type === 'Edit' && item?.edit)),
                        ) && (
                          <View
                            style={CreateWoUiStyles.custEquipNbrView}
                            onLayout={event => {
                              fieldRefs.current[
                                workorderErrorModal.DESCRIPTION
                              ] = event.nativeEvent.layout;
                            }}>
                            <View style={{flexDirection: 'row'}}>
                              <Text
                                style={CreateWoUiStyles.headingText(fontSize)}>
                                {showHideWoFields?.find(
                                  i => i?.master_field === 'description',
                                )?.name || createworkorderUI_keys.Description}
                              </Text>
                              {showHideWoFields?.find(
                                i => i?.master_field === 'description',
                              )?.required && (
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              )}
                            </View>

                            <View
                              style={CreateWoUiStyles.custdiscInputView(
                                validationErrors.note_Err,
                                inputHeights,
                                orientation,
                              )}>
                              <View style={CreateWoUiStyles.textinputIcon}>
                                <TextInput
                                  style={[
                                    CreateWoUiStyles.custEquipNbrInput(
                                      fontSize,
                                    ),
                                    {height: inputHeights},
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
                                    if (workOrderData.description?.length > 0) {
                                      setInputHeights(
                                        17 + e.nativeEvent.contentSize.height,
                                      );
                                    } else {
                                      setInputHeights(36);
                                    }
                                  }}
                                />
                              </View>
                            </View>
                          </View>
                        )}
                        {/* technician err */}
                        {showHideWoFields?.some(
                          item =>
                            item?.master_field === 'technician_code' &&
                            ((route?.params?.type === 'Add' && item?.create) ||
                              (route?.params?.type === 'Edit' && item?.edit)),
                        ) && (
                          <View
                            style={CreateWoUiStyles.custEquipNbrView}
                            onLayout={event => {
                              fieldRefs.current[
                                workorderErrorModal.TECHNICIAN
                              ] = event.nativeEvent.layout;
                            }}>
                            <View style={{flexDirection: 'row'}}>
                              <Text
                                style={CreateWoUiStyles.headingText(fontSize)}>
                                {showHideWoFields?.find(
                                  i => i?.master_field === 'technician_code',
                                )?.name || createworkorderUI_keys.Technicians}
                              </Text>
                              {showHideWoFields?.find(
                                i => i?.master_field === 'technician_code',
                              )?.required && (
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              )}
                            </View>

                            <TouchableOpacity
                              onPress={handleAllTechnicians}
                              disabled={Boolean(activeDropdownId)}>
                              <View
                                style={CreateWoUiStyles.custTechNameView(
                                  validationErrors.technician_Err,
                                  orientation,
                                )}>
                                <View style={CreateWoUiStyles.textinputIcon}>
                                  <TextInput
                                    editable={false}
                                    multiline={true}
                                    style={[
                                      CreateWoUiStyles.custEquipNbrInput(
                                        fontSize,
                                      ),
                                      {
                                        height: inputHeight,
                                      },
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
                                                'technician_code',
                                            )?.default_value
                                        : showHideWoFields?.find(
                                            i =>
                                              i?.master_field ===
                                              'technician_code',
                                          )?.default_value
                                    }
                                    onContentSizeChange={e => {
                                      if (Technicianname.length > 0) {
                                        setInputHeight(
                                          17 + e.nativeEvent.contentSize.height,
                                        );
                                      } else {
                                        setInputHeight(36);
                                      }
                                    }}
                                  />
                                  <View style={CreateWoUiStyles.edgeiconStyle}>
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
                            <Image
                              source={CONTACT_ICON}
                              style={{
                                height: increaseIconSize(
                                  IconSizes.LARGE,
                                  iconSize,
                                ),
                                width: increaseIconSize(
                                  IconSizes.LARGE,
                                  iconSize,
                                ),
                              }}
                            />

                            <View style={{flexDirection: 'row', marginLeft: 5}}>
                              <Text
                                style={CreateWoUiStyles.headingText(fontSize)}>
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
                                  onPress={handleCustomerContacts}
                                  disabled={Boolean(activeDropdownId)}>
                                  <Image
                                    source={ADD_MAIN}
                                    style={{
                                      height: increaseIconSize(
                                        IconSizes.VERYSMALL,
                                        iconSize,
                                      ),
                                      width: increaseIconSize(
                                        IconSizes.VERYSMALL,
                                        iconSize,
                                      ),
                                    }}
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
                    <View></View>

                    {iscontactEmpty ? (
                      <View style={CreateWoUiStyles.custEquipNbrView}>
                        <Text
                          style={CreateWoUiStyles.headingcontactText(fontSize)}>
                          Atleast one contact is required.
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
                              <View style={CreateWoUiStyles.custEquipNbrView}>
                                <Text
                                  style={CreateWoUiStyles.headingText(
                                    fontSize,
                                  )}>
                                  Please input a customer in order to pull up
                                  any data or input a new contact.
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
                                  orientation,
                                )}>
                                <View>
                                  <View style={CreateWoUiStyles.contactRow}>
                                    <View style={CreateWoUiStyles.rowView}>
                                      <TouchableOpacity
                                        onPress={handleAllContactModal}
                                        disabled={Boolean(activeDropdownId)}>
                                        <View style={CreateWoUiStyles.iconImg}>
                                          {customerContact?.picture ? (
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
                                            <Image
                                              source={require('../../../../assets/Images/ChatUser.png')}
                                              style={WoDetailsStyles.contactUserImg(
                                                iconSize,
                                              )}
                                            />
                                          )}
                                        </View>
                                      </TouchableOpacity>
                                      <View
                                        style={
                                          CreateWoUiStyles.customerNameView
                                        }>
                                        <Text
                                          style={CreateWoUiStyles.headingTextNAME(
                                            fontSize,
                                          )}>
                                          {customerContact?.name
                                            ? customerContact?.name
                                            : `${customerContact.first_name} ${customerContact.last_name}`}
                                        </Text>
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
                                      </View>
                                    </View>
                                    <View
                                      style={CreateWoUiStyles.mainContactView}>
                                      {customerContact?.telephone ? (
                                        <Image
                                          resizeMode="contain"
                                          source={require('../../../../assets/Images/Callimg.png')}
                                          style={CreateWoUiStyles.callImg(
                                            iconSize,
                                          )}
                                        />
                                      ) : (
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
                                      <Image
                                        resizeMode="contain"
                                        source={require('../../../../assets/Images/Chatbubbleimg.png')}
                                        style={CreateWoUiStyles.chatIcon(
                                          iconSize,
                                        )}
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

                    <TouchableOpacity
                      onPress={() => setAddFieldsExpanded(!AddFieldsExpanded)}
                      disabled={Boolean(activeDropdownId)}>
                      <View style={CreateWoUiStyles.InfoView}>
                        <View>
                          <Image source={FIELD_ICON} />
                        </View>
                        <Text style={CreateWoUiStyles.InfoText(fontSize)}>
                          {createworkorderUI_keys.Additional_Fields}:
                        </Text>
                        <View style={CreateWoUiStyles.MarginProp}>
                          <Text style={CreateWoUiStyles.StarMandate}>*</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                    {AddFieldsExpanded === true && (
                      <View>
                        {getAddFields
                          .sort((a, b) => a.field_id - b.field_id)
                          ?.map((item, index) => (
                            <>
                              {item?.additional && (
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
                                  ]}>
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
                                    </View>
                                  </View>
                                  {item?.additional === true && (
                                    <View>
                                      <Text>:</Text>
                                    </View>
                                  )}
                                  <View
                                    style={{marginBottom: 5, marginLeft: 3}}>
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
                                    Number(item?.browse) > 0 ? (
                                      <View
                                        style={{
                                          marginLeft: 10,
                                          marginTop: 4,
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
                                            setDropdownZIndex(bool);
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
                                        />
                                      </View>
                                    ) : (
                                      item?.additional === true &&
                                      item?.name && (
                                        <View
                                          style={CreateWoUiStyles.custAdditionalFields(
                                            dynamicFieldErrors[item.field_id],
                                            orientation,
                                          )}>
                                          <View
                                            style={
                                              CreateWoUiStyles.textinputIcon
                                            }>
                                            {item.control_type !== 'date' ? (
                                              <TextInput
                                                multiline={true}
                                                maxLength={50}
                                                style={[
                                                  CreateWoUiStyles.custEquipNbrInput(
                                                    fontSize,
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
                                              />
                                            ) : (
                                              <TouchableOpacity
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
                                                    height: 36,
                                                  }}>
                                                  <Icon
                                                    name="calendar"
                                                    size={18}
                                                    color="gray"
                                                  />
                                                  <Text
                                                    style={{
                                                      marginRight: 8,
                                                      marginTop: 2,

                                                      fontSize:
                                                        increaseFontSize(
                                                          FontsValues.SMALL,
                                                          fontSize,
                                                        ),
                                                      color:
                                                        item?.value ||
                                                        item?.default_value
                                                          ? '#000'
                                                          : Colors.black,
                                                    }}>
                                                    {' '}
                                                    {/* Add margin for spacing */}
                                                    {item?.value
                                                      ? item.value
                                                      : 'Select Date'}
                                                  </Text>

                                                  {/* Adjust icon size and color */}
                                                </View>
                                              </TouchableOpacity>
                                            )}
                                          </View>
                                        </View>
                                      )
                                    )}
                                  </View>
                                </View>
                              )}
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

      <CreateWoSaveDiscardModal
        isVisible={isVisible}
        onClose={() => setVisible(false)}
        route={route}
        navigation={navigation}
      />

      <WorkOrderErrorModal
        errorModal={errorModal}
        HandleCloseErrorModal={HandleCloseErrorModal}
        dynamicFieldErrors={dynamicFieldErrors}
        modalErrors={modalErrors}
        onErrorPress={handleErrorPress}
      />

      <AIModal
        isVisible={visibleAI}
        workOrderData={workOrderData}
        onClose={() => setVisibleAI(false)}
        onDiscard={() => setVisibleAI(false)}
        onSave={handleModalSave}
        route={route}
        navigation={navigation}
      />

      <DateTimePickerModal
        isVisible={datePickerStatus}
        mode={Strings.DATEE}
        onConfirm={handleDateConfirm}
        date={new Date(workOrderData?.scheduled || previousDate)}
        onCancel={() => handleDatePickerModal()}
        minimumDate={new Date()}
        onReset={() => handleDateConfirm(new Date())}
      />
      <DateTimePickerModal
        isVisible={timePickerStatus}
        modalPropsIOS={{supportedOrientations: ['portrait', 'landscape']}}
        mode={Strings.TIME}
        is24Hour={false}
        date={new Date(prevTime)}
        onConfirm={handleTimeConfirm}
        onCancel={() => handleTimePickerModal()}
      />

      <DateTimePickerModal
        isVisible={addfieldsDatePickerStatus}
        mode={Strings.DATEE}
        minimumDate={new Date()}
        onConfirm={handleAddDateConfirm}
        onCancel={() => handleAddFieldDateModal()}
        // onReset={() => handleAddDateConfirm(new Date())}
        date={getSelectedFieldDate()}
        onReset={() => {
          const formattedDate = '';
          const updatedFields = getAddFields?.map((field, i) => {
            return i === selectedAddFieldDate?.index
              ? {...field, value: formattedDate}
              : field;
          });
          handleAddFieldDateModal();
          setgetAddFields(updatedFields);
        }}
      />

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
    </SafeAreaView>
  );
};

export default CreateWorkOrderUi;
