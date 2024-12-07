import React, {useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  TouchableWithoutFeedback,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import CreateWoUiStyles from '../createWo/CreateWoUiStyles';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import {Dropdown} from 'react-native-element-dropdown';
import {
  TOP_TABS_NAVIGATION,
  createworkorderUI_keys,
} from '../../../../utils/constants';
import CreateWoSaveDiscardModal from '../modals/CreateWoSaveDiscardModal';
import {
  createWorkOrderasync,
  getDbContactdata,
  getWoAdditionalFieldsAync,
} from '../../../../services/CreateWoService';
import {getUserFromStorageAsync} from '../../../../services/LocalStorage';
import Strings from '../../../../utils/Strings';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import EquipmentInfoStyles from '../../../equipment/info/EquipmentInfoStyles';
import {
  getCallTypeListAsync,
  getSponsorMaintenanceData,
  getStatusListAsync,
  getWoTypeAync,
} from '../../../../services/WoTypeService';
import createandUpdateWoFn from '../../../../sqlDatabase/LocalDbComponents/DbCreateUpdatewo';
import db from '../../../../sqlDatabase/SqliteMainDb';
import moment from 'moment';
import InternetConnectionCheck from '../../../../components/molecules/InternetConnectionCheck';
import {getTechnicianAync} from '../../../../services/TechnicianService';
import {getCustDeatils} from '../../../../sqlDatabase/LocalDbComponents/DbCustomer';
import {useFontSize} from '../../../../components/FontSizeContext';
import WorkOrderSkeleton from '../../../../components/organisms/WorkOrderSkeleton';
import {EventRegister} from 'react-native-event-listeners';
import CreateContactModal from './CreateContactModal';
import {WorkOrderUseContext} from './CreateWorkOrderContext/WorkOrderContext';
import {getContactList} from '../../../../services/CreateWoService';
import {WoDetailsStyles} from '../../../workorderdetails/WoDetailsStyles';
import WorkflowSaveLoader from '../../../workflow/WorkFlowModals/WorkflowSaveLoader';
import {FontsFamily} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import {IconSizes, increaseIconSize} from '../../../../utils/Values';
import {Uuid} from '../../../../services/Uuid';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import {getAllStatusFromdb} from '../../../../sqlDatabase/LocalDbComponents/DbAllStatus';
import {
  selectAllCallTypes,
  selectAllStatus,
  selectAllWorkOrderTypes,
} from '../../../equipment/components/EquipDropDownAPI';
import AIModal from '../../../../components/AIModal/AIModal';
import {DateTimePickerAndroid} from '@react-native-community/datetimepicker';
import {useTabData} from '../../../../navigation/CreateTopTabContext/TabDataContext';
// import {getSponsorMaintenanceData} from '../../../../sqlDatabase/LocalDbComponents/DbSponsorMaintenance';
const EMAIL_ICON = require('../../../../assets/Images/backArroweimg.png');
const INFO_ICON = require('../../../../assets/Images/detailsImg.png');
const FIELD_ICON = require('../../../../assets/Images/Left_Icon.png');
const CONTACT_ICON = require('../../../../assets/Images/contactsimg.png');
const ADD_MAIN = require('../../../../assets/Images/Addimg.png');
const AI_ICON = require('../../../../assets/Images/AI.png');

const CreateWorkOrderUi = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [InfoViewExpanded, setInfoViewExpanded] = React.useState(true);
  const [ContactsViewExpanded, setContactsViewExpanded] = React.useState(true);
  const [AddFieldsExpanded, setAddFieldsExpanded] = React.useState(true);
  const [isVisible, setVisible] = React.useState(false);
  // const [isModalVisible, setModalVisible] = React.useState(false);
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
  const [contactAllData, setContactAllData] = useState({});
  const [storedcontData, setstoredContData] = useState({});
  const [storedcontactId, setstoredContactId] = useState(0);
  const [customerAllContactsList, setcustomerAllContactsList] =
    React.useState('');
  const [selectedTechnicians, setSelectedTechnicians] = useState([]);
  const [assignmentsarary, setassignmentsarary] = useState([]);
  const [editContactModal, setEditContactModal] = React.useState(false);
  const [contactObj, setContactObj] = React.useState({});
  const [selectedAddFieldDate, setSelectedAddFieldDate] = React.useState({});
  const ContextData = WorkOrderUseContext();
  const uuid = Uuid();
  const IsConnected = useIsConnected();
  const {saveFlagForTabRender} = useTabData();

  let orientation = HandleModeChange();

  const [inputHeights, setInputHeights] = React.useState(
    workOrderData?.description !== undefined
      ? workOrderData?.description?.length
      : 36,
  ); // State to store heights of each TextInput

  const [inputnameHeights, setInputnameHeights] = React.useState(
    workOrderData?.name !== undefined ? workOrderData?.name?.length : 36,
  );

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
    name: '',
    status: StatusTypeObj?.status || '',
    description: '',
    created_by: 0,
    technician_code: 0,
    work_order_type: WorkOrderTypeObj?.work_order_type_code || '',
    call_type_code: CallTypeObj?.call_type_code || '',
    customer_id: CustomerId,
    telephone: '',
    address: '',
    reason: '',
    work_order_additional_fields: [],
    // selectedDate: '',
    scheduled: '',
    scheduled_time: '',
    // selectedTime: '',
    contact_id: 0,
  });

  // const handleContentSizeChange = (key, contentWidth, contentHeight) => {
  //   setInputHeights(prevState => ({
  //     ...prevState,
  //     [key]: contentHeight,
  //   }));
  // };

  // React.useEffect(() => {
  //   if (inputRef.current) {
  //     if (inputRef.current.scrollHeight !== undefined) {

  //       setInputHeights(inputRef.current.scrollHeight);
  //     } else {

  //       setInputHeights(36);
  //     }
  //   }
  // }, [workOrderData.description]);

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
      newStatus => {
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
      : `Work Order #${route?.params?.sono || ''}`;

  const CreateWoFun = async () => {
    // const combinedDateTime = moment(
    //   `${workOrderData.selectedDate} ${workOrderData.selectedTime}`,
    //   'YYYY-MM-DD hh:mm:ss a',
    // );

    // const utcDateTime = combinedDateTime.utcOffset(0);
    // const formattedDateTime =
    //   utcDateTime.format('YYYY-MM-DDTHH:mm:ss.SSS') + 'Z';

    //////////////

    const CombinedScheduledDate = moment(
      `${
        // workOrderData.selectedDate
        //   ? workOrderData.selectedDate
        workOrderData.scheduled
      }`,
      'YYYY-MM-DD',
    );

    // const utcScheduledDate = CombinedScheduledDate.utcOffset(0);
    const formattedscheduledDate = CombinedScheduledDate.format('YYYY-MM-DD');

    const CombinedScheduledTime = moment(
      `${
        // workOrderData.selectedTime
        //   ? workOrderData.selectedTime
        workOrderData.scheduled_time
      }`,
      'hh:mm',
    );

    // const utcScheduledTime = CombinedScheduledTime.utcOffset(0);
    const utcScheduledTime = CombinedScheduledTime;
    const formattedscheduledTime = utcScheduledTime.format('HH:mm');

    // const utcDateTime = combinedDateTime.utcOffset(0);
    // const formattedDateTime =
    //   utcDateTime.format('YYYY-MM-DDTHH:mm:ss.SSS') + 'Z';

    try {
      const createWorkOrderData = {
        customer_id: CustomerId,
        technician_code: workOrderData?.technician_code,
        work_order_id: route?.params?.sono
          ? route?.params?.sono
          : IsConnected === false
          ? uuid
          : 0,
        status: workOrderData?.status,
        name: workOrderData.name,
        note: '',
        call_type_code: workOrderData?.call_type_code,
        address: workOrderData.address,
        reason: workOrderData.reason,
        // created_date: formattedDateTime,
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
        show_on_grid: true,
        work_order_type: workOrderData?.work_order_type,
      };

      const res = await createWorkOrderasync(createWorkOrderData, uuid, route);

      return res;
    } catch (error) {
      Alert.alert('Error creating work order. Please try again.');
    }
  };

  const handlePressAllCustomers = () => {
    SubNavigation({
      to: 'AllCustomers',
      navigation,
      params: {
        getUserFromStorage,
      },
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
  // function getAllAssignments() {
  //   db.transaction(tx => {
  //     tx.executeSql('SELECT * FROM assignment', [], (_tx, tes) => {
  //       let allAssignments = [];
  //       for (let i = 0; i < tes.rows.length; i++) {
  //         allAssignments.push(tes.rows.item(i));
  //       }
  //       setassignmentsarary(allAssignments);
  //     });
  //   });
  // }

  const getAllAssignments = React.useCallback(() => {
    db.transaction(tx => {
      tx.executeSql('SELECT * FROM assignment', [], (_tx, tes) => {
        let allAssignments = [];
        for (let i = 0; i < tes.rows.length; i++) {
          allAssignments.push(tes.rows.item(i));
        }
        setassignmentsarary(allAssignments);
      });
    });
  }, []); // Add dependencies here if needed

  React.useEffect(() => {
    // getWorkorderType();
    // getCallTypesList();
    // getStatusList();
    getAllAssignments();
    getAdditionalFields();
  }, [getAdditionalFields]);

  // const getWorkorderType = async () => {
  //   // const res = await getWoTypeAync();
  //   const res = await selectAllWorkOrderTypes();

  //   setgetWoType(res);
  // };
  // const getStatusList = async () => {
  //   const res = await selectAllStatus();

  //   setstatusType(res);
  //   // setgetWoType(JSON.parse(res[0].browse_data));
  // };

  // const getCallTypesList = async () => {
  //   const res = await selectAllCallTypes();

  //   setwoCallType(res);
  // };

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

    typeObj === undefined ? setStatusTypeObj({}) : setStatusTypeObj(typeObj);
    return typeObj?.status;
  };

  // const getTechniciansList = React.useCallback(async id => {
  //   let techItem = [];
  //   try {
  //     const network = await InternetConnectionCheck();
  //     const res = await getTechnicianAync();
  //     if (network) {
  //       techItem = res?.data?.filter(item => item?.id === id);
  //     } else {
  //       techItem = res?.filter(item => item?.id === id);
  //     }
  //     setTechnicianName(techItem);
  //     setvalidationErrors(prevState => ({
  //       ...prevState,
  //       technician_Err: false,
  //     }));
  //     return techItem.id;
  //   } catch (error) {}
  // }, []);

  const getTechniciansList = React.useCallback(async ids => {
    let techItems = [];
    try {
      const network = await InternetConnectionCheck();
      const res = await getTechnicianAync();

      if (network) {
        // Filter technician list based on multiple ids (array of ids)
        techItems = res?.data?.filter(item => ids.includes(item?.id));
      } else {
        techItems = res?.filter(item => ids.includes(item?.id));
      }

      // Set technician names as a string of all matched technician names
      const technicianNames = techItems.map(item => item.name).join(', ');
      setTechnicianName(technicianNames);
      const Techids = techItems.map(item => item.id);
      setvalidationErrors(prevState => ({
        ...prevState,
        technician_Err: false,
      }));

      // Return an array of technician ids
      return Techids;
    } catch (error) {
      console.error('Error fetching technicians:', error);
    }
  }, []);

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

  // const showDatePicker = item => {
  //   DateTimePickerAndroid.open({
  //     value: new Date(),
  //     onChange: (event, date) => {
  //       if (date) {
  //         setSelectedDate(date.toLocaleDateString());
  //       }
  //     },
  //     mode: 'date',
  //   });
  // };

  const showDatePicker = (index, field_id, item) => {
    setSelectedAddFieldDate({index: index, field_id: field_id});

    handleAddFieldDateModal();
    // DateTimePickerAndroid.open({
    //   value: new Date(),
    //   onChange: (event, date) => {
    //     if (event.type === 'set' && date) {
    //       // 'set' indicates the user selected a date
    //       const formattedDate = date.toLocaleDateString(); // Format the date if needed
    //       setSelectedDate(formattedDate);
    //       const updatedFields = getAddFields?.map((field, i) => {
    //         return i === index ? {...field, value: formattedDate} : field;
    //       });
    //       setDynamicFieldErrors(prevState => ({
    //         ...prevState,
    //         [field_id]: false,
    //       }));
    //       setgetAddFields(updatedFields);
    //     } else if (event.type === 'dismissed') {
    //     }
    //   },
    //   mode: 'date',
    // });
  };

  const handleAddDateConfirm = date => {
    const formattedDate = date.toLocaleDateString(); // Format the date if needed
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
    // Alert.alert('clicked');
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

    // await getSponsorMaintenanceData()
    //   .then(data => {
    //     resType = data;
    //   })
    //   .catch(error => {
    //     console.error(error, 'error retrieving data');
    //   });
    // // await getWoTypeAync()
    // //   .then(data => {
    // //     resType = data;

    // //   })
    // //   .catch(error => {
    // //     console.error(error, 'error retrieving data');
    // //   });
    // // getSponsorMaintenanceData()

    // setgetWoType(JSON.parse(resType[0].browse_data));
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
          async (txn, results) => {
            let technicianIds = [];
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

                const updatedFields = res?.map((field, i) => {
                  const fieldName = 'extra_field_' + (i + 1);
                  const updatedValue =
                    workOrderDetails[fieldName] || field.value;
                  return {...field, value: updatedValue};
                });
                const uniqueArray = [...new Set(technicianIds)];

                const technicianId = await getTechniciansList(technicianIds);
                setgetAddFields(updatedFields);

                const parsedTime = moment(
                  workOrderDetails.scheduled_time,
                  'HH:mm:ssZ',
                );

                // Format the parsed time to 'hh:mm'
                const formattedTime = parsedTime.format('hh:mm a');

                setWorkOrderData(prevWorkOrderData => ({
                  ...prevWorkOrderData,
                  work_order_id: workOrderDetails.work_order_id,
                  sponsor_id: workOrderDetails.sponsor_id,
                  name: workOrderDetails.name,
                  status: getStatusType(workOrderDetails.status, stautsTyperes),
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
                  address: custDetails.address + ', ' + custDetails.city,
                  reason:
                    workOrderDetails.reason === null
                      ? ''
                      : workOrderDetails.reason,
                  work_order_additional_fields: updatedFields,
                  scheduled: moment(workOrderDetails?.scheduled).format(
                    'YYYY-MM-DD',
                  ),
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
          error => {},
        );
      });
    }

    setgetAddFields(res);
    setLoading(false);
  }, [getTechniciansList, route]);

  const handleDateConfirm = date => {
    const formattedDate = date.toISOString().split('T')[0];
    setvalidationErrors(prevState => ({
      ...prevState,
      date_Err: false,
    }));

    setWorkOrderData({
      ...workOrderData,
      // selectedDate: formattedDate,
      scheduled: formattedDate,
    });
    handleDatePickerModal();
  };

  const handleTimeConfirm = date => {
    // const formattedTime = moment(date).format('hh:mm A');
    const formattedTime = moment(date).format('HH:mm');
    setvalidationErrors(prevState => ({
      ...prevState,
      time_Err: false,
    }));
    setWorkOrderData({
      ...workOrderData,
      // selectedTime: formattedTime,
      scheduled_time: formattedTime,
    });
    handleTimePickerModal();
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const getContactFromStorage = React.useCallback(item => {
    setcustomerContact(item);
    setWorkOrderData({...workOrderData, contact_id: item.contact_id});
    setiscontactEmpty(false);
  });

  const getUserFromStorage = async item => {
    console.log(item, 'lieaeea');
    // setCustomerId(item.customer_id);
    const contactstoredId = await getUserFromStorageAsync('CONTACT_ID');
    console.log(contactstoredId, 'aksjdhkjsa');
    setcontactidNo(contactstoredId);

    const res = await getDbContactdata(contactstoredId);

    setWorkOrderData({
      ...workOrderData,
      address: item?.address,
      contact_id: res[0]?.contact_id ? res[0].contact_id : item?.contact_id,
    });

    // setContactAllData(res[0]);
    setCustomerId(item.customer_id);
    setcustomerContact(res[0]);
    setcustomerName(item.name);
    setcustomerEmail(item?.email);
    setcustomerPhNum(item?.telephone);

    setiscontactEmpty(false);
    // setcustomerContact('');
    setvalidationErrors(prevState => ({
      ...prevState,
      customer_NameErr: false,
    }));
    setvalidationErrors(prevState => ({
      ...prevState,
      address_Err: false,
    }));
    // setcustomerContact('');
    // setWorkOrderData({...workOrderData, contact_id: 0});
  };

  // const getTechFromStorage = item => {
  //   setTechnicianName(item);
  //   setvalidationErrors(prevState => ({
  //     ...prevState,
  //     technician_Err: false,
  //   }));
  //   setWorkOrderData({...workOrderData, technician_code: item.id});
  // };

  // const getTechFromStorage = items => {
  //   const techCodes = items.map(item => item.id);

  //   const technicianNames = items.map(item => item.name).join(', ');

  //   setTechnicianName(technicianNames);

  //   setvalidationErrors(prevState => ({
  //     ...prevState,
  //     technician_Err: false,
  //   }));

  //   // Update the work order data with the multiple technician codes
  //   setWorkOrderData({...workOrderData, technician_code: techCodes});
  // };

  const getTechFromStorage = items => {
    if (items.length === 0) {
      setTechnicianName('');
      setWorkOrderData({...workOrderData, technician_code: []});
      setvalidationErrors(prevState => ({
        ...prevState,
        technician_Err: true, // Set an error if no technician is selected
      }));
      return; // Exit the function early if no items are selected
    }

    const techCodes = items.map(item => item.id);
    const technicianNames = items.map(item => item.name).join(', ');

    setTechnicianName(technicianNames);

    setvalidationErrors(prevState => ({
      ...prevState,
      technician_Err: false, // Clear the error if a technician is selected
    }));

    // Update the work order data with the multiple technician codes
    setWorkOrderData({...workOrderData, technician_code: techCodes});
  };

  const handleChangeText = (index, fieldId, value, item) => {
    const updatedFields = getAddFields?.map((field, i) => {
      return i === index ? {...field, value: value} : field;
    });

    setDynamicFieldErrors(prevState => ({
      ...prevState,
      [fieldId]: false,
    }));

    setgetAddFields(updatedFields);
  };

  const handleModalSave = (responseLabel, responseValue) => {
    setSavedData({
      responseLabel: responseLabel,
      responseValue: responseValue,
    });

    let updatedWorkOrderData = {...workOrderData};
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

  const ValidationsFun = async () => {
    setSpinnerSave(true);
    let Errormsg = 0;
    if (!customername) {
      setvalidationErrors(prevState => ({
        ...prevState,
        customer_NameErr: true,
      }));
      Errormsg = Errormsg + 1;
    }

    if (!workOrderData.name) {
      setvalidationErrors(prevState => ({
        ...prevState,
        name_Err: true,
      }));
      Errormsg = Errormsg + 1;
    }

    if (!workOrderData.address) {
      setvalidationErrors(prevState => ({
        ...prevState,
        address_Err: true,
      }));
      Errormsg = Errormsg + 1;
    }

    if (!workOrderData.scheduled) {
      setvalidationErrors(prevState => ({
        ...prevState,
        date_Err: true,
      }));
      Errormsg = Errormsg + 1;
    }

    if (!workOrderData.scheduled_time) {
      setvalidationErrors(prevState => ({
        ...prevState,
        time_Err: true,
      }));
      Errormsg = Errormsg + 1;
    }

    if (Object.keys(WorkOrderTypeObj)?.length === 0) {
      setvalidationErrors(prevState => ({
        ...prevState,
        workOrder_TypeErr: true,
      }));
      Errormsg = Errormsg + 1;
    }

    if (Object.keys(StatusTypeObj).length === 0) {
      setvalidationErrors(prevState => ({
        ...prevState,
        statusType_Err: true,
      }));
      Errormsg = Errormsg + 1;
    }

    if (Object.keys(CallTypeObj).length === 0) {
      setvalidationErrors(prevState => ({
        ...prevState,
        type_Err: true,
      }));
      Errormsg = Errormsg + 1;
    }
    if (!workOrderData.description) {
      setvalidationErrors(prevState => ({
        ...prevState,
        note_Err: true,
      }));
      Errormsg = Errormsg + 1;
    }

    if (!workOrderData.reason) {
      setvalidationErrors(prevState => ({
        ...prevState,
        reason_Err: true,
      }));
      Errormsg = Errormsg + 1;
    }

    if (
      workOrderData.technician_code.length === 0 ||
      workOrderData.technician_code.length === undefined
    ) {
      setvalidationErrors(prevState => ({
        ...prevState,
        technician_Err: true,
      }));
      Errormsg = Errormsg + 1;
    }

    if (workOrderData.contact_id === 0) {
      // Alert.alert('Please Select Contact');
      setiscontactEmpty(true);
      // setvalidationErrors(prevState => ({
      //   ...prevState,
      //   contact_Err: true,
      // }));
      Errormsg = Errormsg + 1;
    }

    getAddFields.forEach(item => {
      if (item.required && !item.value) {
        setDynamicFieldErrors(prevState => ({
          ...prevState,
          [item.field_id]: true,
        }));
        Errormsg = Errormsg + 1;
      }
    });

    if (Errormsg > 0) {
      setSpinnerSave(false);
      return;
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
            // attachment: workOrderData?.attachments,
            woObject: workOrderData,
          },
          navigation: navigation,
        });
        setSpinnerSave(false);
      } else {
        setSpinnerSave(false);
        Alert.alert('not success');
      }
    }
  };

  const renderItemPartNum = (item, index, isSelected) => {
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem}>
        <Text style={{color: 'black'}}>{item.work_order_type_code}</Text>
      </View>
    );
  };

  const renderStatusType = (item, index, isSelected) => {
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem}>
        <Text style={{color: 'black'}}>{item.status}</Text>
      </View>
    );
  };

  const renderCallType = (item, index, isSelected) => {
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem}>
        <Text style={{color: 'black'}}>{item?.call_type_code}</Text>
      </View>
    );
  };
  // renderCallType;

  const contactModalOpen = item => {
    setCreateContactModal(!createContactModal);
    setContactObj(item);
  };

  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const cusID = await getUserFromStorageAsync('CUST_ID');

        // // setstoredContData(contactId);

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
    if (!date) return ''; // Handle null/undefined

    // Adjust parsing based on the actual format
    const parsedDate = moment(
      date,
      ['YYYY/MM/DD', 'YYYY-MM-DD', 'MM/DD/YYYY'],
      true,
    ); // Try multiple formats

    return parsedDate.isValid() ? parsedDate.format('MM/DD/YY') : ''; // Return formatted date or fallback
  };

  const convertTo12HourFormat = time24 => {
    // Ensure the input is a valid time string in HH:mm format
    if (!time24 || typeof time24 !== 'string' || !time24.includes(':')) {
      return '';
    }

    const [hours, minutes] = time24.split(':');
    const hoursInt = parseInt(hours, 10);

    if (isNaN(hoursInt) || isNaN(parseInt(minutes, 10))) {
      return '';
    }

    const hours12 = hoursInt % 12 || 12; // Converts 0 to 12 for midnight, and 12 remains 12
    return `${hours12}:${minutes}`; // Return time without AM/PM
  };

  const setNewContact = item => {
    setcustomerAllContactsList(contactList => [item, ...contactList]);
  };

  const aiFunction = () => {
    setVisibleAI(true);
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

  return (
    <SafeAreaView>
      <View style={{backgroundColor: 'white'}}>
        <View style={CreateWoUiStyles.mainView}>
          <TouchableOpacity onPress={() => setVisible(true)}>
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
            <TouchableOpacity onPress={() => expandAllWoSectionsHandle()}>
              <Text style={CreateWoUiStyles.woText(fontSize)}>{title}</Text>
            </TouchableOpacity>
          </View>

          {/* <TouchableOpacity onPress={() => setVisibleAI(true)}> */}
          <TouchableOpacity onPress={aiFunction}>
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
              // <TouchableOpacity
              //   onPress={() => {
              //     ValidationsFun();
              //   }}>
              <TouchableOpacity onPress={woValidationFun}>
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
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            automaticallyAdjustKeyboardInsets={true}
            keyboardShouldPersistTaps="handled">
            <TouchableWithoutFeedback>
              <View>
                <View style={CreateWoUiStyles.scrollTopView}>
                  <ScrollView nestedScrollEnabled={true}>
                    <TouchableWithoutFeedback>
                      <View>
                        <TouchableOpacity onPress={WoExpandedFun}>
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
                          <View>
                            <View style={CreateWoUiStyles.custEquipNbrView}>
                              <View style={{flexDirection: 'row'}}>
                                <Text
                                  style={CreateWoUiStyles.headingText(
                                    fontSize,
                                  )}>
                                  {createworkorderUI_keys.Customer_Name}
                                </Text>
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              </View>
                              <TouchableOpacity
                                onPress={handlePressAllCustomers}>
                                {/* <TouchableOpacity
                              onPress={() => {
                                SubNavigation({
                                  to: 'AllCustomers',
                                  navigation: navigation,
                                  params: {
                                    getUserFromStorage,
                                  },
                                });
                              }}> */}
                                <View
                                  style={CreateWoUiStyles.custnameInputView(
                                    validationErrors.customer_NameErr,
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
                                        createworkorderUI_keys.Select_Placeholder
                                      }
                                      value={String(customername)}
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

                            {/* Workorder name view/ */}
                            <View style={CreateWoUiStyles.custEquipNbrView}>
                              <View style={{flexDirection: 'row'}}>
                                <Text
                                  style={CreateWoUiStyles.headingText(
                                    fontSize,
                                  )}>
                                  {createworkorderUI_keys.Name}
                                </Text>
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              </View>
                              <View
                                // style={CreateWoUiStyles.custdiscInputView(
                                //   validationErrors.note_Err,
                                //   inputHeights,
                                // )}
                                style={CreateWoUiStyles.wonameInputView(
                                  validationErrors.name_Err,
                                  inputnameHeights,
                                  orientation,
                                )}>
                                <View style={CreateWoUiStyles.textinputIcon}>
                                  <TextInput
                                    // style={[
                                    //   CreateWoUiStyles.custEquipNbrInput(
                                    //     fontSize,
                                    //   ),
                                    // ]}
                                    style={[
                                      CreateWoUiStyles.custEquipNbrInput(
                                        fontSize,
                                        orientation,
                                      ),
                                      {
                                        height: inputnameHeights,
                                        paddingTop:
                                          Platform.OS === 'ios' ? 10 : 0,
                                      },
                                    ]}
                                    multiline={true}
                                    placeholder={
                                      createworkorderUI_keys.Name_Placeholder
                                    }
                                    value={workOrderData?.name}
                                    maxLength={500}
                                    onChangeText={text => {
                                      setvalidationErrors(prevState => ({
                                        ...prevState,
                                        name_Err: false,
                                      }));
                                      setWorkOrderData({
                                        ...workOrderData,
                                        name: text,
                                      });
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

                            {/* address View */}

                            <View style={CreateWoUiStyles.custEquipNbrView}>
                              <View style={{flexDirection: 'row'}}>
                                <Text
                                  style={CreateWoUiStyles.headingText(
                                    fontSize,
                                  )}>
                                  {createworkorderUI_keys.Address}
                                </Text>
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              </View>
                              <View
                                style={CreateWoUiStyles.wocreateInputView(
                                  validationErrors.address_Err,
                                  orientation,
                                )}>
                                <View style={CreateWoUiStyles.textinputIcon}>
                                  <ScrollView style={{flex: 1}}>
                                    <TextInput
                                      style={[
                                        CreateWoUiStyles.custEquipNbrInput(
                                          fontSize,
                                        ),
                                        CreateWoUiStyles.textInput,
                                      ]}
                                      placeholder={
                                        createworkorderUI_keys.Address_Placeholder
                                      }
                                      editable={false}
                                      multiline={true}
                                      value={String(workOrderData.address)}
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

                            {/* //Date View  */}

                            <View style={CreateWoUiStyles.custEquipNbrView}>
                              <View style={{flexDirection: 'row'}}>
                                <Text
                                  style={CreateWoUiStyles.headingText(
                                    fontSize,
                                  )}>
                                  {createworkorderUI_keys.Date}
                                </Text>
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              </View>
                              {/* <TouchableOpacity
                              onPress={() => {
                                handleDatePickerModal();
                              }}> */}
                              <TouchableOpacity onPress={datePickerFun}>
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
                                      value={convertToDateFormat(
                                        workOrderData.scheduled,
                                      )}
                                      // value={workOrderData.scheduled}
                                      // value={moment(
                                      //   workOrderData.scheduled,
                                      //   'YYYY-MM-DD',
                                      // ).format('MM-DD-YYYY')}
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

                            {/* time errr */}

                            <View style={CreateWoUiStyles.custEquipNbrView}>
                              <View style={{flexDirection: 'row'}}>
                                <Text
                                  style={CreateWoUiStyles.headingText(
                                    fontSize,
                                  )}>
                                  {createworkorderUI_keys.Time}
                                </Text>
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              </View>
                              <TouchableOpacity
                                onPress={() => {
                                  handleTimePickerModal();
                                }}>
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
                                      value={convertTo12HourFormat(
                                        workOrderData.scheduled_time,
                                      )}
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

                            {/* type view */}

                            <View
                              style={CreateWoUiStyles.custDropdown(
                                orientation,
                              )}>
                              <View style={{flexDirection: 'row'}}>
                                <Text
                                  style={CreateWoUiStyles.headingText(
                                    fontSize,
                                  )}>
                                  {createworkorderUI_keys.WorkOrder_Type}
                                </Text>
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              </View>

                              <Dropdown
                                style={EquipmentInfoStyles.dropdown(
                                  validationErrors.workOrder_TypeErr,
                                  orientation,
                                )}
                                placeholderStyle={CreateWoUiStyles.placeholderStyle(
                                  fontSize,
                                )}
                                // selectedTextStyle={{color: 'red'}}
                                selectedTextStyle={CreateWoUiStyles.selectedTextStyle(
                                  fontSize,
                                )}
                                labelField={'work_order_type_code'}
                                valueField={'work_order_type_code'}
                                iconStyle={CreateWoUiStyles.iconStyle}
                                data={getWoType}
                                maxHeight={180}
                                placeholder={
                                  WorkOrderTypeObj?.work_order_type_code ||
                                  createworkorderUI_keys.Select_WoType
                                }
                                onChange={item => {
                                  setWorkOrderTypeObj(item);
                                  setWorkOrderData({
                                    ...workOrderData,
                                    work_order_type:
                                      item?.work_order_type_code || '',
                                  });
                                  setvalidationErrors({
                                    ...validationErrors,
                                    workOrder_TypeErr: false,
                                  });

                                  setdropDownError(false);
                                }}
                                renderItem={renderItemPartNum}
                              />
                            </View>

                            {/* {status} */}

                            <View
                              style={CreateWoUiStyles.custDropdown(
                                orientation,
                              )}>
                              <View style={{flexDirection: 'row'}}>
                                <Text
                                  style={CreateWoUiStyles.headingText(
                                    fontSize,
                                  )}>
                                  {createworkorderUI_keys.WorkOrder_Status}
                                </Text>
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              </View>

                              <Dropdown
                                style={EquipmentInfoStyles.dropdown(
                                  validationErrors.statusType_Err,
                                  orientation,
                                )}
                                placeholderStyle={CreateWoUiStyles.placeholderStyle(
                                  fontSize,
                                )}
                                // selectedTextStyle={{color: 'red'}}
                                selectedTextStyle={CreateWoUiStyles.selectedTextStyle(
                                  fontSize,
                                )}
                                labelField={'status'}
                                valueField={'status'}
                                iconStyle={CreateWoUiStyles.iconStyle}
                                data={statusType}
                                maxHeight={180}
                                placeholder={
                                  StatusTypeObj?.status ||
                                  createworkorderUI_keys.Select_WoStatus
                                }
                                onChange={item => {
                                  setStatusTypeObj(item);
                                  setWorkOrderData({
                                    ...workOrderData,
                                    status: item.status,
                                  });
                                  setvalidationErrors({
                                    ...validationErrors,
                                    statusType_Err: false,
                                  });

                                  setdropDownError(false);
                                }}
                                renderItem={renderStatusType}
                              />
                            </View>

                            {/* calltypestatus */}

                            <View
                              style={CreateWoUiStyles.custDropdown(
                                orientation,
                              )}>
                              <View style={{flexDirection: 'row'}}>
                                <Text
                                  style={CreateWoUiStyles.headingText(
                                    fontSize,
                                  )}>
                                  {createworkorderUI_keys.WorkOrder_CallTypes}
                                </Text>
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              </View>

                              <Dropdown
                                style={EquipmentInfoStyles.dropdown(
                                  validationErrors.type_Err,
                                  orientation,
                                )}
                                placeholderStyle={CreateWoUiStyles.placeholderStyle(
                                  fontSize,
                                )}
                                // selectedTextStyle={{color: 'red'}}
                                selectedTextStyle={CreateWoUiStyles.selectedTextStyle(
                                  fontSize,
                                )}
                                labelField={'call_type_code'}
                                valueField={'call_type_code'}
                                iconStyle={CreateWoUiStyles.iconStyle}
                                data={woCallType}
                                maxHeight={180}
                                placeholder={
                                  CallTypeObj?.call_type_code ||
                                  createworkorderUI_keys.Select_WoCallType
                                }
                                onChange={item => {
                                  setCallTypeObj(item);
                                  setWorkOrderData({
                                    ...workOrderData,
                                    call_type_code: item.call_type_code,
                                  });
                                  setvalidationErrors({
                                    ...validationErrors,
                                    type_Err: false,
                                  });

                                  setdropDownError(false);
                                }}
                                renderItem={renderCallType}
                              />
                            </View>

                            {/* {Description view} */}

                            {/* <View style={EquipmentUiStyles.textinputIcon}>
                      <TextInput
                        style={[
                          EquipmentUiStyles.eqptIdView(fontSize),
                          {height: inputHeight},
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
                      />
                    </View> */}

                            <View style={CreateWoUiStyles.custEquipNbrView}>
                              <View style={{flexDirection: 'row'}}>
                                <Text
                                  style={CreateWoUiStyles.headingText(
                                    fontSize,
                                  )}>
                                  {createworkorderUI_keys.Description}
                                </Text>
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              </View>

                              <View
                                style={CreateWoUiStyles.custdiscInputView(
                                  validationErrors.note_Err,
                                  inputHeights,
                                  orientation,
                                )}>
                                <View style={CreateWoUiStyles.textinputIcon}>
                                  <TextInput
                                    // ref={inputRef}
                                    style={[
                                      CreateWoUiStyles.custEquipNbrInput(
                                        fontSize,
                                      ),
                                      {
                                        height: inputHeights,
                                        paddingTop:
                                          Platform.OS === 'ios' ? 10 : 0,
                                      },
                                    ]}
                                    maxLength={2000}
                                    multiline={true}
                                    placeholder={
                                      createworkorderUI_keys.Description_Placeholder
                                    }
                                    value={String(workOrderData?.description)}
                                    onChangeText={text => {
                                      setWorkOrderData({
                                        ...workOrderData,
                                        description: text,
                                      });
                                      setvalidationErrors(prevState => ({
                                        ...prevState,
                                        note_Err: false,
                                      }));
                                    }}
                                    onContentSizeChange={e => {
                                      if (
                                        workOrderData.description?.length > 0
                                      ) {
                                        setInputHeights(
                                          17 + e.nativeEvent.contentSize.height,
                                        );
                                      } else {
                                        setInputHeights(36);
                                      }
                                    }}
                                    // onContentSizeChange={e =>
                                    //   handleContentSizeChange(
                                    //     '0000',
                                    //     e.nativeEvent.contentSize.width,
                                    //     e.nativeEvent.contentSize.height,
                                    //   )
                                    // }
                                  />
                                </View>
                              </View>
                            </View>

                            {/* {reason view} */}

                            <View style={CreateWoUiStyles.custEquipNbrView}>
                              <View style={{flexDirection: 'row'}}>
                                <Text
                                  style={CreateWoUiStyles.headingText(
                                    fontSize,
                                  )}>
                                  {createworkorderUI_keys.Reason}
                                </Text>
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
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
                                    style={[
                                      CreateWoUiStyles.custEquipNbrInput(
                                        fontSize,
                                      ),
                                      {
                                        paddingTop:
                                          Platform.OS === 'ios' ? 10 : 0,
                                      },
                                    ]}
                                    placeholder={
                                      createworkorderUI_keys.Reason_Placeholder
                                    }
                                    value={String(workOrderData?.reason)}
                                    onChangeText={text => {
                                      setWorkOrderData({
                                        ...workOrderData,
                                        reason: text,
                                      });
                                      setvalidationErrors(prevState => ({
                                        ...prevState,
                                        reason_Err: false,
                                      }));
                                    }}
                                  />
                                </View>
                              </View>
                            </View>

                            {/* technician err */}

                            <View style={CreateWoUiStyles.custEquipNbrView}>
                              <View style={{flexDirection: 'row'}}>
                                <Text
                                  style={CreateWoUiStyles.headingText(
                                    fontSize,
                                  )}>
                                  {createworkorderUI_keys.Technicians}
                                </Text>
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              </View>

                              {/* <TouchableOpacity
                              onPress={() => {
                                SubNavigation({
                                  to: 'AllTechnicians',
                                  navigation: navigation,
                                  params: {
                                    getTechFromStorage,
                                    workOrderData,
                                  },
                                });
                              }}> */}
                              <TouchableOpacity onPress={handleAllTechnicians}>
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
                                          paddingTop:
                                            Platform.OS === 'ios' ? 10 : 0,
                                        },
                                      ]}
                                      placeholder={
                                        createworkorderUI_keys.Technician_Placeholder
                                      }
                                      value={Technicianname}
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

                            <View style={CreateWoUiStyles.bottomView} />
                          </View>
                        )}

                        <View>
                          <View style={CreateWoUiStyles.InfoView1}>
                            <TouchableOpacity
                              onPress={() =>
                                setContactsViewExpanded(!ContactsViewExpanded)
                              }>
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

                                <Text
                                  style={CreateWoUiStyles.InfoText(fontSize)}>
                                  Contacts
                                </Text>
                                <View style={CreateWoUiStyles.MarginProp}>
                                  <Text style={CreateWoUiStyles.starfields}>
                                    *
                                  </Text>
                                </View>
                              </View>
                            </TouchableOpacity>

                            <View style={CreateWoUiStyles?.contactPlus}>
                              {CustomerId ? (
                                <View>
                                  <TouchableOpacity
                                    onPress={handleCustomerContacts}>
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
                          </View>
                        </View>
                        <View>
                          {/* {contactAllData.map((item, index) => ( */}
                          {/* <View>
                          <Text>{contactAllData.name}</Text>
                        </View> */}
                          {/* ))} */}
                        </View>

                        {iscontactEmpty ? (
                          <View style={CreateWoUiStyles.custEquipNbrView}>
                            <Text
                              style={CreateWoUiStyles.headingcontactText(
                                fontSize,
                              )}>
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
                                  <View
                                    style={CreateWoUiStyles.custEquipNbrView}>
                                    <Text
                                      style={CreateWoUiStyles.headingText(
                                        fontSize,
                                      )}>
                                      Please input a customer in order to pull
                                      up any data here.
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
                                          {/* <TouchableOpacity
                                          onPress={() => {
                                            // contactModalOpen(customerContact)
                                            contactModalOpen(customerContact);
                                            setNewContact(customerContact);
                                            setEditContactModal(
                                              !editContactModal,
                                            );
                                          }}> */}
                                          <TouchableOpacity
                                            onPress={handleAllContactModal}>
                                            <View
                                              style={CreateWoUiStyles.iconImg}>
                                              <Image
                                                source={require('../../../../assets/Images/ChatUser.png')}
                                                style={WoDetailsStyles.contactUserImg(
                                                  iconSize,
                                                )}
                                              />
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
                                              {/* {customerContact?.name} */}
                                              {customerContact?.name
                                                ? customerContact?.name
                                                : `${customerContact.first_name} ${customerContact.last_name}`}
                                            </Text>
                                            <Text
                                              style={CreateWoUiStyles.headingPhoneText(
                                                fontSize,
                                              )}>
                                              {customerContact?.telephone}
                                            </Text>
                                            <Text
                                              numberOfLines={1}
                                              style={CreateWoUiStyles.headingEmailText(
                                                fontSize,
                                              )}>
                                              {customerContact?.email}
                                            </Text>
                                          </View>
                                        </View>
                                        <View
                                          style={
                                            CreateWoUiStyles.mainContactView
                                          }>
                                          <Image
                                            resizeMode="contain"
                                            source={require('../../../../assets/Images/Callimg.png')}
                                            style={CreateWoUiStyles.callImg(
                                              iconSize,
                                            )}
                                          />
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
                          onPress={() =>
                            setAddFieldsExpanded(!AddFieldsExpanded)
                          }>
                          <View style={CreateWoUiStyles.InfoView}>
                            <View>
                              <Image source={FIELD_ICON} />
                            </View>
                            <Text style={CreateWoUiStyles.InfoText(fontSize)}>
                              {createworkorderUI_keys.Additional_Fields}
                            </Text>
                          </View>
                        </TouchableOpacity>
                        {AddFieldsExpanded === true && (
                          <View>
                            {getAddFields?.map((item, index) => (
                              <View
                                key={item?.field_id}
                                style={CreateWoUiStyles.addFields}>
                                <View style={CreateWoUiStyles.addFieldsSubView}>
                                  <View style={CreateWoUiStyles.extraFields}>
                                    {item?.name && (
                                      <Text
                                        style={CreateWoUiStyles.extrafieldText(
                                          fontSize,
                                        )}>
                                        {/* {item?.name} :{' '} */}
                                        {item?.name}
                                      </Text>
                                    )}
                                    <View
                                      style={{marginBottom: 5, marginLeft: 3}}>
                                      {item?.required === true ? (
                                        <View
                                          style={CreateWoUiStyles.MarginProp}>
                                          <Text
                                            style={
                                              CreateWoUiStyles.StarMandate
                                            }>
                                            *
                                          </Text>
                                        </View>
                                      ) : (
                                        <View>
                                          <Text>{'   '}</Text>
                                        </View>
                                      )}
                                    </View>
                                  </View>
                                </View>
                                <View>
                                  <Text>:</Text>
                                </View>
                                <View>
                                  {item?.name && (
                                    <View
                                      style={CreateWoUiStyles.custAdditionalFields(
                                        dynamicFieldErrors[item.field_id],
                                        orientation,
                                      )}>
                                      <View
                                        style={CreateWoUiStyles.textinputIcon}>
                                        {item.control_type !== 'date' ? (
                                          <TextInput
                                            multiline={true}
                                            maxLength={50}
                                            style={[
                                              CreateWoUiStyles.custEquipNbrInput(
                                                fontSize,
                                              ),
                                            ]}
                                            // placeholder={
                                            //   item.control_type === 'numeric'
                                            //     ? 'Please enter number'
                                            //     : 'Please enter text'
                                            // }
                                            placeholder={
                                              item.control_type === 'numeric'
                                                ? 'Enter Numeric Value'
                                                : item.control_type ===
                                                  'integer'
                                                ? 'Enter Numbers'
                                                : item.control_type === 'string'
                                                ? 'Enter Text'
                                                : item.control_type === 'date'
                                                ? 'Select Date'
                                                : 'Enter Value'
                                            }
                                            keyboardType={
                                              item.control_type === 'numeric'
                                                ? 'numeric' // Use 'numeric' keyboard for numeric control type
                                                : item.control_type ===
                                                  'integer'
                                                ? 'phone-pad' // Use 'phone-pad' keyboard for integer control type
                                                : 'default' // Use default keyboard for other cases
                                            }
                                            value={item.value}
                                            onChangeText={text =>
                                              handleChangeText(
                                                index,
                                                item.field_id,
                                                text,
                                                item,
                                              )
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
                                            }>
                                            <View
                                              style={{
                                                flexDirection: 'row', // Align items horizontally
                                                justifyContent: 'center',
                                                alignItems: 'center',
                                                height: 36,
                                              }}>
                                              <Icon
                                                name="calendar"
                                                size={18}
                                                color="gray"
                                              />
                                              <Text style={{marginRight: 8}}>
                                                {' '}
                                                {/* Add margin for spacing */}
                                                {item?.value
                                                  ? item.value
                                                  : 'Select Date'}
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
                                        )}
                                      </View>
                                    </View>
                                  )}
                                </View>
                              </View>
                            ))}
                          </View>
                        )}

                        {/* <View
                        style={{
                          backgroundColor: 'red',
                        }}>
                        {assignmentsarary?.map(item => (
                          <View style={{backgroundColor: 'orange'}}>
                            <Text>{item?.work_order_id}</Text>
                            <Text>{item?.technician_code}</Text>
                            <Text>{item?.note}</Text>
                          </View>
                        ))}
                      </View> */}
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
        <View style={CreateWoUiStyles.marginBottomProp} />

        <CreateWoSaveDiscardModal
          isVisible={isVisible}
          // backButtonFun={backBtnFun}
          onClose={() => setVisible(false)}
          // onCloseAlert={() => setModalVisible(false)}
          // equipObj={equipObj}
          // setEquipObj={setEquipObj}
          // createEquipFun={createEquipFun}
          route={route}
          navigation={navigation}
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
          // maximumDate={maxDate}
          onCancel={() => handleDatePickerModal()}
        />
        <DateTimePickerModal
          isVisible={timePickerStatus}
          mode={'time'}
          // date={new Date()} // Set the current time as default
          onConfirm={handleTimeConfirm}
          onCancel={() => handleTimePickerModal()}
        />

        <DateTimePickerModal
          isVisible={addfieldsDatePickerStatus}
          mode={Strings.DATEE}
          // date={new Date()} // Set the current time as default
          onConfirm={handleAddDateConfirm}
          onCancel={() => handleAddFieldDateModal()}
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
      </View>
    </SafeAreaView>
  );
};

export default CreateWorkOrderUi;
