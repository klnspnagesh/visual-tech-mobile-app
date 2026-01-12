import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Linking,
  StyleSheet,
  RefreshControl,
  Dimensions,
  Pressable,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { WoDetailsStyles } from './WoDetailsStyles';
import NotesItem from './NotesItem';
import moment from 'moment';
import { getSponsorCountry, getUserFromStorageAsync } from '../../services/LocalStorage';
import { getWorkorderDetailsasync } from '../../services/WorkOrderService';

import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import { alignProps, equipmentDeleteProp, FlexProps, IconSizes, increaseIconSize, JustifyContentProps } from '../../utils/Values';
import { SubNavigation } from '../../navigation/SubNavigation';
import {
  EQUIPMENT,
  NOTES,
  BOTTOM_TAB_NAVIGATION,
  Status,
  WINDOWWIDTH,
  notesTagsTypes,
  CREATEEQUIPMENT,
  Varaitions,
  PREFERENCES,
  ORIGINALWOMASTERFIELDS,
  getCountryCodeFromName,
  ADDEQUIPMENT,
  ContactDisplayFields,
} from '../../utils/constants';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';
import {
  workorderListAsync,
} from '../../services/AuthService';
import SelectComTypeModal from './modals/SelectComTypeModal';
import AdditionalFields from './AdditionalFields/AdditionalFields';
import EquipmentCard from '../equipment/components/EquipmentCard';
import TechnicianModal from '../technicians/TechnicianModal';
import { EventRegister } from 'react-native-event-listeners';
import { useFontSize } from '../../components/FontSizeContext';

import CreateContactModal from '../workorder/workorder/createWo/CreateContactModal';
import AddMemoryBoardNote from '../memoryBoard/AddMemoryBoardNote';
import {
  findByRecordeRcentViewExists,
} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';

import ColorModal from './ColorModal';
import db from '../../sqlDatabase/SqliteMainDb';

import MemoryBoardModalPreview from '../memoryBoard/MemoryBoardModalPreview';
import { useUuid } from '../../services/Uuid';

import TagItems from '../workorder/workorder/tags/TagItems';
import { deleteWoAssignment } from '../../sqlDatabase/LocalDbComponents/DbAssignmentTable';
import Loader from '../../utils/Loader';
import { WorkFlowStyles } from '../workflow/WorkFlowStyles';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';

import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import { useWebSocket } from '../WebSocket/WebSocketContext';

import { HandleModeChange } from '../../utils/OrientationChange';
import { deleteWorkflowEquipFun } from '../equipment/workflows/workflowEquipUtils';
import { getDynamicPreferences } from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import { getCustomerEquipmentCount } from '../../services/EquipmentServices';

import MemoryBoardIcon from '../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../assets/Images/BlueMemoryBoard.svg';
import ChatIcon from '../../assets/Images/chat.svg';
import LocationIcon from '../../assets/Images/location.svg';
import PhoneIcon from '../../assets/Images/phone.svg';
import PersonsIcon from '../../assets/Images/Persons.svg';
import BlackIcon from '../../assets/Images/EditPencil.svg';
import EquipIcon from '../../assets/Images/equipment.svg';
import ClipBoardIcon from '../../assets/Images/list.svg';
import EditPlusIcon from '../../assets/Images/EditPlus.svg';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import DeviceInfo from 'react-native-device-info';
import parsePhoneNumberFromString, { isValidPhoneNumber } from 'libphonenumber-js';
import { useRoute } from '@react-navigation/native';
import { Avatar } from 'react-native-paper';
import { mapsNavigation } from '../../config/Environment';
import { EquipmentTestIds, WorkOrderTestIds } from '../../utils/AutomationTestId';
import { getContactList } from '../../services/CreateWoService';
import ContactCard from '../workorder/workorder/createWo/CustomCreateUIComponents/ContactCard';
import ContactDeleteModal from './modals/ContactDeleteModal';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import { customerContactDelete, customerContactDeleteInLocalDb } from '../../services/CustomerService';
import DetailInfoSection from './WorkorderContainer/DetailSection/DetailInfoSection';
import DetailContactsSection from './WorkorderContainer/DetailSection/DetailContactsSection';
import DetailEquipmentSection from './WorkorderContainer/DetailSection/DetailEquipmentSection';
import DetailNotesSection from './WorkorderContainer/DetailSection/DetailNotesSection';

