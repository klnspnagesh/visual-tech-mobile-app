import React, {useCallback, useEffect, useRef, useState} from 'react';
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
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {WoDetailsStyles} from './WoDetailsStyles';
import NotesItem from './NotesItem';
import moment from 'moment';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';

import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import TagNameModal from '../workorder/modals/tagdeletemodal/TagNameModal';
import {IconSizes, increaseIconSize} from '../../utils/Values';
import {SubNavigation} from '../../navigation/SubNavigation';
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
} from '../../utils/constants';

import {useFocusEffect, useIsFocused} from '@react-navigation/native';
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';

import NetInfo from '@react-native-community/netinfo';

import WOCommunicationList from './WOCommunicationList';
import {
  getModifiedWoByDate,
  readMailsFromCust,
} from '../../services/AuthService';
// import {Client} from '@twilio/conversations';
import SelectComTypeModal from './modals/SelectComTypeModal';
import AdditionalFields from './AdditionalFields/AdditionalFields';
import EquipmentCard from '../equipment/components/EquipmentCard';
import CreateWoUiStyles from '../workorder/workorder/createWo/CreateWoUiStyles';
import TechnicianModal from '../technicians/TechnicianModal';
import {EventRegister} from 'react-native-event-listeners';
import {useFontSize} from '../../components/FontSizeContext';

import CreateContactModal from '../workorder/workorder/createWo/CreateContactModal';
import AddMemoryBoardNote from '../memoryBoard/AddMemoryBoardNote';
import {
  fetchSingeResultSet,
  findByRecordeRcentViewExists,
} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';

import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import ColorModal from './ColorModal';
import db from '../../sqlDatabase/SqliteMainDb';
import {WorkOrderUseContext} from '../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';

import MemoryBoardModalPreview from '../memoryBoard/MemoryBoardModalPreview';
import {useUuid} from '../../services/Uuid';

import TagItems from '../workorder/workorder/tags/TagItems';
import {deleteWoAssignment} from '../../sqlDatabase/LocalDbComponents/DbAssignmentTable';
import Loader from '../../utils/Loader';
import OverlayLoader from '../../utils/OverlayLoader';
import {WorkFlowStyles} from '../workflow/WorkFlowStyles';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';

import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import {useWebSocket} from '../WebSocket/WebSocketContext';

import CONTACT_USER from '../../assets/Images/ChatUser.png';
import CALL_USER from '../../assets/Images/Callimg.png';
import CHAT_DETAILS from '../../assets/Images/Chatbubbleimg.png';
import CUSTOMER_DETAILS from '../../assets/Images/contactsimg.png';
import {HandleModeChange} from '../../utils/OrientationChange';
import {getImageUri} from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import {deleteWorkflowEquipFun} from '../equipment/workflows/workflowEquipUtils';
import detailsImg from '../../assets/Images/detailsImg.png';
import LocImag from '../../assets/Images/Locimg.png';
import MBoardBlue from '../../assets/Images/MBoardBlue.png';
import MBoardNotBlue from '../../assets/Images/MBoard.png';
import addround from '../../assets/Images/addround.png';
import customerImg from '../../assets/Images/customerImg.png';
import inkedEqpt from '../../assets/Images/inkedEqpt.png';
import EditIcon from '../../assets/Images/EditIcon.png';
import useIsConnected from '../../components/atoms/useIsConnected';
import {getDynamicPreferences} from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import {MathTruncHandler} from '../../components/MathTruncHandler';
import AddEquipmentModal from '../equipment/modals/AddEquipmentModal';
import {getCustomerEquipmentCount} from '../../services/EquipmentServices';
import NavButton from '../../assets/Images/Navigation-Button.png';

