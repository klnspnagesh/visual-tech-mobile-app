import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  Linking,
  StyleSheet,
  RefreshControl,
  Alert,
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
import TagNameModal from '../workorder/modals/tagdeletemodal/TagNameModal';
import { alignProps, equipmentDeleteProp, FlexProps, FontsFamily, IconSizes, increaseIconSize, JustifyContentProps } from '../../utils/Values';
import { SubNavigation } from '../../navigation/SubNavigation';
import {
  EQUIPMENT,
  NOTES,
  BOTTOM_TAB_NAVIGATION,
  TWILIO_TOKEN,
  EMAIL,
  PASSWORD,
  Status,
  ADDEQUIPMENT,
  WINDOWWIDTH,
  notesTagsTypes,
  WINDOWHEIGHT,
  CREATEEQUIPMENT,
  Varaitions,
  PREFERENCES,
  ORIGINALWOMASTERFIELDS,
  getCountryCodeFromName,
} from '../../utils/constants';

import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { WoListImageModal } from '../workorder/modals/wolistimagemodal/WoListImageModal';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';

import UserAvatar from 'react-native-user-avatar';

import NetInfo from '@react-native-community/netinfo';

import WOCommunicationList from './WOCommunicationList';
import {
  getModifiedWoByDate,
  readMailsFromCust,
  workorderListAsync,
} from '../../services/AuthService';
// import {Client} from '@twilio/conversations';
import SelectComTypeModal from './modals/SelectComTypeModal';
import AdditionalFields from './AdditionalFields/AdditionalFields';
import EquipmentCard from '../equipment/components/EquipmentCard';
import CreateWoUiStyles from '../workorder/workorder/createWo/CreateWoUiStyles';
import TechnicianModal from '../technicians/TechnicianModal';
import { EventRegister } from 'react-native-event-listeners';
import { useFontSize } from '../../components/FontSizeContext';

import CreateContactModal from '../workorder/workorder/createWo/CreateContactModal';
import AddMemoryBoardNote from '../memoryBoard/AddMemoryBoardNote';
import {
  fetchSingeResultSet,
  findByRecordeRcentViewExists,
} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';

import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import ColorModal from './ColorModal';
import db from '../../sqlDatabase/SqliteMainDb';
import { WorkOrderUseContext } from '../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';

import MemoryBoardModalPreview from '../memoryBoard/MemoryBoardModalPreview';
import { generateUuiduuidv4, useUuid } from '../../services/Uuid';

import TagItems from '../workorder/workorder/tags/TagItems';
import { deleteWoAssignment } from '../../sqlDatabase/LocalDbComponents/DbAssignmentTable';
import Loader from '../../utils/Loader';
import OverlayLoader from '../../utils/OverlayLoader';
import { WorkFlowStyles } from '../workflow/WorkFlowStyles';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';

import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import { useWebSocket } from '../WebSocket/WebSocketContext';

import { HandleModeChange } from '../../utils/OrientationChange';
import { getImageUri } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import { deleteWorkflowEquipFun } from '../equipment/workflows/workflowEquipUtils';
import useIsConnected from '../../components/atoms/useIsConnected';
import { getDynamicPreferences } from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import AddEquipmentModal from '../equipment/modals/AddEquipmentModal';
import { getCustomerEquipmentCount } from '../../services/EquipmentServices';

import MemoryBoardIcon from '../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../assets/Images/BlueMemoryBoard.svg';
import ChatIcon from '../../assets/Images/chat.svg';
import LocationIcon from '../../assets/Images/location.svg';
import PhoneIcon from '../../assets/Images/phone.svg';
import PersonIcon from '../../assets/Images/PersonButton.svg';
import PersonsIcon from '../../assets/Images/Persons.svg';
import BlackIcon from '../../assets/Images/EditPencil.svg';
import EquipIcon from '../../assets/Images/equipment.svg';
import ClipBoardIcon from '../../assets/Images/list.svg';
import EditPlusIcon from '../../assets/Images/EditPlus.svg';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import DeviceInfo from 'react-native-device-info';
import { processSocketWorkOrderData } from '../workflow/SocketWorkflows/handleSocketWorkflows';
import parsePhoneNumberFromString, { isValidPhoneNumber } from 'libphonenumber-js';