const WorkOrderDetails = ({ route, navigation }) => {
  const {
    sono,
    custNo,
    customerName,
    selectedNoteId,
    interfacenumber,
  } = route?.params;

  const orientation = HandleModeChange();
  const isTablet = DeviceInfo.isTablet();

  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(20, iconSize);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedNoteId2, setSelectedNoteId2] = useState(null);

  const [DetailsExpanded, setDetailsExpanded] = useState(false);
  const [ContactsExpanded, setContactsExpanded] = useState(false);
  const [NotesExpanded, setNotesExpanded] = useState(false);
  const [EquipmentsExpanded, setEquipmentsExpanded] = useState(false);
  const [CommunicationsExpanded, setCommunicationsExpanded] =
    useState(false);
  const [TechniciansExpanded, setTechniciansExpanded] = useState(false);
  const [ColorModalVisible, setColorModalVisible] = useState(false);
  const [equipmentId, setEquipmentId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [workflowId, setWorkflowId] = useState('');
  const [prevStatus, setPrevStatus] = useState(route?.params?.jobStatus);
  const [id, setId] = useState(null);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    useState(false);
  const [DeleteTag, SetDeleteTag] = useState({});

  const {
    serviceOrderNotes,
    setServiceOrderNotes,
    woDetails,
    setWoDetails,
    WoData,
    setWoData,
    WoTechinicians,
    setWoTechinicians,
    workOrderList,
    setWorkOrderList,
    getFlagForTabRender,
    resetFlagForTabRender,
    additionalFieldsRes,
    setAdditionalFieldsRes,
    contactDisplayObj,
    setcontactDisplayObj,
    statusData,
    additionalContacts,
    setAdditionalContacts,
    woScheduledDate,
    setwoScheduledDate,
    workodrDetailsTags,
    setworkodrDetailsTags,
    selectedItem,
    setSelectedItem,
    showHideFields,
    setShowHideFields
  } = useTabData();


  const [initialLoading, setInitialLoading] = useState(false);

  const [additionalFields, setAdditionalFields] = useState(false);
  const [equipList, setEquipList] = useState(0);

  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    useState(false);
  const [TechnicianModalVisible, setTechnicianModalVisible] =
    useState(false);
  const [techName, setTechName] = useState('');
  const [techId, setTechId] = useState('');
  const [isInMemoryBoard, setIsInMemoryBoard] = useState(false);

  const [isNoteModalVisible, setNoteModalVisible] = useState(false);

  const [MemoryBoardPreview, setMemoryBoardPreview] = useState(false);


  const handleDetailsSelectedNoteId = noteId => {
    setSelectedNoteId2(noteId);
  };

    const avatariconSizeValue = increaseIconSize(30, iconSize);
  const [selComTypeModal, setSelComTypeModal] = useState(false);
  const [createEqpenable, setCreateEqpenable] = useState(false);
  const [communicationEnable, setCommunicationenable] = useState(false);
  const [contactDeleteItem, setContactDeleteItem] = useState({});
  const [contactDeleteModal, setContactDeleteModal] = useState(false);
  const [contactDelete, setContactDelete] = useState(false);
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [editContactModal, setEditContactModal] = useState(false);
  const [editContactData, setEditContactData] = useState({});
  const scrollRef = useRef(null);
  const rightViewRef = useRef(null);
  const tagsViewRef = useRef(null);
  const reasonViewRef = useRef(null);
  const descViewRef = useRef(null);
  const [rightEndY, setRightEndY] = useState(0);
  const [tagsStartY, setTagsStartY] = useState(0);
  const [reasonStartY, setReasonStartY] = useState(0);
  const [descStartY, setDescStartY] = useState(0);
  const isFocused = useIsFocused();
const [expanded, setExpanded] = useState(false);
const [showDots, setShowDots] = useState(false);
 const containerWidth =
    tagsStartY <= rightEndY - 1
      ? orientation !== 'LANDSCAPE'
        ? WINDOWWIDTH * 0.68
        : isTablet
        ? WINDOWWIDTH * 1.4
        : WINDOWWIDTH * 1.6
      : orientation !== 'LANDSCAPE'
      ? WINDOWWIDTH
      : isTablet
      ? WINDOWWIDTH * 1.6
      : WINDOWWIDTH * 1.9;

  const scrollWidth = containerWidth * 0.8;

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const woRes = await workorderListAsync(sono);
      await insertOrReplaceBulkObjects(woRes);

      await getWorkOrdersDetails();
    } catch (error) {
    } finally {
      setRefreshing(false);
    }
  };

  const funExpand = item => {
    switch (item) {
      case Strings.WODETAILSDETAILS:
        setDetailsExpanded(!DetailsExpanded);
        break;
      case Strings.WODETAILSNOTES:
        setNotesExpanded(!NotesExpanded);
        break;
      case Strings.CONTACTS:
        setContactsExpanded(!ContactsExpanded);
        break;
      case Strings.ADDITIONAL_FIELDS:
        setAdditionalFields(!additionalFields);
        break;
      case Strings.WODETAILSEQUIPMENTS:
        setEquipmentsExpanded(!EquipmentsExpanded);
        break;
      case Strings.WODETAILSCOMMUNICATIONS:
        setCommunicationsExpanded(!CommunicationsExpanded);
        break;
      case Strings.WODETAILSTECHNICIANS:
        setTechniciansExpanded(!TechniciansExpanded);
        break;
      default:
        break;
    }
  };



  const selectassignment = () => {
    return new Promise((_resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM assignment where work_order_id=?',
          [MathTruncHandler(sono)],
          (_, { rows }) => {
            const data = rows.raw();
            setwoScheduledDate(data[0]);
            _resolve(true);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
  };

  const handleNewTagPush = async tag => {
    setworkodrDetailsTags(prevTags => [...prevTags, tag]);
    setServiceId('');
  };

  const handleDeletedNotePush = deletedNoteId => {
    setServiceOrderNotes(prevNotes => {
      const updatedNotes = prevNotes.filter(
        note => parseInt(note.note_id) !== parseInt(deletedNoteId),
      );
      return updatedNotes;
    });
  };


  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
  };


  const tagUpdated = value => {
    const tagId = value?.id ? MathTruncHandler(value?.id) : MathTruncHandler(value?.tag_id);
    const updateTagArr = workodrDetailsTags?.filter(
      it => MathTruncHandler(it.id) !== tagId,
    );
    setworkodrDetailsTags(updateTagArr);
  };

  const wolinkedTechs = async res => {
    const wotechs = await Promise.all(
      res?.WorkOrderDetails?.Technician.map(async item => {
        const technicianId = item?.technician_code;

        return new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM Technician WHERE technician_code = ?',
              [technicianId],
              (_tx, results) => {
                if (results.rows.length > 0) {
                  const technician = results.rows.item(0);

                  resolve(technician);
                } else {
                  resolve(null);
                }
              },
              error => {
                reject(error);
              },
            );
          });
        });
      }),
    );

    return wotechs.filter(tech => tech !== null);
  };

  const handleNewPrimaryContact = React.useCallback(async (contactItem) => {
    if (contactItem?.success) {
      const primary = contactItem?.data || {};
      const fullName = primary?.name?.split(' ')
      setcontactDisplayObj(prev => ({
        ...prev,
        contact_id: primary?.contact_id,
        first_name: primary?.first_name || fullName[0],
        last_name: primary?.last_name || fullName[1],
        telephone: primary?.telephone,
        email: primary?.email,
        note: primary?.note,
        picture: primary?.picture,
        name: primary?.name,
      }));
    }
  }, [contactDisplayObj, showHideFields]);

  const deleteTechFormDetails = async () => {
    const removeDetailsTech = await deleteWoAssignment(techId, sono);
    if (removeDetailsTech > 0) {
      const deletedTech = WoTechinicians.filter(item => item.id !== techId);
      setWoTechinicians(deletedTech);
      setTechnicianModalVisible(false);
    }
  };

  const toggleModal = () => {
    setNoteModalVisible(!isNoteModalVisible);
  };

  const handleAdditionalContactsData = async (res) => {
        const contacts = await getContactList(custNo);
        setAdditionalContacts(
         contacts?.filter(contact => contact?.contact_id != res?.WorkOrderDetails?.contact?.contact_id)
        ) 
  }