import MemoryBoardIcon from '../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../assets/Images/BlueMemoryBoard.svg';
import ChatIcon from '../../assets/Images/chat.svg';
import LocationIcon from '../../assets/Images/location.svg';
import PhoneIcon from '../../assets/Images/phone.svg';
import PersonIcon from '../../assets/Images/PersonButton.svg';
import UserCircleIcon from '../../assets/Images/UserCircle.svg';
import PersonsIcon from '../../assets/Images/Persons.svg';
import BlackIcon from '../../assets/Images/EditPencil.svg';
import EquipIcon from '../../assets/Images/equipment.svg';
import ClipBoardIcon from '../../assets/Images/clipboard.svg';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';

const WorkOrderDetails = ({route, navigation}) => {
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

  const {fontSize, iconSize} = useFontSize();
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
    setworkflows,
  } = useTabData();

  const {getFlagForSocketRender, resetFlagForSocketRender} = useWebSocket();

  const [initialLoading, setInitialLoading] = useState(!WoData);

  const [showHideFields, setShowHideFields] = useState([]);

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
  const {handleIconStatusShow} = UseAppContext();
  const {dispatch} = WorkOrderUseContext();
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
      .catch(_error => {});
  }, [
    dispatch,
    sono,
    isFocused,
    totalCountStatus,
    completeCountStatus,
    state.WfConformClick,
  ]);

  React.useEffect(() => {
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
      const woRes = await getModifiedWoByDate(sono);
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

  const selectUUID = () => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM tags',
          [],
          (_, {rows}) => {
            const data = rows.raw();

            resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
  };

  const selectassignment = () => {
    return new Promise((_resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM assignment where work_order_id=?',
          [MathTruncHandler(sono)],
          (_, {rows}) => {
            const data = rows.raw();
            setwoScheduledDate(data[0]);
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

  const tagUpdated = value => {
    const tagId = value?.id ? parseInt(value?.id) : parseInt(value?.tag_id);
    const updateTagArr = workodrDetailsTags?.filter(
      it => parseInt(it.id) !== tagId,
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
  const getWorkOrdersDetails = React.useCallback(async () => {
    try {
      const [isConnected, user] = await Promise.all([
        NetInfo.fetch().then(state => state.isConnected),
        getUserFromStorageAsync(Strings.EMPID),
      ]);
      const avatar = await getUserFromStorageAsync(Strings.TECH_AVATAR);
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
          setcontactDisplayObj(res?.WorkOrderDetails?.contact || {}),
          setWoData(res),
          // getConverstaionList(),
          getMemoryInfo(),
          selectUUID(),
          selectassignment(),
        ]);
      }
    } catch (error) {
    } finally {
      setLoading(false);
      setInitialLoading(false);
    }
  }, [custNo, sono]);

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

  const handlerClick = tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
  };

  // const getConverstaionList = useCallback(async () => {
  //   // setLoading(true);
  //   if (isConnected) {
  //     const Ttoken = await getUserFromStorageAsync(TWILIO_TOKEN);
  //     const client = TwilioClient(Ttoken);
  //     const conversationList = (await client.getSubscribedConversations())
  //       .items;
  //     const targetConversation = conversationList.filter(conversation => {
  //       if (conversation.attributes.wono === JSON.parse(sono)) {
  //         return conversation;
  //       }
  //     });
  //     let inpObj = {
  //       user: EMAIL,
  //       password: PASSWORD,
  //     };
  //     const res = await readMailsFromCust(inpObj);
  //     let emailArr = res?.data?.emails?.sort(
  //       (a, b) => new Date(b.date) - new Date(a.date),
  //     );
  //     emailArr = emailArr === undefined ? [] : emailArr;
  //     const conversationArr = targetConversation.toSorted(
  //       (a, b) => new Date(b.dateCreated) - new Date(a.dateCreated),
  //     );
  //     const communicationArr = [...conversationArr, ...emailArr];
  //     setDataArr(communicationArr);
  //     setLoading(false);
  //   } else {
  //     setDataArr([]);
  //     setLoading(false);
  //   }
  // }, [sono]);

  // const TwilioClient = Ttoken => {
  //   return new Client(Ttoken);
  // };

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
  const showWorkOrderDetailsHandle = React.useCallback(async () => {
    setDetailsExpanded(!DetailsExpanded);
    setNotesExpanded(!NotesExpanded);
    setContactsExpanded(!ContactsExpanded);
    setAdditionalFields(!additionalFields);
    setEquipmentsExpanded(!EquipmentsExpanded);
    setCommunicationsExpanded(!CommunicationsExpanded);
    setTechniciansExpanded(!TechniciansExpanded);
  }, [
    CommunicationsExpanded,
    ContactsExpanded,
    DetailsExpanded,
    EquipmentsExpanded,
    NotesExpanded,
    TechniciansExpanded,
    additionalFields,
  ]);

  React.useEffect(() => {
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

  React.useEffect(() => {
    const {fetchFlag, workOrderData} = getFlagForSocketRender();
    if (fetchFlag && isConnected) {
      setSocketUpdate(fetchFlag, workOrderData);
    }
  }, [getFlagForSocketRender]);

  const setSocketUpdate = React.useCallback(
    async (fetchFlag, workOrderData) => {
      if (
        fetchFlag &&
        Array.isArray(workOrderData) &&
        workOrderData.length > 0
      ) {
        const eqptData = workOrderData[0]?.objects?.[0];

        const workOrderId = eqptData?.work_order_id;

        // Check if the work order ID matches the expected 'sono'
        if (String(workOrderId) !== String(sono)) {
          return; // Exit early if IDs don't match
        }
        if (
          (workOrderData[0]?.operation === 'INSERT' ||
            workOrderData[0]?.operation === 'UPDATE') &&
          workOrderData[0]?.tableName === 'note'
        ) {
          setServiceOrderNotes(prev => {
            const operationData = workOrderData[0];
            const newNote = operationData?.objects?.[0];
            const workOrderId = newNote?.work_order_id;
            const newNoteID = newNote?.note_id;
            const referenceType = newNote?.reference_type;

            // Only proceed if the work order ID matches the current service order (sono)
            if (
              String(workOrderId) !== String(sono) ||
              referenceType !== notesTagsTypes?.work_order
            ) {
              return prev; // Do nothing if the IDs don't match
            }

            // Handle INSERT
            if (operationData?.operation === 'INSERT') {
              return Array.isArray(prev) ? [...prev, newNote] : [newNote];
            }

            // Handle UPDATE
            if (operationData?.operation === 'UPDATE') {
              return Array.isArray(prev)
                ? prev.map(note =>
                    String(note.note_id) === String(newNoteID)
                      ? {...note, ...newNote}
                      : note,
                  )
                : [newNote];
            }

            return prev; // Return previous state if no valid operation
          });
        } else if (
          workOrderData[0]?.operation === 'INSERT' &&
          workOrderData[0]?.tableName === 'work_order_equipment'
        ) {
          if (Array.isArray(workOrderData) && workOrderData.length > 1) {
            const eqptData = workOrderData[0]?.objects?.[0];
            const noteData = workOrderData[1]?.objects?.[0];

            // Only update if there's a valid note to push
            if (
              noteData &&
              typeof noteData === 'object' &&
              Object.keys(noteData).length > 0
            ) {
              setWorkOrderList(prevList => [...prevList, noteData]);
            }
          }
        } else {
          getWorkOrdersDetails();
        }
      } else if (
        fetchFlag &&
        typeof workOrderData === 'object' &&
        workOrderData.objects?.length > 0
      ) {
        const tableName = workOrderData?.tableName;
        const operation = workOrderData?.operation;
        const firstObject = workOrderData?.objects[0];
        const workOrderId = firstObject?.work_order_id;
        if (String(workOrderId) !== String(sono)) {
          return;
        }
        if (operation === 'DELETE' && tableName === 'note') {
          handleDeletedNotePush(firstObject?.note_id.toString());
        } else if (
          operation === 'DELETE' &&
          tableName === 'work_order_equipment'
        ) {
          // handleDeleteEquip(firstObject?.equipment_id);
          equipmentUpdate(
            firstObject?.equipment_id,
            route?.params?.work_order_workflow_id || 0,
          );
        } else if (operation === 'DELETE' && tableName === 'tag') {
          const referenceID = firstObject?.reference_id.toString();
          if (sono.toString() === referenceID) {
            tagUpdated(firstObject);
          } else {
            getWorkOrdersDetails();
          }
        }
      }
    },
    [serviceOrderNotes, workOrderList, getWorkOrdersDetails],
  );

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
  }, [WoData, getFlagForTabRender, triggerApiIfNeeded]);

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

  React.useEffect(() => {
    getWorkOrdersDetails();
  }, [getWorkOrdersDetails]);

  const checkMemoryBoard = async () => {
    let sonoUpdated = isConnected ? MathTruncHandler(sono) : sono;
    const flag = await findByRecordeRcentViewExists(
      10,
      sonoUpdated,
      notesTagsTypes?.work_order,
      sonoUpdated,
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

  const getContactFromStorage = item => {
    setcontactDisplayObj(item);
  };

  const handleinstantNotePush = (instantnote, isEdited) => {
    const noteData = instantnote?.data?.note;

    if (isEdited) {
      setSelectedNoteId2(MathTruncHandler(noteData?.id));
      const updatedNoteList = serviceOrderNotes.map(note => {
        if (
          MathTruncHandler(note?.note_id)?.toString() ===
          MathTruncHandler(noteData?.id)?.toString()
        ) {
          return {...note, note: noteData?.note};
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
    const internetConnection = NetInfo.fetch().then(state => state.isConnected);
    deleteWorkflowEquipFun(
      equipId,
      woWfId,
      setworkflows,
      setWorkOrderList,
      sono,
      internetConnection,
      null,
    );
  };
  React.useEffect(() => {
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

  React.useEffect(() => {
    const checkCoordinates = () => {
      const isValid =
        woDetails?.Customer?.latitude &&
        woDetails?.Customer?.longitude &&
        woDetails?.Customer.latitude !== '0.0000' &&
        woDetails?.Customer.longitude !== '0.0000' &&
        woDetails?.Customer.latitude !== '0' &&
        woDetails?.Customer.longitude !== '0';
      setHasValidCoordinates(isValid);
    };

    checkCoordinates();
  }, [woDetails]);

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
                        style={{marginTop: 2}}
                      />

                      <Text style={WoDetailsStyles.headerTextStyle2(fontSize)}>
                        Info
                      </Text>
                    </View>

                    <View style={WoDetailsStyles.servicedatenewView}>
                      {hasValidCoordinates ? (
                        <TouchableOpacity
                          onPress={() =>
                            Linking.openURL(
                              `https://www.google.com/maps?q=${woDetails?.Customer?.latitude},${woDetails?.Customer?.longitude}`,
                            )
                          }>
                          <LocationIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                          />
                        </TouchableOpacity>
                      ) : (
                        <View
                          style={Workorderstyles.locationIconFigma(iconSize)}>
                          <LocationIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                            style={{color: 'gray'}}
                          />
                        </View>
                      )}
                      {communicationEnable === true && (
                        <TouchableOpacity
                          onPress={() => {
                            Linking.openURL(
                              `tel:${WoData?.WorkOrderDetails?.Customer?.phone}`,
                            );
                          }}>
                          <View style={{marginRight: 8}}>
                            <PhoneIcon
                              width={iconSizeValue}
                              height={iconSizeValue}
                              style={{color: 'black'}}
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
                          style={{marginRight: 8}}>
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
                          style={{marginRight: 5}}>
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
                            style={{marginRight: 5}}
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
              <View style={WoDetailsStyles.detailsMainView}></View>
              <View style={WoDetailsStyles.detailsMainView}>
                <View
                  style={{
                    flexGrow: 1,
                    flexShrink: 1,
                    flexBasis: 0,
                    paddingRight: 8,
                  }}>
                  {isCustomerNameVisible && (
                    <View style={WoDetailsStyles.servicedateView}>
                      <View style={{width: (WINDOWWIDTH * 70) / 100}}>
                        <Text
                          numberOfLines={1}
                          style={WoDetailsStyles.servicetypeText(fontSize)}>
                          {customerName}
                        </Text>
                      </View>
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

                  {isAddressVisible && (
                    <>
                      {WoData?.WorkOrderDetails?.Customer?.address
                        ?.street_1 && (
                        <View style={{width: '150%'}}>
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

                      {WoData?.WorkOrderDetails?.Customer?.address?.city && (
                        <View>
                          <Text
                            style={WoDetailsStyles.servicetypecityText(
                              fontSize,
                            )}>
                            {WoData?.WorkOrderDetails?.Customer?.address.city}
                          </Text>
                        </View>
                      )}

                      {WoData?.WorkOrderDetails?.Customer?.address?.state && (
                        <View>
                          <Text
                            style={WoDetailsStyles.servicetypecityText(
                              fontSize,
                            )}>
                            {WoData?.WorkOrderDetails?.Customer?.address.state}
                          </Text>
                        </View>
                      )}

                      {WoData?.WorkOrderDetails?.Customer?.address?.country && (
                        <View>
                          <Text
                            style={WoDetailsStyles.servicetypecityText(
                              fontSize,
                            )}>
                            {
                              WoData?.WorkOrderDetails?.Customer?.address
                                .country
                            }
                          </Text>
                        </View>
                      )}

                      {WoData?.WorkOrderDetails?.Customer?.address?.zip && (
                        <View style={{marginLeft: 4}}>
                          <Text
                            style={WoDetailsStyles.servicetypestateText(
                              fontSize,
                            )}>
                            {WoData?.WorkOrderDetails?.Customer?.address.zip}
                          </Text>
                        </View>
                      )}
                    </>
                  )}

                  {workodrDetailsTags?.length > 0 && (
                    <View
                      ref={tagsViewRef}
                      style={{
                        width:
                          tagsStartY <= rightEndY - 1
                            ? orientation !== Varaitions.LANDSCAPE
                              ? WINDOWWIDTH - (32 / 100) * WINDOWWIDTH
                              : WINDOWWIDTH * 1.6
                            : orientation !== Varaitions.LANDSCAPE
                            ? WINDOWWIDTH
                            : WINDOWWIDTH * 1.9,
                      }}>
                      <ScrollView
                        horizontal={false}
                        showsVerticalScrollIndicator={false}>
                        <View
                          style={{
                            flexDirection: 'row',
                            flexWrap: 'wrap',
                            marginRight: 15,
                            // padding: 3,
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
                                : WINDOWWIDTH * 1.5
                              : orientation !== Varaitions.LANDSCAPE
                              ? WINDOWWIDTH - 2
                              : WINDOWWIDTH * 1.9,
                        },
                      ]}>
                      <Text style={WoDetailsStyles.descView(fontSize)}>
                        Reason :
                        <Text style={WoDetailsStyles.descTxt(fontSize)}>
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
                                : WINDOWWIDTH * 1.5
                              : orientation !== Varaitions.LANDSCAPE
                              ? WINDOWWIDTH - 2
                              : WINDOWWIDTH * 1.9,
                        },
                      ]}>
                      <View>
                        <Text style={WoDetailsStyles.descView(fontSize)}>
                          Description :
                        </Text>
                      </View>
                      <View>
                        <Text style={WoDetailsStyles.descTxt(fontSize)}>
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
                      <Image
                        source={addround}
                        style={WoDetailsStyles.DetailsAddImage(iconSize)}
                      />
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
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
                      width: '95%',
                      alignSelf: 'center',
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
                              <View>
                                <Image
                                  source={{uri: techAvatar}}
                                  style={{
                                    height: increaseIconSize(
                                      IconSizes.LARGE,
                                      iconSize,
                                    ),
                                    width: increaseIconSize(
                                      IconSizes.LARGE,
                                      iconSize,
                                    ),
                                    // marginRight: 4,
                                    borderRadius: 20,
                                  }}
                                />
                              </View>
                            ) : (
                              <PersonIcon />
                            )}
                            {/* <Image
                              source={require('../../assets/Images/customerImg.png')}
                              style={WoDetailsStyles.techImageView(iconSize)}
                            /> */}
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

                  {Object?.keys(contactDisplayObj)?.length === 0 && (
                    <TouchableOpacity
                      onPress={() => {
                        setCreateContactModal(!createContactModal);
                        SubNavigation({
                          to: 'CustomerContacts',
                          navigation: navigation,
                          customerIdforContact: route?.params?.custNo,
                          params: {
                            getContactFromStorage,
                            customerIdforContact: route?.params?.custNo,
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
                  )}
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
                              <View
                                style={WoDetailsStyles.contactUserImg(
                                  iconSize,
                                )}>
                                <UserCircleIcon
                                  width={iconSizeValue}
                                  height={iconSizeValue}
                                />
                              </View>

                              // <Image
                              //   source={CONTACT_USER}
                              //   style={WoDetailsStyles.contactUserImg(iconSize)}
                              // />
                            )}
                          </View>
                          <View style={WoDetailsStyles.custText}>
                            <Text
                              style={CreateWoUiStyles.ContactText(fontSize)}>
                              {' '}
                              {WoData?.WorkOrderDetails &&
                              contactDisplayObj?.first_name !== null &&
                              contactDisplayObj?.last_name !== null
                                ? `${contactDisplayObj?.first_name || ''} ${
                                    contactDisplayObj?.last_name || ''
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
                          </View>
                        </View>
                        {communicationEnable === true && (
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
                                  style={{color: 'black', marginRight: 5}}
                                />
                              </TouchableOpacity>
                            ) : (
                              <View>
                                <PhoneIcon
                                  style={{color: '#F0F0F0'}}
                                  width={iconSizeValue}
                                  height={iconSizeValue}
                                />
                              </View>
                            )}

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
                        const newRoute = {...route};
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
                      }}>
                      <View style={WoDetailsStyles.newVectorEqptIcon(iconSize)}>
                        <EquipIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                          // style={WoDetailsStyles.newVectorEqptIcon(iconSize)}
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
                        <TouchableOpacity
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
                          }}>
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
              {/* {WoData &&
              WoData?.WorkOrderDetails &&
              workOrderList?.length > 0 ? ( */}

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
                        }}>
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
                          <TouchableOpacity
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
                  renderItem={({item, index}) => (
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
                      numberOfLinesTwo={true}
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
                        onPress={() => {
                          navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                            screen: Strings.COMMUNICATION,
                            params: {
                              ConArr: dataArr,
                              sono: sono,
                              data: WoData,
                            },
                          });
                          handleIconStatusShow();
                        }}>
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
                {dataArr?.length > 0 ? (
                  <WOCommunicationList
                    navigation={navigation}
                    dataArr={dataArr.slice(0, 3)}
                  />
                ) : (
                  <Text style={WoDetailsStyles.noeqptTxt(fontSize)}>
                    {Strings.NOCOMMUNICATION}
                  </Text>
                )}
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

          <WoListImageModal
            ImageModal={() => setImageModalVisible(false)}
            handleImage={ImageModalVisible}
            activeObject={WoImage}
            customerNum={custNo}
            workOrderAttachments={workOrderAttachments}
            SetActiveObject={SetWoImage}
          />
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

          <AddEditNoteNewModal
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
          />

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
          />
        </View>
      )}
    </ScrollView>
  );
};

export default WorkOrderDetails;

const styles = StyleSheet.create({
  chatDetails: iconSize => ({
    marginTop: 1,
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  customerDetails: iconSize => ({
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    resizeMode: 'contain',
  }),
  mboardImg: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    marginRight: 10,
  }),
  chatBubble: iconSize => ({
    height: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    width: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    tintColor: 'black',
    marginRight: 10,
  }),
  callImage: iconSize => ({
    height: increaseIconSize(IconSizes.VERYSMALL, iconSize),
    width: increaseIconSize(IconSizes.VERYSMALL, iconSize),
    tintColor: 'black',
    marginRight: 10,
    marginTop: 1,
  }),
});