const WorkOrderDetails = ({ route, navigation }) => {
  const {
    sono,
    custNo,
    customerName,
    selectedNoteId,
    jobStatus,
    interfacenumber,
    woObject,
  } = route?.params;

  const orientation = HandleModeChange();

  const uuid = useUuid();
  const isConnected = useIsConnected();
  const isTablet = DeviceInfo.isTablet();

  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(20, iconSize);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedNoteId2, setSelectedNoteId2] = useState(null);

  const [DetailsExpanded, setDetailsExpanded] = React.useState(false);
  const [ContactsExpanded, setContactsExpanded] = React.useState(false);
  const [NotesExpanded, setNotesExpanded] = React.useState(false);
  const [EquipmentsExpanded, setEquipmentsExpanded] = React.useState(false);
  const [CommunicationsExpanded, setCommunicationsExpanded] =
    React.useState(false);
  const [TechniciansExpanded, setTechniciansExpanded] = React.useState(false);
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);

  const [workOrderAttachments] = React.useState('');
  const [woListforFilter, setWoListforFilter] = React.useState([]);

  const [loading, setLoading] = useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [equipmentId, setEquipmentId] = React.useState('');
  const [serviceId, setServiceId] = React.useState('');
  const [workflowId, setWorkflowId] = React.useState('');
  const [prevStatus, setPrevStatus] = React.useState(route?.params?.jobStatus);
  const [id, setId] = React.useState(null);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
  const [TagFullName, SetTagFullName] = React.useState({});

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
    woScheduledDate,
    setwoScheduledDate,
    workodrDetailsTags,
    setworkodrDetailsTags,
    selectedItem,
    setSelectedItem,
    workflows,
    setworkflows,
    expandedSteps,
    setExpandedSteps,
    showHideFields,
    setShowHideFields
  } = useTabData();

  const { getFlagForSocketRender, resetFlagForSocketRender } = useWebSocket();

  const [initialLoading, setInitialLoading] = useState(!WoData);

  // const [showHideFields, setShowHideFields] = useState([]);

  const [additionalFields, setAdditionalFields] = React.useState(false);
  const [equipList, setEquipList] = React.useState(0);

  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    useState(false);
  const [TechnicianModalVisible, setTechnicianModalVisible] =
    React.useState(false);
  const [techName, setTechName] = React.useState('');
  const [techId, setTechId] = React.useState('');
  const [createContactModal, setCreateContactModal] = React.useState(false);
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);

  const [isNoteModalVisible, setNoteModalVisible] = React.useState(false);

  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);

  const [memoryBoardNote, setmemoryBoardNote] = React.useState([]);
    const [newPrimaryContact, setNewPrimaryContact] = React.useState({});

  const [contactObj, setContactObj] = React.useState({});
  const handleDetailsSelectedNoteId = noteId => {
    setSelectedNoteId2(noteId);
  };

  const [dataArr, setDataArr] = React.useState([]);
  const [techAvatar, setTechAvatar] = useState('');
  const [selComTypeModal, setSelComTypeModal] = React.useState(false);
  const [totalCountStatus, setTotalCountStatus] = useState(0);
  const [completeCountStatus, setCompleteCountStatus] = useState(0);
  const [editContactModal, setEditContactModal] = React.useState(false);
  const [createEqpenable, setCreateEqpenable] = React.useState(false);
  const [communicationEnable, setCommunicationenable] = useState(false);
  const [addEquipmentModal, setAddEquipmentModal] = React.useState(false);
  const [customerAllContactsList, setcustomerAllContactsList] =
    React.useState('');
  const scrollRef = useRef(null);
  const rightViewRef = useRef(null);
  const tagsViewRef = useRef(null);
  const reasonViewRef = useRef(null);
  const descViewRef = useRef(null);
  const [rightEndY, setRightEndY] = useState(0);
  const [tagsStartY, setTagsStartY] = useState(0);
  const [reasonStartY, setReasonStartY] = useState(0);
  const [descStartY, setDescStartY] = useState(0);
  const { handleIconStatusShow } = UseAppContext();
  const { dispatch } = WorkOrderUseContext();
  const state = WorkOrderUseContext();
  const isFocused = useIsFocused();

  useEffect(() => {
    const checkStepCompletion = async workOrderId => {
      try {
        const totalCount = await getCount(workOrderId, false);
        const completeCount = await getCount(workOrderId, true);
        setTotalCountStatus(totalCount);
        setCompleteCountStatus(completeCount);
        return totalCount === completeCount;
      } catch (error) {
        return false;
      }
    };

    checkStepCompletion(sono)
      .then(result => {
        if (
          result === true &&
          totalCountStatus !== 0 &&
          completeCountStatus !== 0 &&
          state.WfConformClick === true
        ) {
          dispatch({
            type: 'WORK_FLOW_STATUS',
            payload: true,
          });
        } else if (
          result === true &&
          totalCountStatus === 0 &&
          completeCountStatus === 0
        ) {
          dispatch({
            type: 'WORK_FLOW_STATUS',
            payload: false,
          });
        } else {
          dispatch({
            type: 'WORK_FLOW_STATUS',
            payload: false,
          });
        }
      })
      .catch(_error => { });
  }, [
    dispatch,
    sono,
    isFocused,
    totalCountStatus,
    completeCountStatus,
    state.WfConformClick,
  ]);

  useEffect(() => {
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
  }, [WoData, workodrDetailsTags]);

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


  const getAvatarInitials = item => {
    return item?.name?.trim()
      ? item.name
      : `${item?.first_name ?? ''} ${item?.last_name ?? ''}`.trim();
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

  // const handleDeletedNotePush = deletedNoteId => {
  //   onDeleteNote(deletedNoteId);
  // };
  const handleDeletedNotePush = deletedNoteId => {
    setServiceOrderNotes(prevNotes => {
      const updatedNotes = prevNotes.filter(
        note => parseInt(note.note_id) !== parseInt(deletedNoteId),
      );
      return updatedNotes;
    });
  };

  const handleDeleteEquip = deletedEquipId => {
    setWorkOrderList(prev => {
      const updatedWF = prev.filter(
        Equip => parseInt(Equip?.equipment_id) !== parseInt(deletedEquipId),
      );
      return updatedWF;
    });
  };

  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
  };

  // const tagUpdated = value => {
  //   updateTagInWorkodrDetailsTags(value);
  // };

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
        const technicianId = item.technician_code;

        return new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM Technician WHERE id = ?',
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
      setcontactDisplayObj(prev => ({
        ...prev,
        contact_id: primary.contact_id ?? prev.contact_id,
        first_name: primary.first_name ?? prev.first_name,
        last_name: primary.last_name ?? prev.last_name,
        telephone: primary.telephone ?? prev.telephone,
        email: primary.email ?? prev.email,
        note: primary.note ?? prev.note,
        picture: primary.picture ?? prev.picture,
        name: primary.name ?? prev.name,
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
  const getWorkOrdersDetails = useCallback(async () => {
    try {
      const user = await getUserFromStorageAsync(Strings.EMPID)
      const avatar = await getUserFromStorageAsync(Strings.TECH_NAME);
      setTechAvatar(avatar);

      const response = await getDynamicPreferences(PREFERENCES.WorkOrder);
      const parsed = JSON.parse(response[0].work_order_preferences);
      const filteredParse = parsed?.filter(item => !item?.additional);
      setShowHideFields(filteredParse);
      const additional_fields = parsed?.filter(item => item?.additional);

      const res = await getWorkorderDetailsasync(
        sono,
        user,
        custNo,
        additional_fields,
      );
      if (res) {
        const workordertechs = await wolinkedTechs(res);
        const uniqueArray = Array.from(
          new Map(workordertechs.map(tech => [tech.id, tech])).values(),
        );
        setWoTechinicians(uniqueArray);
        await Promise.all([
          setAdditionalFieldsRes(res?.WorkOrderDetails?.additional_fields),
          setId(user),
          setWorkOrderList(res?.WorkOrderDetails?.equipments),
          setworkodrDetailsTags(res?.WorkOrderDetails?.tags),
          setServiceOrderNotes(res?.WorkOrderDetails?.notes),
          setWoDetails(res?.WorkOrderDetails),
          setPrevStatus(res?.WorkOrderDetails?.status),
          setWoListforFilter(res?.WorkOrderDetails?.equipments),
          fetchFormattedPhone(res?.WorkOrderDetails?.contact).then(formattedPhone => {
          setcontactDisplayObj({
            ...res?.WorkOrderDetails?.contact,
            telephone: formattedPhone, // ✅ replace telephone directly
          })}),
          // setcontactDisplayObj(res?.WorkOrderDetails?.contact || {}),
          setWoData(res),
          // getConverstaionList(),
          getMemoryInfo(),
          selectassignment(),
        ]);
      }
    } catch (error) {
    } finally {
      setLoading(false);
      setInitialLoading(false);
    }
  }, [ sono]);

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

  const handlerClick = tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
  };

  const getConverstaionList = useCallback(async () => {
    // setLoading(true);
    if (isConnected) {
      const Ttoken = await getUserFromStorageAsync(TWILIO_TOKEN);
      const client = TwilioClient(Ttoken);
      const conversationList = (await client.getSubscribedConversations())
        .items;
      const targetConversation = conversationList.filter(conversation => {
        if (conversation.attributes.wono === JSON.parse(sono)) {
          return conversation;
        }
      });
      let inpObj = {
        user: EMAIL,
        password: PASSWORD,
      };
      const res = await readMailsFromCust(inpObj);
      let emailArr = res?.data?.emails?.sort(
        (a, b) => new Date(b.date) - new Date(a.date),
      );
      emailArr = emailArr === undefined ? [] : emailArr;
      const conversationArr = targetConversation.toSorted(
        (a, b) => new Date(b.dateCreated) - new Date(a.dateCreated),
      );
      const communicationArr = [...conversationArr, ...emailArr];
      setDataArr(communicationArr);
      setLoading(false);
    } else {
      setDataArr([]);
      setLoading(false);
    }
  }, [sono]);

  const TwilioClient = Ttoken => {
    return new Client(Ttoken);
  };

  const getMemoryInfo = React.useCallback(async () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM recent_view',
        [],
        async (_, results) => {
          if (results.rows.length > 0) {
            const memoryNoteData = [];
            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteData.push(results.rows.item(i));
            }
            const filteredData = memoryNoteData;
            const res = await fetchSingeResultSet(filteredData);
            setmemoryBoardNote(res);
          } else {
            /* empty */
          }
        },
        (_, _error) => {
          // Handle SQL error
        },
      );
    });
  }, []);

  const removeItem = (woId, recentViewId) => {
    setmemoryBoardNote(prevNotes => {
      return prevNotes.filter(
        note =>
          note.recent_view_id !== recentViewId || note.work_order_id !== woId,
      );
    });
    setIsInMemoryBoard(false);
  };
  
  const showWorkOrderDetailsHandle =  () => {
     const shouldExpandAll = !(DetailsExpanded && NotesExpanded && ContactsExpanded && additionalFields && EquipmentsExpanded && CommunicationsExpanded &&  TechniciansExpanded);
    setDetailsExpanded(shouldExpandAll);
    setNotesExpanded(shouldExpandAll);
    setContactsExpanded(shouldExpandAll);
    setAdditionalFields(shouldExpandAll);
    setEquipmentsExpanded(shouldExpandAll);
    setCommunicationsExpanded(shouldExpandAll);
    setTechniciansExpanded(shouldExpandAll);
  };

  useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'EXPANDED_ALL_WORKORDER_DETAILS',
      _newStatus => {
        showWorkOrderDetailsHandle();
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [showWorkOrderDetailsHandle]);

  useEffect(() => {
    const { fetchFlag, workOrderData } = getFlagForSocketRender();
    if (fetchFlag) {
      handleSocketUpdate(fetchFlag, workOrderData);
    }
  }, [getFlagForSocketRender]);