const handleTechinicainData = async(res) => {
  const workordertechs = await wolinkedTechs(res);
        const uniqueArray = Array.from(
          new Map(workordertechs.map(tech => [tech.technician_id, tech])).values(),
        );
        setWoTechinicians(uniqueArray);
}

const handleContactData = (res) => {
  fetchFormattedPhone(res?.WorkOrderDetails?.contact).then(formattedPhone => {
          setcontactDisplayObj({
            ...res?.WorkOrderDetails?.contact,
            telephone: formattedPhone, // ✅ replace telephone directly
          })
          })
}

  const getWorkOrdersDetails = useCallback(async () => {
    try {
      

      const response = await getDynamicPreferences(PREFERENCES.WorkOrder);
      const parsed = JSON.parse(response[0].work_order_preferences);
      const filteredParse = parsed?.filter(item => !item?.additional);
      setShowHideFields(filteredParse);
      const additional_fields = parsed?.filter(item => item?.additional);

      const res = await getWorkorderDetailsasync(
        sono,
        id,
        custNo,
        additional_fields,
      );
      if (res) {
        setWoData(res)
        setWoDetails(res?.WorkOrderDetails)
        handleTechinicainData(res)
        handleContactData(res)
        handleAdditionalContactsData(res)
        getCustomerEquipmentList();
        selectassignment()
          setAdditionalFieldsRes(res?.WorkOrderDetails?.additional_fields)
          setWorkOrderList(res?.WorkOrderDetails?.equipments)
          setworkodrDetailsTags(res?.WorkOrderDetails?.tags)
          setServiceOrderNotes(res?.WorkOrderDetails?.notes)
          setPrevStatus(res?.WorkOrderDetails?.status)
        

        setTimeout(() => {
     rightViewRef.current?.measure((x, y, width, height, pageX, pageY) => {
       setRightEndY(pageY + height);
     });
  
     tagsViewRef.current?.measure((x, y, width, height, pageX, pageY) => {
       setTagsStartY(pageY);
     });
  
     reasonViewRef.current?.measure((x, y, width, height, pageX, pageY) => {
       setReasonStartY(pageY);
     });
  
     descViewRef.current?.measure((x, y, width, height, pageX, pageY) => {
       setDescStartY(pageY);
     });
   }, 100);
      }
    } catch (error) {
    } finally {
      setInitialLoading(false);
    }
  }, [ ]);

  const fetchFormattedPhone = async (contactList) => {
    try {
      const sponsorCountry = await getSponsorCountry();

      if (!contactList?.telephone) return contactList?.telephone;

      const parsedNumber = parsePhoneNumberFromString(
        contactList.telephone,
        getCountryCodeFromName(sponsorCountry?.country) || 'US'
      );

      return parsedNumber && isValidPhoneNumber(parsedNumber.number)
        ? parsedNumber.formatNational()
        : contactList.telephone;
    } catch {
      return contactList?.telephone;
    }
  };

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };



  const removeItem = (woId, recentViewId) => {
    setIsInMemoryBoard(false);
  };
  const showWorkOrderDetailsHandle =  (_newStatus=true) => {
     setDetailsExpanded(_newStatus);
    setNotesExpanded(_newStatus);
    setContactsExpanded(_newStatus);
    setAdditionalFields(_newStatus);
    setEquipmentsExpanded(_newStatus);
    setCommunicationsExpanded(_newStatus);
    setTechniciansExpanded(_newStatus);
  };

  const userIdHandler = async() => {
    
    const user = await getUserFromStorageAsync(Strings.EMPID)
    setId(user)
  }
  useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'DETAIL_SYNC_CALL',
      syncResp => {
        checkMemoryBoard(syncResp);
        getWorkOrdersDetails();
      }
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [getWorkOrdersDetails]);
  
  useEffect(() => {
    userIdHandler()
    setInitialLoading(true);
    const showInst = EventRegister.addEventListener(
      'EXPANDED_ALL_WORKORDER_DETAILS',
      _newStatus => {
        showWorkOrderDetailsHandle(_newStatus);
      },
    );
    const sub = Dimensions.addEventListener('change', () => {
      setOrientationKey(prev => prev + 1); // forces re-render
    });
    return () => { 
        EventRegister.removeEventListener(showInst);
        sub?.remove();
    };
  }, []);


  const checkAndUpdateData = useCallback(async () => {

    const tabFlag = await getFlagForTabRender();
    if (!WoData || tabFlag || isFocused) {
      triggerApiIfNeeded();
    }

    if (tabFlag) resetFlagForTabRender();
  }, [ triggerApiIfNeeded]);

  const getEnablevalues = async () => {
    const communication_enable = await getUserFromStorageAsync(
      'communication_enable',
    );
    setCommunicationenable(communication_enable);
    const equipment_enable = await getUserFromStorageAsync('create_equipment');
    setCreateEqpenable(equipment_enable);
  };
  useFocusEffect(
    useCallback(() => {
      checkAndUpdateData();
      getEnablevalues();
      checkMemoryBoard();
      // getWorkOrdersDetails();
    }, [checkAndUpdateData]),
  );


  const checkMemoryBoard = async (syncResp) => {
    const flag = await findByRecordeRcentViewExists(
      10,
      MathTruncHandler(sono),
      notesTagsTypes?.work_order,
      MathTruncHandler(sono),
    );
    if(flag){
      setIsInMemoryBoard(true);
    }else{
      setIsInMemoryBoard(syncResp);
    }
  };

  const triggerApiIfNeeded = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');

    getWorkOrdersDetails();
    setSelectedNoteId2(selectedNoteId);
  };



  const handleinstantNotePush = (instantnote, isEdited) => {
    const noteData = instantnote?.data?.note;

    if (isEdited) {
      setSelectedNoteId2(MathTruncHandler(noteData?.id));
      const updatedNoteList = serviceOrderNotes.map(note => {
        if (
          MathTruncHandler(note.note_id).toString() ===
          MathTruncHandler(noteData?.id).toString()
        ) {
          return { ...note, note: noteData?.note };
        } else {
          return note;
        }
      });

      setServiceOrderNotes(updatedNoteList);
    } else {
      setSelectedNoteId2(noteData?.id);
      setServiceOrderNotes(prevNotes => [
        ...prevNotes,
        mapSourceToTarget(instantnote),
      ]);
    }
  };

  const refreshnewEquipment = _equipement => {
    navigation.goBack();
  };


  function mapSourceToTarget(sourceObj) {
    const noteData = sourceObj.data.note;
    const targetObj = {
      work_order_id: noteData.workorder_id,
      reference_id: noteData.reference_id,
      reference_type: noteData.reference_type,
      uuid_id: noteData.uuid_id,
      created_date: noteData.created_date,
      title: noteData.title,
      modified_date: noteData.modified_date,
      modified_by: noteData.modified_by,
      transaction_id: noteData.transaction_id,
      created_by: noteData.created_by,
      note: noteData.note,
      type: noteData.type,
      note_id: noteData.id,
    };
    return targetObj;
  }
  