const handleSocketUpdate = async (shouldFetch, socketPayload) => {
  try {
    const isArrayPayload = Array.isArray(socketPayload);
    const needWoRender = isArrayPayload
      ? socketPayload.some(item => {
          const obj = item.objects?.[0];
          return (
            item.tableName === 'work_order' ||
            (item.tableName === 'tag' &&
              obj?.reference_type === notesTagsTypes.equipment) ||
            (item.tableName === 'recent_view' &&
              (obj?.reference_type === notesTagsTypes.equipment ||
                obj?.reference_type === notesTagsTypes.work_order))
          );
        })
      : socketPayload?.tableName === 'tag' &&
        socketPayload?.objects?.[0]?.reference_type ===
          notesTagsTypes.equipment;

    const tableName = isArrayPayload
      ? socketPayload[0]?.tableName
      : socketPayload?.tableName;

    if (needWoRender && tableName !== 'recent_view') {
      getWorkOrdersDetails();
    } else if (tableName === 'recent_view') {
      if (sono !== socketPayload[0].work_order_id) return;
      checkMemoryBoard();
    }


    await processSocketWorkOrderData({
      fetchFlag: shouldFetch,
      workOrderData: socketPayload,
      sono,
      workflows,
      setworkflows,
      resetFlagForSocketRender,
      expandedSteps,
      setExpandedSteps,
      setWorkOrderList,
      setServiceOrderNotes,
      setworkodrDetailsTags,
    });
  } catch (error) {
    console.error('Error in handleSocketUpdate:>>>', error);
  }
};


  const checkAndUpdateData = useCallback(async () => {
    const showInst = EventRegister.addEventListener(
      'SHOW_EQUIP_DETAILS',
      bool => {
        triggerApiIfNeeded();
      },
    );

    const tabFlag = await getFlagForTabRender();
    if (!WoData || tabFlag) {
      if (!WoData) {
        setInitialLoading(true);
      } else {
        setInitialLoading(false);
      }
      triggerApiIfNeeded();
    }

    if (tabFlag) {
      setLoading(true);
    }
    if (tabFlag) resetFlagForTabRender();

    return () => {
      EventRegister.removeEventListener(showInst);
    };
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
      getEnablevalues();
      checkAndUpdateData();
      checkMemoryBoard();
      // getWorkOrdersDetails();
    }, [checkAndUpdateData]),
  );


  const checkMemoryBoard = async () => {
    const flag = await findByRecordeRcentViewExists(
      10,
      MathTruncHandler(sono),
      notesTagsTypes?.work_order,
      MathTruncHandler(sono),
    );
    flag && setIsInMemoryBoard(flag);
  };

  const triggerApiIfNeeded = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');

    getWorkOrdersDetails();
    setSelectedNoteId2(selectedNoteId);
  };

  const setNewContact = item => {
    setcustomerAllContactsList(contactList => [item, ...contactList]);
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

  const convertUtcToLocalDate = utcDate => {
    const utcMoment = moment.utc(utcDate);
    const localMoment = utcMoment.local();
    return localMoment.format('MM/DD/YY');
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
  const equipmentUpdate = (equipId, woWfId) => {
    deleteWorkflowEquipFun(
      equipId,
      woWfId,
      setworkflows,
      setWorkOrderList,
      sono,
    );
  };
  useEffect(() => {
    getCustomerEquipmentList();
  }, [getCustomerEquipmentList]);
  const getCustomerEquipmentList = async () => {
    const count = await getCustomerEquipmentCount(custNo);
    setEquipList(count);
  };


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
    !!WoData?.WorkOrderDetails?.Customer?.address;
 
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

  const [hasValidCoordinates, setHasValidCoordinates] = React.useState(false);

  useEffect(() => {
    const checkCoordinates = () => {
      const isValid =
        woDetails?.Customer?.latitude &&
        woDetails?.Customer?.longitude &&
        woDetails?.Customer.latitude !== '0.0000' &&
        woDetails?.Customer.longitude !== '0.0000' &&
        woDetails?.Customer.latitude !== '0.0' &&
        woDetails?.Customer.longitude !== '0.0';
      setHasValidCoordinates(isValid);
    };

    checkCoordinates();
  }, [woDetails]);

  const detailsInfo = woDetails?.Customer?.address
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

      const mapUrl = hasValidCoordinates
    ? `https://www.google.com/maps?q=${woDetails?.Customer?.latitude},${woDetails?.Customer?.longitude}`
    : fullAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`
    : null;
  
    const iconColor = mapUrl ? Colors.black : '#f0eeed';

  return (
    <ScrollView
      ref={scrollRef}
      onMomentumScrollEnd={event => {
        const scrollY = event.nativeEvent.contentOffset.y;
        // handleScroll(scrollY);
      }}
      style={WoDetailsStyles.mainView}
      keyboardShouldPersistTaps="always"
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
            jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
          }>
          {loading && <OverlayLoader visible={true} />}

          <Collapse
            isExpanded={!DetailsExpanded}
            onToggle={isExpanded => setDetailsExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSDETAILS)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.DetailsStyles}>
                    <View style={WoDetailsStyles.mainSub}>
                      <ClipBoardIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={{ marginTop: 2 }}
                      />

                      <Text style={WoDetailsStyles.headerTextStyle2(fontSize)}>
                        Info
                      </Text>
                    </View>

                    <View style={WoDetailsStyles.servicedatenewView}>
                        <TouchableOpacity
                          onPress={() => Linking.openURL(mapUrl)}
                          disabled={!mapUrl}
                        >
                          <View style={Workorderstyles.locationIconFigma(iconSize)}>
                            <LocationIcon
                              width={iconSizeValue}
                              height={iconSizeValue}
                              style={{ color: iconColor }}
                            />
                          </View>
                        </TouchableOpacity>

                      {communicationEnable === true && (
                        <TouchableOpacity
                          onPress={() => {
                            Linking.openURL(
                              `tel:${WoData?.WorkOrderDetails?.Customer?.phone}`,
                            );
                          }}>
                          <View style={{ marginRight: 8 }}>
                            <PhoneIcon
                              width={iconSizeValue}
                              height={iconSizeValue}
                              style={{ color: Colors.black }}
                            />
                          </View>
                        </TouchableOpacity>
                      )}
                      {communicationEnable === true && (
                        <TouchableOpacity
                          onPress={() =>
                            navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                              screen: Strings.COMMUNICATION,
                              params: {
                                ConArr: dataArr,
                                sono: sono,
                              },
                            })
                          }
                          style={{ marginRight: 8 }}>
                          <View>
                            <ChatIcon
                              width={iconSizeValue}
                              height={iconSizeValue}
                            />
                          </View>
                        </TouchableOpacity>
                      )}

                      {isInMemoryBoard ? (
                        <TouchableOpacity
                          onPress={() => {
                            setMemoryBoardPreview(!MemoryBoardPreview);
                            setSelectedItem({
                              ...WoData.WorkOrderDetails,
                              type: 'WORKORDER',
                            });
                          }}
                          style={{ marginRight: 5 }}>
                          <BlueMemoryBoardIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                          />
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          onPress={() => {
                            setAddMemoryBoardModalVisible(true);
                          }}>
                          <MemoryBoardIcon
                            style={{ marginRight: 5 }}
                            width={iconSizeValue}
                            height={iconSizeValue}
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={WoDetailsStyles.detailsMainView}>
                <View
                  style={{
                    flexGrow: 1,
                    flexShrink: 1,
                    flexBasis: 0,
                    paddingRight: 8,
                  }}>
                    
                  {isWoNameVisible && (
                    <View style={WoDetailsStyles.servicedateView}>
                      <View style={{ width: (WINDOWWIDTH * 70) / 100 }}>
                        <Text
                          style={WoDetailsStyles.servicetypeText(fontSize)}>
                          {WoData?.WorkOrderDetails?.name}
                        </Text>
                      </View>
                    </View>
                  )}
                  {isCustomerNameVisible && (
                    <View style={WoDetailsStyles.servicedateView}>
                      <View style={{ width: (WINDOWWIDTH * 70) / 100 }}>
                        <Text
                          numberOfLines={1}
                          style={WoDetailsStyles.servicetypeText(fontSize)}>
                          {customerName}
                        </Text>
                      </View>
                    </View>
                  )}
                  
                  {WoData?.WorkOrderDetails?.Customer?.phone && (
                    <View>
                      <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                        {WoData?.WorkOrderDetails?.Customer?.phone
                          ? `${WoData?.WorkOrderDetails?.Customer?.phone.replace(
                            /(\d{3})(\d{3})(\d{4})/,
                            (_, areaCode, prefix, lineNumber) =>
                              `${areaCode}-${prefix}-${lineNumber}`,
                          )}`
                          : ''}
                      </Text>
                    </View>
                  )}

                  {WoData?.WorkOrderDetails?.Customer?.email && (
                    <View style={WoDetailsStyles.servicedateView}>
                      <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                        {WoData && WoData.WorkOrderDetails
                          ? WoData?.WorkOrderDetails?.Customer?.email
                          : ''}
                      </Text>
                    </View>
                  )}

                  {isAddressVisible && (
                    <>
                      {WoData?.WorkOrderDetails?.Customer?.address
                        ?.street_1 && (
                          <View style={{ width: '150%' }}>
                            <Text
                              style={WoDetailsStyles.servicetypeTextstreet(
                                fontSize,
                              )}
                              numberOfLines={1}>
                              {
                                WoData?.WorkOrderDetails?.Customer?.address
                                  .street_1
                              }
                            </Text>
                          </View>
                        )}

                       
                        <View
                          style={{
                            flexDirection: 'row',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                          }}>
                         
                   
                          {WoData?.WorkOrderDetails?.Customer?.address?.state && (
                            <Text
                              style={WoDetailsStyles.servicetypecityText(fontSize)}>
                              {WoData.WorkOrderDetails.Customer.address.state},
                            </Text>
                          )}
                                 {WoData?.WorkOrderDetails?.Customer?.address?.city && (
                            <Text
                              style={WoDetailsStyles.servicetypecityText(fontSize)}>
                              {WoData.WorkOrderDetails.Customer.address.city},
                            </Text>
                          )}
                          {WoData?.WorkOrderDetails?.Customer?.address?.zip && (
                            <Text
                              style={WoDetailsStyles.servicetypecityText(fontSize)}>
                              {WoData.WorkOrderDetails.Customer.address.zip},
                            </Text>
                          )}
                           {WoData?.WorkOrderDetails?.Customer?.address?.country && (
                            <View>
                              <Text
                                style={WoDetailsStyles.servicetypecityText(fontSize)}>
                                {WoData?.WorkOrderDetails?.Customer?.address.country},
                              </Text>
                            </View>
                          )}
                        </View>

                    </>
                  )}

                

                  {/* {...........* Reason................. */}
                  {isReasonVisible && (
                    <View
                      ref={reasonViewRef}
                      style={[
                        WoDetailsStyles.descriptionView,
                        {
                          width:
                            reasonStartY <= rightEndY - 1
                              ? orientation !== Varaitions.LANDSCAPE
                                ? WINDOWWIDTH - (33 / 100) * WINDOWWIDTH
                                : isTablet ? WINDOWWIDTH * 1.4 : WINDOWWIDTH * 1.5
                              : orientation !== Varaitions.LANDSCAPE
                                ? WINDOWWIDTH - 2
                                : isTablet ? WINDOWWIDTH * 1.6 : WINDOWWIDTH * 1.9,
                                  paddingRight: 5, 
                        },
                      ]}>
                      <Text style={WoDetailsStyles.descView(fontSize)}>
                        Reason :
                        <Text style={WoDetailsStyles.servicetypeReasonText(
                              fontSize,
                            )}>
                          {' '}
                          {WoData?.WorkOrderDetails?.reason}
                        </Text>
                      </Text>
                    </View>
                  )}

                  {/* ................Descriptiom ,,,,,,,,,,,,,,,,*/}
                  {isDescriptionVisible && (
                    <View
                      ref={descViewRef}
                      style={[
                        WoDetailsStyles.descriptionViewText(orientation),
                        {
                          width:
                            descStartY <= rightEndY - 1
                              ? orientation !== Varaitions.LANDSCAPE
                                ? WINDOWWIDTH - (33 / 100) * WINDOWWIDTH
                                : isTablet ? WINDOWWIDTH * 1.4 : WINDOWWIDTH * 1.5
                              : orientation !== Varaitions.LANDSCAPE
                                ? WINDOWWIDTH - 2
                                : isTablet ? WINDOWWIDTH * 1.6 : WINDOWWIDTH * 1.9,
                                paddingHorizontal:1
                        },
                      ]}>
                      <View>
                        <Text style={WoDetailsStyles.descView(fontSize)}>
                          Description :
                        </Text>
                      </View>
                      <View style={{ marginTop: 1,}}>
                        <Text style={WoDetailsStyles.servicetypeReasonText(
                              fontSize,
                            )}>
                          {' '}
                          {WoData?.WorkOrderDetails?.description}
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
                <View
                  style={{
                    flexGrow: 0,
                    flexShrink: 0,
                    paddingLeft: 8,
                    alignItems: 'flex-end',
                  }}>
                  {shouldShowWorkOrderType && (
                    <View style={WoDetailsStyles.servicedateView}>
                      <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                        {woDetails.work_order_type}
                      </Text>
                    </View>
                  )}

                  {shouldShowCallType && (
                    <View style={WoDetailsStyles.servicedateView}>
                      <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                        {woDetails?.call_type_code}
                      </Text>
                    </View>
                  )}

                  {isScheduledVisible && (
                    <View style={WoDetailsStyles.servicedateView}>
                      <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                        {formatViewDate(woScheduledDate?.scheduled)}
                      </Text>
                    </View>
                  )}

                  {isScheduledTimeVisible && (
                    <View>
                      <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                        {moment(woScheduledDate?.scheduled_time, 'HH:mm:ss')
                          .local()
                          .format('h:mm A')
                          .replace(':00', '')}
                      </Text>
                    </View>
                  )}
                  <TouchableOpacity
                    onPress={() => {
                      setColorModalVisible(true);
                      setServiceId(sono);
                    }}>
                    <View
                      ref={rightViewRef}
                      style={WoDetailsStyles.DetailsRighttagView}>
                      <Text
                        style={WoDetailsStyles.DetailsRightTagTxt(fontSize)}>
                        Tag
                      </Text>
                      <EditPlusIcon
                        width={14}
                        height={14}
                        style={{ color: Colors.black, marginLeft: 3 ,marginTop:1}}
                      />
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
              
              {isWoCommentVisible && (
                <View style={styles.wocomment}>
                  <View>
                    <Text style={WoDetailsStyles.descView(fontSize)}>
                      Work Comment :
                    </Text>
                  </View>
                  <View style={{marginTop:1}}>
                      <Text style={WoDetailsStyles.servicetypeReasonText(
                        fontSize,
                      )}>
                        {' '}
                        {WoData?.WorkOrderDetails?.work_comment}
                      </Text>
                  </View>
                </View>
              )}
                {isBillCommentVisible && (
                  <View style={styles.wocomment}>
                    <View>
                      <Text style={WoDetailsStyles.descView(fontSize)}>
                        Bill Comment :
                      </Text>
                    </View>
                    <View style={{marginTop:1}}>
                      <Text style={WoDetailsStyles.servicetypeReasonText(
                        fontSize,
                      )}>
                        {' '}
                        {WoData?.WorkOrderDetails?.bill_comment}
                      </Text>
                    </View>
                  </View>
                )}

                  {workodrDetailsTags?.length > 0 && (
                    <View
                      ref={tagsViewRef}
                      style={{
                        width:
                          tagsStartY <= rightEndY - 1
                            ? orientation !== Varaitions.LANDSCAPE
                              ? WINDOWWIDTH - (32 / 100) * WINDOWWIDTH
                              : isTablet ? WINDOWWIDTH * 1.4 : WINDOWWIDTH * 1.6
                            : orientation !== Varaitions.LANDSCAPE
                              ? WINDOWWIDTH
                              : isTablet ? WINDOWWIDTH * 1.6 : WINDOWWIDTH * 1.9,
                      }}>
                      <ScrollView
                        horizontal={false}
                        showsVerticalScrollIndicator={false}>
                        <View
                          style={{
                            flexDirection: 'row',
                            flexWrap: 'wrap',
                            marginRight: 15,
                             paddingHorizontal: 10,
                            // width: (70/100 * WINDOWWIDTH),
                          }}>
                          {Array.isArray(workodrDetailsTags) &&
                            workodrDetailsTags.map(it => (
                              <TagItems
                                key={it.id}
                                it={it}
                                item={it}
                                handlerClick={handlerClick}
                                handlerLongClick={handlerLongClick}
                              />
                            ))}
                        </View>
                      </ScrollView>
                    </View>
                  )}
              {isTechnicianVisible && (
                <>
                  <View style={WoDetailsStyles.descriptiontechview}>
                    <Text style={WoDetailsStyles.descView(fontSize)}>
                      Techs :
                    </Text>
                  </View>

                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      width: '98%',
                      alignSelf: 'center',
                      paddingHorizontal: 5,
                    }}>
                    {WoTechinicians.map((item, index) => (
                      <View key={index} style={WoDetailsStyles.techsView}>
                        <TouchableOpacity
                          onPress={() => {
                            setTechnicianModalVisible(true, item);
                            setTechName(item?.name);
                            setTechId(item.id);
                          }}>
                          <View style={WoDetailsStyles.techsborderView}>
                            {techAvatar ? (
                              <View style={styles.avatarMainView}>
                                <View style={styles.avatarSubView}>
                                  <UserAvatar
                                    size={30}
                                    name={techAvatar}
                                    bgColor={Colors.tochableColor}
                                    textColor={Colors.black}
                                  />
                                </View>
                              </View>
                            ) : (
                              <PersonIcon />
                            )}

                            <Text
                              numberOfLines={1}
                              style={WoDetailsStyles.WOtypeTxttech(fontSize)}>
                              {item?.name}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                </>
              )}
            </CollapseBody>
          </Collapse>
          <Collapse
            isExpanded={!ContactsExpanded}
            onToggle={isExpanded => setContactsExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(Strings.CONTACTS)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    <View style={styles.customerDetails(iconSize)}>
                      <PersonsIcon
                        height={iconSizeValue}
                        width={iconSizeValue}
                      />
                    </View>

                    <View>
                      <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                        {Strings.CONTACTS}
                      </Text>
                    </View>
                  </View>

                    <TouchableOpacity
                      onPress={() => {
                        setCreateContactModal(!createContactModal);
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
                      }}>
                      <View style={WoDetailsStyles.eqptViewlatest}>
                        <Icon
                          name={Strings.ADDPLUS}
                          size={increaseIconSize(IconSizes.LARGE, iconSize)}
                          color={Colors.shadow}
                          style={WoDetailsStyles.iconView}
                        />
                      </View>
                    </TouchableOpacity>
                  {/* )} */}
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
           
              {Object?.keys(contactDisplayObj)?.length > 0 ? (
                <View>
                  <View style={WoDetailsStyles.contactsMainView}>
                    <View style={WoDetailsStyles.contactsSubView}>
                      <View style={WoDetailsStyles.iconTxtView}>
                        <View style={WoDetailsStyles.iconTxtView}>
                          <View>
                            {contactDisplayObj?.picture ? (
                              <Image
                                source={{
                                  uri: getImageUri(contactDisplayObj?.picture),
                                }}
                                style={WoDetailsStyles.contactUserPic(iconSize)}
                              />
                            ) : (
                              <View style={styles.avatarMainView}>
                                <View style={styles.avatarSubView}>
                                  <UserAvatar
                                    size={30}
                                    name={getAvatarInitials(contactDisplayObj)}
                                    bgColor={Colors.tochableColor}
                                    textColor={Colors.black}                         
                                  />
                                </View>
                              </View>
                            )}
                          </View>
                          <View style={WoDetailsStyles.custText}>
                            <Text
                              style={CreateWoUiStyles.ContactText(fontSize)}>
                              {' '}
                              {WoData?.WorkOrderDetails &&
                                contactDisplayObj?.first_name !== null &&
                                contactDisplayObj?.last_name !== null
                                ? `${contactDisplayObj?.first_name || ''} ${contactDisplayObj?.last_name || ''
                                  }`.trim()
                                : contactDisplayObj?.name &&
                                  !contactDisplayObj.name
                                    .toLowerCase()
                                    .includes('null')
                                  ? contactDisplayObj.name
                                  : ''}
                            </Text>

                            {WoData?.WorkOrderDetails &&
                              contactDisplayObj?.telephone && (
                                <Text
                                  style={CreateWoUiStyles.PhoneText(fontSize)}>
                                  {contactDisplayObj.telephone}
                                </Text>
                              )}

                            {WoData?.WorkOrderDetails &&
                              contactDisplayObj?.email && (
                                <Text
                                  style={CreateWoUiStyles.EmailText(fontSize)}>
                                  {' '}
                                  {WoData?.WorkOrderDetails
                                    ? contactDisplayObj?.email
                                    : ''}
                                </Text>
                              )}


                              {WoData?.WorkOrderDetails &&
                                contactDisplayObj?.note && (
                                  <Text
                                    style={CreateWoUiStyles.EmailText(fontSize)}>
                                    {' '}
                                    {WoData?.WorkOrderDetails
                                      ? contactDisplayObj?.note
                                      : ''}
                                  </Text>
                                )}


                          </View>
                        </View>
                        <View style={WoDetailsStyles.callUser}>
                                {contactDisplayObj?.telephone?.length !== 0 ? (
                              <TouchableOpacity
                                onPress={() => {
                                  Linking.openURL(
                                    `tel:${contactDisplayObj?.telephone}`,
                                  );
                                }}>
                                <PhoneIcon
                                  width={iconSizeValue}
                                  height={iconSizeValue}
                                  style={{ color: Colors.black, marginRight: 10 }}
                                />
                              </TouchableOpacity>
                            ) : (
                              <View>
                                <PhoneIcon
                                  style={{ color: '#F0F0F0' }}
                                  width={iconSizeValue}
                                  height={iconSizeValue}
                                />
                              </View>
                            )}

                        </View>

                        
                        {communicationEnable === true && (
                          <View style={WoDetailsStyles.callUser}>
                            <TouchableOpacity
                              onPress={() =>
                                navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                                  screen: Strings.COMMUNICATION,
                                  params: {
                                    ConArr: dataArr,
                                    sono: sono,
                                  },
                                })
                              }>
                              <ChatIcon
                                width={iconSizeValue}
                                height={iconSizeValue}
                              />
                            </TouchableOpacity>
                          </View>
                        )}


                      </View>
                      
             
                    </View>
                      
                  </View>
                  
                </View>
              ) : (
                <View
                  style={{
                    flex: 1,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: 'bold',
                      color: 'black',
                    }}>
                    Please add contact
                  </Text>
                </View>
              )}
            </CollapseBody>
          </Collapse>
          <AdditionalFields
            additionalFields={additionalFields}
            setAdditionalFields={() => setAdditionalFields(!additionalFields)}
            navigation={navigation}
            funExpand={funExpand}
            additionalFieldsRes={additionalFieldsRes}
          />

          <Collapse
            isExpanded={!EquipmentsExpanded}
            onToggle={isExpanded => setEquipmentsExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSEQUIPMENTS)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    <TouchableOpacity
                      onPress={() => {
                        const newRoute = { ...route };
                        delete newRoute?.params?.attachment;
                        delete newRoute?.params?.cookies;
                        SubNavigation({
                          to: EQUIPMENT,
                          params: {
                            woId: sono,
                            custId: custNo,
                            sono: route?.params?.sono,
                            jobStatus: route?.params?.jobStatus,
                            custNo: route?.params?.custNo,
                            customerName: route?.params?.customerName,
                            interfacenumber: route?.params?.interfacenumber,
                            equipmentId: '',
                            id: id,
                            isCameraIconNotRequiard: true,
                            route: newRoute,
                            pageName: 'equipment',
                            from_screen: 'workorder details',
                          },
                          navigation: navigation,
                        });
                      }} testID='EqptList'>
                      <View style={WoDetailsStyles.newVectorEqptIcon(iconSize)}>
                        <EquipIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                      </View>
                    </TouchableOpacity>
                    <View>
                      <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                        {Strings.EQUIPMENTS}{' '}
                        {workOrderList &&
                          workOrderList.length > 0 &&
                          ` (${workOrderList.length})`}
                      </Text>
                    </View>
                  </View>
                  {jobStatus === Status.COMPLETED ? (
                    ''
                  ) : (
                    <View style={WoDetailsStyles.eqptViewlatest}>
                      {createEqpenable === true && (
                        <TouchableOpacity  testID='DetailsEqpt'
                          onPress={() => {
                            if (workOrderList?.length > 0 || equipList > 0) {
                              setAddEquipmentModal(true);
                              // SubNavigation({
                              //   to: ADDEQUIPMENT,
                              //   navigation: navigation,
                              //   params: {
                              //     sono: route.params.sono,
                              //     jobStatus: route.params.jobStatus,
                              //     custNo: route.params.custNo,
                              //     customerName: route.params.customerName,
                              //     interfacenumber: route.params.interfacenumber,
                              //     customerDesc: route.params.customerDesc,
                              //     work_order_workflow_id: 0,
                              //     workorder_step_id: 0,
                              //     pageName: 'workorder',
                              //   },
                              // });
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
                          }} >
                          <Icon
                            name={Strings.ADDPLUS}
                            size={increaseIconSize(IconSizes.LARGE, iconSize)}
                            color={Colors.shadow}
                            style={WoDetailsStyles.iconStyle}
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={WoDetailsStyles.searchTop}></View>

              {WoData?.WorkOrderDetails && workOrderList?.length > 0 ? (
                <View>
                  {(workOrderList?.slice(-3) || [])
                    .reverse()
                    .map((item, index) => (
                      <EquipmentCard
                        key={index}
                        item={item}
                        index={index}
                        woViewExpanded
                        handlerClick={handlerClick}
                        handlerLongClick={handlerLongClick}
                        navigation={navigation}
                        woId={sono}
                        uId={id}
                        route={{
                          ...route,
                          params: {
                            ...route?.params,
                            pageName: 'workorder',
                          },
                        }}
                        mBoardProps={{
                          sono: WoData?.WorkOrderDetails?.id,
                          custNo: WoData?.WorkOrderDetails?.Customer?.id,
                          customerName:
                            WoData?.WorkOrderDetails?.Customer?.name,
                          customerDesc: WoData?.WorkOrderDetails?.description,
                          interfacenumber:
                            WoData?.WorkOrderDetails?.interfacenumber,
                          WoData: WoData,
                          work_order_workflow_id:
                            route?.params?.work_order_workflow_id || 0,
                        }}
                        pageName={'workorder'}
                        equipmentUpdate={equipmentUpdate}
                        taglistupdate={value => tagUpdated(value)}
                        deleteProp={equipmentDeleteProp?.workorder}
                      />
                    ))}
                </View>
              ) : (
                <Text style={WoDetailsStyles.noeqptTxt(fontSize)}>
                  {Strings.NOEQUIPMENTS}
                </Text>
              )}
            </CollapseBody>
          </Collapse>

          <Collapse
            isExpanded={!NotesExpanded}
            onToggle={isExpanded => setNotesExpanded(isExpanded)}>
            <CollapseHeader>
              <View style={WoDetailsStyles.notes}>
                <TouchableOpacity
                  onPress={() => funExpand(Strings.WODETAILSNOTES)}
                  style={WoDetailsStyles.collapseHeaderView}>
                  <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                    <View style={WoDetailsStyles.Notes}>
                      <TouchableOpacity 
                        onPress={() => {
                          SubNavigation({
                            to: NOTES,
                            params: {
                              sono: sono,
                              jobStatus: prevStatus,
                              custNo: custNo,
                              customerName: customerName,
                              action: Strings.WORKORDERNOTE,
                              navFalsey: true,
                              isDetailsNotes: true,
                              interfaceNo: route?.params?.interfacenumber,
                            },
                            navigation: navigation,
                          });
                        }} testID='woDetailsNotes'>
                        <View
                          style={WoDetailsStyles.newVectorEqptIcon(iconSize)}>
                          <BlackIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                          // style={WoDetailsStyles.newPencilIcon(iconSize)}
                          />
                        </View>
                      </TouchableOpacity>
                      <View>
                        <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                          {Strings.NOTES}{' '}
                          {serviceOrderNotes &&
                            serviceOrderNotes.length > 0 &&
                            `(${serviceOrderNotes.length})`}
                        </Text>
                      </View>
                    </View>
                    {jobStatus === Status.COMPLETED ? (
                      ''
                    ) : (
                      <View>
                        <View style={WoDetailsStyles.communicationadd}>
                          <TouchableOpacity testID='DetailsNote'
                            onPress={() => {
                              setNoteModalVisible(!isNoteModalVisible);
                            }}>
                            <Icon
                              name={Strings.ADDPLUS}
                              size={increaseIconSize(IconSizes.LARGE, iconSize)}
                              color={Colors.shadow}
                              style={WoDetailsStyles.iconStyle}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              </View>
            </CollapseHeader>
            <CollapseBody>
              {serviceOrderNotes?.length > 0 ? (
                <FlatList
                  data={serviceOrderNotes
                    ?.sort((a, b) => {
                      const aValue =
                        typeof a.note_id === 'string'
                          ? a.note_id
                          : String(a.note_id);
                      const bValue =
                        typeof b.note_id === 'string'
                          ? b.note_id
                          : String(b.note_id);
                      return bValue.localeCompare(aValue);
                    })
                    .slice(0, 3)}
                  extraData={serviceOrderNotes}
                  keyExtractor={item => item.id}
                  initialNumToRender={serviceOrderNotes?.length}
                  keyboardShouldPersistTaps="always"
                  renderItem={({ item, index }) => (
                    <NotesItem
                      item={item}
                      params={route.params}
                      action={false}
                      selectedNoteId={selectedNoteId2}
                      id={id}
                      isEdited={true}
                      when={i => {
                        handleDeletedNotePush(i);
                      }}
                      isDetailsNotes={true}
                      handleDetailsSelectedNoteId={handleDetailsSelectedNoteId}
                      handleinstantNotePush={handleinstantNotePush}
                      numberOfLinesTwo={false}
                      noteIdUrl={item.sono}
                      index={index}
                    />
                  )}
                />
              ) : (
                <Text style={WoDetailsStyles.noeqptTxt(fontSize)}>
                  {Strings.NONOTES}
                </Text>
              )}
            </CollapseBody>
          </Collapse>
          {communicationEnable === true && (
            <Collapse
              isExpanded={!CommunicationsExpanded}
              onToggle={isExpanded => setCommunicationsExpanded(isExpanded)}>
              <CollapseHeader>
                <TouchableOpacity
                  onPress={() => funExpand(Strings.WODETAILSCOMMUNICATIONS)}
                  style={WoDetailsStyles.collapseHeaderView}>
                  <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                    <View style={WoDetailsStyles.iconTxtView}>
                      <TouchableOpacity
                        // onPress={() => {
                        //   navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                        //     screen: Strings.COMMUNICATION,
                        //     params: {
                        //       ConArr: dataArr,
                        //       sono: sono,
                        //       data: WoData,
                        //     },
                        //   });
                        //   handleIconStatusShow();
                        // }}
                        >
                        <View
                          style={WoDetailsStyles.newVectorEqptIcon(iconSize)}>
                          <ChatIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                            color={'black'}
                          />
                        </View>
                      </TouchableOpacity>
                      <View>
                        <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                          {Strings.COMMUNICATION}
                        </Text>
                      </View>
                    </View>
                    {jobStatus === Status.COMPLETED ? (
                      ''
                    ) : (
                      <View style={WoDetailsStyles.communicationadd}>
                        <TouchableOpacity
                          onPress={() => setSelComTypeModal(!selComTypeModal)}>
                          <Icon
                            name={Strings.ADDPLUS}
                            size={increaseIconSize(IconSizes.LARGE, iconSize)}
                            color={Colors.shadow}
                            style={WoDetailsStyles.iconStyle}
                          />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              </CollapseHeader>
              <CollapseBody>
                {/* {dataArr?.length > 0 ? (
                  <WOCommunicationList
                    navigation={navigation}
                    dataArr={dataArr.slice(0, 3)}
                  />
                ) : (
                  <Text style={WoDetailsStyles.noeqptTxt(fontSize)}>
                    {Strings.NOCOMMUNICATION}
                  </Text>
                )} */}
              </CollapseBody>
            </Collapse>
          )}
          <View style={WoDetailsStyles.spacingView} />
          {/* {Platform.OS === 'ios' && <View style={{marginBottom:100}}/>} */}
          <CreateContactModal
            handleModalContact={() => {
              setCreateContactModal(false);
              setEditContactModal(false);
            }}
            handleModal={createContactModal || editContactModal}
            cidNo={route?.params?.custNo}
            contactObj={contactObj}
            editData={contactObj}
            setNewContact={setNewContact}
            editContactModal={editContactModal}
          />

          <ColorModal
            handlecolorModal={() => setColorModalVisible(false)}
            handleCloseModal={ColorModalVisible}
            navigation={navigation}
            serviceId={serviceId}
            equipmentId={equipmentId}
            workflowId={workflowId}
            onNewTagPush={handleNewTagPush}
            handleClearAction={handleClearAction}
            uuid={uuid}
            referenceType={notesTagsTypes.work_order}
          />

          {ImageModalVisible && <WoListImageModal
            ImageModal={() => setImageModalVisible(false)}
            handleImage={ImageModalVisible}
            activeObject={WoImage}
            customerNum={custNo}
            workOrderAttachments={workOrderAttachments}
            SetActiveObject={SetWoImage}
          />}
          <DeleteTagModal
            handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
            handleDeleteTagCloseModal={DeleteTagModalVisible}
            navigation={navigation}
            tagname={DeleteTag}
            tagupdate={value => tagUpdated(value)}
          />
          <TagNameModal
            handleTagNameModal={() => setTagNameModalVisible(false)}
            handleTagNameCloseModal={TagNameModalVisible}
            navigation={navigation}
            tagfullname={TagFullName}
          />
          <SelectComTypeModal
            navigation={navigation}
            handleModal={selComTypeModal}
            handleComModal={() => setSelComTypeModal(false)}
          />
          {MemoryBoardPreview && (
            <MemoryBoardModalPreview
              ModalVisible={() => setMemoryBoardPreview(false)}
              handleModal={MemoryBoardPreview}
              navigation={navigation}
              preview={selectedItem}
              wodetails={true}
              removeItem={removeItem}
              mBoardProps={{
                sono: WoData?.id,
                custNo: WoData?.Customer?.id,
                customerName: WoData?.Customer?.name,
              }}
              setIsInMemoryBoardState={() => setIsInMemoryBoard(false)}
            />
          )}
          <TechnicianModal
            props={() => setTechnicianModalVisible(false)}
            deleteTechFormDetails={deleteTechFormDetails}
            props3={TechnicianModalVisible}
            technicianName={techName}
            techItem={WoTechinicians}
            selectedId={techId}
            woId={sono}
          />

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

          <AddMemoryBoardNote
            ModalVisible={() => setAddMemoryBoardModalVisible(false)}
            handleModal={AddMemoryBoardModalVisible}
            navigation={navigation}
            mBoardProps={{
              sono: WoData?.WorkOrderDetails?.id,
              custNo: WoData?.WorkOrderDetails?.Customer?.id,
              customerName: WoData?.WorkOrderDetails?.Customer?.name,
              customerDesc: WoData?.WorkOrderDetails?.description,
            }}
            setIsInMemoryBoardState={() => setIsInMemoryBoard(true)}
          />

          <AddEquipmentModal
            addEquipmentModal={addEquipmentModal}
            HandleModalClose={() => {
              setAddEquipmentModal(false);
            }}
            route={route}
            navigation={navigation}
            pageName={'workorder'}
            refreshnewEquipment={refreshnewEquipment}
            selectedWfId={0}
          />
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
  wocomment:{ paddingHorizontal: 12, flexDirection: 'row',marginTop:1 }



});