const isFieldVisible = fieldName =>
    showHideFields?.some(i => i?.master_field === fieldName && i?.view);
  const isCustomerNameVisible =
    isFieldVisible(ORIGINALWOMASTERFIELDS.CUSTOMERNAME) &&
    !!WoData?.WorkOrderDetails?.Customer?.name;
   const isWoNameVisible =
    isFieldVisible(ORIGINALWOMASTERFIELDS.WORKORDERNAME) &&
    !!WoData?.WorkOrderDetails?.name;
  const isAddressVisible =
    isFieldVisible(ORIGINALWOMASTERFIELDS.ADDRESS) &&
    !!WoData?.WorkOrderDetails?.woAdress;
  const isReasonVisible =
    isFieldVisible(ORIGINALWOMASTERFIELDS.WOREASON) &&
    !!WoData?.WorkOrderDetails?.reason?.length;
  const isDescriptionVisible =
    isFieldVisible(ORIGINALWOMASTERFIELDS.WODESCRIPTION) &&
    !!WoData?.WorkOrderDetails?.description?.length;
  const shouldShowWorkOrderType =
    isFieldVisible(ORIGINALWOMASTERFIELDS.WOTYPE) &&
    !!woDetails?.work_order_type;
  const shouldShowCallType =
    isFieldVisible(ORIGINALWOMASTERFIELDS.CALLTYPECODE) &&
    !!woDetails?.call_type_code;
  const isScheduledVisible =
    isFieldVisible(ORIGINALWOMASTERFIELDS.WODATE) &&
    !!woScheduledDate?.scheduled;
  const isScheduledTimeVisible =
    isFieldVisible(ORIGINALWOMASTERFIELDS.WOTIME) &&
    !!woScheduledDate?.scheduled_time;
  const isTechnicianVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.WOTECHNICIAN,
  );
  const isContactVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.CONTACT,
  );
  const isWoCommentVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.WOCOMMENT) && !!woDetails?.work_comment;
  const isBillCommentVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.WOCOMMENT) && !!woDetails?.bill_comment;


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

  const detailsInfo = woDetails?.woAdress
  const fullAddress = [
    detailsInfo?.street_1,
    detailsInfo?.street_2,
    detailsInfo?.city,
    detailsInfo?.state,
    detailsInfo?.zip,
    detailsInfo?.country,
  ]
    .filter(Boolean)
    .join(", ");

  const mapUrl = fullAddress ? `${mapsNavigation?.locationUrl}${encodeURIComponent(fullAddress)}` : 'null';
  const iconColor = mapUrl ? Colors.black : '#f0eeed';

    const [orientationKey, setOrientationKey] = useState(0);


  const handleEquipmentNavigation = () => {
    if (workOrderList?.length > 0 || equipList > 0) {
      SubNavigation({
        to: ADDEQUIPMENT,
        navigation: navigation,
        params: {
          sono: route?.params?.sono,
          jobStatus: route?.params?.jobStatus,
          custNo: route?.params?.custNo,
          customerName: route?.params?.customerName,
          interfacenumber: route?.params?.interfacenumber,
          customerDesc: route?.params?.customerDesc,
          work_order_workflow_id: 0,
          workorder_step_id: 0,
          pageName: 'workorder',
          onPressing: Strings.CURRENT_EQUIPMENT,
        },
      })
    } else {
      SubNavigation({
        to: CREATEEQUIPMENT,
        navigation: navigation,
        params: {
          equipment_id: 0,
          sono: route?.params?.sono,
          jobStatus: route?.params?.jobStatus,
          custNo: route?.params?.custNo,
          customerName: route?.params?.customerName,
          interfacenumber:
            route?.params?.interfacenumber,
          customerDesc: route?.params?.customerDesc,
          work_order_workflow_id:
            route?.params?.work_order_workflow_id || 0,
          workorder_step_id: 0,
          type: 'Add',
          refreshnewEquipment: refreshnewEquipment,
          pageName: route?.params?.pageName
            ? route?.params?.pageName
            : 'workorder',
        },
      });
    }
  };




  const getNameInitials = (name) => {
    if (!name) return '';
    const nameArray = name.trim().toUpperCase().split(/\s+/);
    if (nameArray.length > 1) {
      // Take first letter of first two words
      return `${nameArray[0][0]}${nameArray[1][0]}`;
    } else {
      // Take first two letters of single word
      return nameArray[0].substring(0, 2);
    }
  };

const CONTACT_SIZE = { avatar: 30 };

    const RenderContactItem = React.memo(({ item }) => {
      const handleEdit = () => handleContactEdit(item);
      const handleDelete = () => itemToBeDeleted(item, false);

      return (
        <View style={{ paddingHorizontal: 4 }}>
          <ContactCard
            item={item}
            size={CONTACT_SIZE} // memoized constant
            communicationEnable={communicationEnable}
            onPressEdit={handleEdit}
            onLongPressDelete={handleDelete}
            navigation={navigation}
            disabled={false}
          />
        </View>
      );
    });


  const itemToBeDeleted = (item,primaryContact) => {
    setContactDeleteItem({
      item: item,
      isPrimary: primaryContact,
    })
    openContactDeleteModal();
  };

  const handleContactEdit = (item) => {
    setEditContactModal(!editContactModal);
    setEditContactData(item);
  };

  const openContactDeleteModal = () => {
    setContactDeleteModal(true);
  }

  const closeContactDeleteModal = () => {
    setContactDeleteModal(false);
    setContactDeleteItem({});
  }

  const handleDeleteCustomerContact = async () => {
    setContactDelete(true);
    const deleteResponse = await customerContactDelete(
      contactDeleteItem?.item?.customer_id,
      contactDeleteItem?.item?.contact_id,
    );
    if (!deleteResponse?.success) {
      setContactDeleteModal(false);
      setContactDelete(true);
      setMessageModalVisible(true);
      setShowMessage(deleteResponse?.reason);
      return;
    }
    await customerContactDeleteInLocalDb(
      contactDeleteItem?.item?.customer_id,
      contactDeleteItem?.item?.contact_id,
    );
    if (contactDeleteItem?.isPrimary) {
      setcontactDisplayObj({});
    } else {
      setAdditionalContacts(prev =>
        prev?.filter(item => item.contact_id != contactDeleteItem?.item?.contact_id)
      );
    }
    setContactDelete(true);
    setContactDeleteModal(false);
  }

  const closeShowMessageModalhandler = () => {
    setMessageModalVisible(false);
    setShowMessage('');
    setContactDelete(false);
  }

  const handleEditedContact = item => {
    if (item?.contact_id == contactDisplayObj?.contact_id) {
      setcontactDisplayObj(item);
    } else {
      setAdditionalContacts(
        additionalContacts.map(contact =>
          contact.contact_id === item.contact_id ? item : contact
        )
      );
    }
  };

  const InfoExpandHandler = () => {
    funExpand(Strings.WODETAILSDETAILS)
  }

  const toggleInfoHandler = (isExpanded) => {
    setDetailsExpanded(isExpanded)
  }

  const navigateToCommuncation = () => {
        navigation.navigate(BOTTOM_TAB_NAVIGATION, {
          screen: Strings.COMMUNICATION,
          params: {
            ConArr: [],
            sono: sono,
          },
        })
  }

  const phoneLink = async () => {
  try {
    const sponsorCountry = await getSponsorCountry();
    const callingCode = sponsorCountry?.callingCode || "";
    const rawPhone = WoData?.WorkOrderDetails?.Customer?.phone

    if (!rawPhone) {
      return;
    }
    const cleaned = rawPhone.replace(/\D/g, "");
    const fullNumber = `tel:+${callingCode}${cleaned}`;

    Linking.openURL(fullNumber);
  } catch (error) {
  throw new Error('Unable to make phone call');
}

};

  const mapUrlHandler = () => {
    Linking.openURL(mapUrl)
  }
  const memoryBoardToggleHandler = () => {
                            setMemoryBoardPreview(!MemoryBoardPreview);
                            setSelectedItem({
                              ...WoData.WorkOrderDetails,
                              type: 'WORKORDER',
                            });
                          
  }
  
  const addMeomoryboardHandler = () => {
      setAddMemoryBoardModalVisible(true);
    }

  const addTagHandler = () => {
    
  setColorModalVisible(true);
  setServiceId(sono);
                    
  }

  const expandImagesHandler = () => {
    setExpanded(true)
  }
  const collapseImagesHandler = () => {
    setExpanded(false)
  }

  const handleTechnicianModal = (item) => {
    setTechnicianModalVisible(true);
    setTechName(item?.name);
    setTechId(item.id);                          
  }

  const toggleContactExpand = (isExpanded) => {
    setContactsExpanded(isExpanded)
  }

  const contactexpandHandler = () => {
    funExpand(Strings.CONTACTS)
  }

  const addContactHandler = () => {
       SubNavigation({
                          to: 'CustomerContacts',
                          navigation: navigation,
                          customerIdforContact: route?.params?.custNo,
                          params: {
                            // getContactFromStorage,
                            customerIdforContact: route?.params?.custNo,
                            newPrimaryContact: handleNewPrimaryContact,
                            woNo: sono
                          },
                        });
  }

  const editContactHandler = () => {
    handleContactEdit(contactDisplayObj)
  }

  const deleteContactHandler = () => {
      itemToBeDeleted(contactDisplayObj, true)
  }

  const equipmentExpandHandler = () => {
    funExpand(Strings.WODETAILSEQUIPMENTS)
  }

  const toggleEquipmentExpand = (isExpanded) => {
    setEquipmentsExpanded(isExpanded)
  }

  const noteExpandHandler = () => {
    funExpand(Strings.WODETAILSNOTES)
  }

  const toggleNotesExpand = (isExpanded) => {
    setNotesExpanded(isExpanded)
  }

  const handleNotesModal = () => {
      setNoteModalVisible(!isNoteModalVisible);
  }

    const communicationExpandHandler = () => {
    funExpand(Strings.WODETAILSCOMMUNICATIONS)
  }

  const toggleCommunicationExpand = (isExpanded) => {
    setCommunicationsExpanded(isExpanded)
  }

  const handleCommuncationTypeModal = () => {
      setSelComTypeModal(!selComTypeModal)
  }






  return (
    <ScrollView
      ref={scrollRef}
      style={WoDetailsStyles.mainView}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }>
      {initialLoading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <View
          pointerEvents={
            statusData?.complete_status == 1 ? Status.NONE : Status.AUTO
          }>
          <DetailInfoSection sono={sono} customerName ={customerName} navigation={navigation} />

          {isContactVisible && <DetailContactsSection sono={sono} navigation={navigation} custNo={custNo} />}
          <AdditionalFields
            additionalFields={additionalFields}
            setAdditionalFields={() => setAdditionalFields(!additionalFields)}
            navigation={navigation}
            funExpand={funExpand}
            additionalFieldsRes={additionalFieldsRes}
          />

          <DetailEquipmentSection route={route} navigation={navigation} id={id} />

          <DetailNotesSection route={route} navigation={navigation} id={id} />
          {communicationEnable === true && (
            <Collapse
              isExpanded={!CommunicationsExpanded}
              onToggle={toggleCommunicationExpand}>
              <CollapseHeader>
                <Pressable
                  onPress={communicationExpandHandler}
                  style={WoDetailsStyles.collapseHeaderView}>
                  <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                    <View style={WoDetailsStyles.iconTxtView}>
                      <Pressable
                        >
                        <View
                          style={WoDetailsStyles.newVectorEqptIcon(iconSize)}>
                          <ChatIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                            color={'black'}
                          />
                        </View>
                      </Pressable>
                      <View>
                        <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                          {Strings.COMMUNICATION}
                        </Text>
                      </View>
                    </View>
                    {statusData?.complete_status != 1 && (
                      <View style={WoDetailsStyles.communicationadd}>
                        <Pressable
                          onPress={handleCommuncationTypeModal}>
                          <Icon
                            name={Strings.ADDPLUS}
                            size={increaseIconSize(IconSizes.LARGE, iconSize)}
                            color={Colors.shadow}
                            style={WoDetailsStyles.iconStyle}
                          />
                        </Pressable>
                      </View>
                    )}
                  </View>
                </Pressable>
              </CollapseHeader>
              <CollapseBody>
              </CollapseBody>
            </Collapse>
          )}
          <View style={WoDetailsStyles.spacingView} />
          {(editContactModal) && (<CreateContactModal
            handleModalContact={() => {
              setEditContactModal(false);
            }}
            handleModal={editContactModal}
            cidNo={route?.params?.custNo}
            editData={editContactData}
            setNewContact={handleEditedContact}
            editContactModal={editContactModal}
          />)}



          {DeleteTagModalVisible && (<DeleteTagModal
            handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
            handleDeleteTagCloseModal={DeleteTagModalVisible}
            navigation={navigation}
            tagname={DeleteTag}
            tagupdate={value => tagUpdated(value)}
          />)}
          {selComTypeModal && (<SelectComTypeModal
            navigation={navigation}
            handleModal={selComTypeModal}
            handleComModal={() => setSelComTypeModal(false)}
          />)}

          {isNoteModalVisible && (<AddEditNoteNewModal
            NoteModalVisible={isNoteModalVisible}
            handleNoteModal={toggleModal}
            sono={sono}
            jobStatus={prevStatus}
            interfacenumber={interfacenumber}
            custNo={custNo}
            customerName={customerName}
            work_order_workflow_id={0}
            workorder_step_id={0}
            action={Strings.WORKORDERNOTE}
            flag={true}
            isDetailsNotes={true}
            isWorkflowsAdd={true}
            newFigmaScreens={true}
            isdetailsDel={true}
            handleDetailsSelectedNoteId={handleDetailsSelectedNoteId}
            handleinstantNotePush={handleinstantNotePush}
            isEdited={false}
          />)}



            {messageModalVisible && (<ShowMessageModal
              handleMessageModal={closeShowMessageModalhandler}
              messageModalVisible={messageModalVisible}
              showMessage={showMessage}
              multipleActions={false}
              primaryResponseButton={Strings.BTNPOSITIVE}
            />)}
        </View>
      )}
    </ScrollView>
  );
};

export default WorkOrderDetails;

const styles = StyleSheet.create({
  avatarMainView: {
    height: 40,
    width: 40,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  avatarSubView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  customerDetails: iconSize => ({
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginLeft: 8,
    resizeMode: 'contain',
  }),
  wocomment: { paddingHorizontal: 12, flexDirection: 'row', marginTop: 1 },
  addressView: orientation => ({
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    width: orientation == Varaitions.LANDSCAPE ? '115%' : '120%',
  }),
  labelStyles:{color:Colors.black},
  avatar: {
    backgroundColor: Colors.tochableColor,// customize color
    height: 30, width: 30,
    justifyContent: 'center', alignItems: 'center'
  },
  iconView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  mainView: {
    flex: 1,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 4,
    marginTop: 7,
    width: '96%',
  },
});
