import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  Linking,
  StyleSheet,
  Alert,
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
// import Loader from '../../utils/Loader';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import TagNameModal from '../workorder/modals/tagdeletemodal/TagNameModal';
import {FlexProps, IconSizes, increaseIconSize} from '../../utils/Values';
import {SubNavigation} from '../../navigation/SubNavigation';
import {
  EQUIPMENT,
  ADDEDITNOTE,
  NOTES,
  BOTTOM_TAB_NAVIGATION,
  TWILIO_TOKEN,
  EMAIL,
  PASSWORD,
  Status,
  EMPTY,
  ADDEQUIPMENT,
  BottomTabValues,
  WINDOWWIDTH,
  notesTagsTypes,
} from '../../utils/constants';
// import {searchEquipmentFilter} from '../../utils/SearchUtils';
import {useFocusEffect} from '@react-navigation/native';
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';

import NetInfo from '@react-native-community/netinfo';

import WOCommunicationList from './WOCommunicationList';
import {readMailsFromCust} from '../../services/AuthService';
import {Client} from '@twilio/conversations';
import SelectComTypeModal from './modals/SelectComTypeModal';
import AdditionalFields from './AdditionalFields/AdditionalFields';
import EquipmentCard from '../equipment/components/EquipmentCard';
import CreateWoUiStyles from '../workorder/workorder/createWo/CreateWoUiStyles';
import TechnicianModal from '../technicians/TechnicianModal';
import {EventRegister} from 'react-native-event-listeners';
import {useFontSize} from '../../components/FontSizeContext';
import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import CreateContactModal from '../workorder/workorder/createWo/CreateContactModal';
import AddMemoryBoardNote from '../memoryBoard/AddMemoryBoardNote';
import {
  fetchSingeResultSet,
  findByRecordeRcentViewExists,
} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
// import TagModal from './TagModal';
import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import ColorModal from './ColorModal';
import db from '../../sqlDatabase/SqliteMainDb';
import {WorkOrderUseContext} from '../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {useIsFocused} from '@react-navigation/native';

import MemoryBoardModalPreview from '../memoryBoard/MemoryBoardModalPreview';
import {Uuid} from '../../services/Uuid';
import {postTagsAsync} from '../../services/TagService';
import TagItems from '../workorder/workorder/tags/TagItems';
import {deleteWoAssignment} from '../../sqlDatabase/LocalDbComponents/DbAssignmentTable';

const CONTACT_USER = require('../../assets/Images/ChatUser.png');
const CALL_USER = require('../../assets/Images/Callimg.png');
const CHAT_DETAILS = require('../../assets/Images/Chatbubbleimg.png');
const CUSTOMER_DETAILS = require('../../assets/Images/contactsimg.png');

const WorkOrderDetails = ({route, navigation}) => {
  const {
    sono,
    custNo,
    customerName,
    selectedNoteId,
    jobStatus,
    interfacenumber,
  } = route?.params;

  const uuid = Uuid();

  const {fontSize, iconSize} = useFontSize();

  const [selectedNoteId2, setSelectedNoteId2] = useState(null);
  const [WoData, setWoData] = useState(null);
  const [DetailsExpanded, setDetailsExpanded] = React.useState(false);
  const [ContactsExpanded, setContactsExpanded] = React.useState(false);
  const [NotesExpanded, setNotesExpanded] = React.useState(false);
  const [EquipmentsExpanded, setEquipmentsExpanded] = React.useState(false);
  const [CommunicationsExpanded, setCommunicationsExpanded] =
    React.useState(false);
  const [TechniciansExpanded, setTechniciansExpanded] = React.useState(false);
  const [tagViewExpanded, settagViewExpanded] = React.useState(false);
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [workOrderList, setWorkOrderList] = React.useState([]);
  // const [workOrderTechnician, setWorkOrderTechnician] = React.useState([]);
  const [workodrDetailsTags, setworkodrDetailsTags] = React.useState([]);
  const [workOrderAttachments] = React.useState('');
  const [woListforFilter, setWoListforFilter] = React.useState([]);
  const [woScheduledDate, setwoScheduledDate] = React.useState([]);
  // const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);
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
  const [serviceOrderNotes, setServiceOrderNotes] = React.useState([]);
  const [woDetails, setWoDetails] = React.useState({});
  const [internetConnection, setinternetConnection] = React.useState(false);
  const [additionalFields, setAdditionalFields] = React.useState(false);
  const [additionalFieldsRes, setAdditionalFieldsRes] = React.useState([]);
  const [WoTechinicians, setWoTechinicians] = React.useState([]);
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    useState(false);
  const [TechnicianModalVisible, setTechnicianModalVisible] =
    React.useState(false);
  const [techName, setTechName] = React.useState('');
  const [techId, setTechId] = React.useState('');
  const [createContactModal, setCreateContactModal] = React.useState(false);
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);
  const [contactDisplayObj, setcontactDisplayObj] = React.useState({});
  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);
  const [memoryBoardNote, setmemoryBoardNote] = React.useState([]);

  const [contactObj, setContactObj] = React.useState({});
  const handleDetailsSelectedNoteId = noteId => {
    setSelectedNoteId2(noteId);
  };
  NetInfo.fetch().then(state => {
    setinternetConnection(state.isConnected);
  });
  const [dataArr, setDataArr] = React.useState([]);
  const [selComTypeModal, setSelComTypeModal] = React.useState(false);
  const [totalCountStatus, setTotalCountStatus] = useState(0);
  const [completeCountStatus, setCompleteCountStatus] = useState(0);
  const [editContactModal, setEditContactModal] = React.useState(false);
  const [customerAllContactsList, setcustomerAllContactsList] =
    React.useState('');
  const {handleIconStatusShow} = UseAppContext();
  const {dispatch} = WorkOrderUseContext();
  const state = WorkOrderUseContext();
  const isFocused = useIsFocused();

  useEffect(() => {
    const checkStepCompletion = async workOrderId => {
      try {
        const totalCount = await getCount(workOrderId, false); // Count all steps
        const completeCount = await getCount(workOrderId, true); // Count completed steps
        setTotalCountStatus(totalCount);
        setCompleteCountStatus(completeCount);
        return totalCount === completeCount; // Return true if counts are the same
      } catch (error) {
        console.error('Error:', error);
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
      .catch(error => {
        console.error(error);
      });
  }, [
    dispatch,
    sono,
    isFocused,
    totalCountStatus,
    completeCountStatus,
    state.WfConformClick,
  ]);

  const getCount = async (workOrderId, stepComplete) => {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        let sqlQuery =
          'SELECT COUNT(*) AS count FROM work_order_step WHERE work_order_id = ?';
        let params = [workOrderId];

        // If stepComplete is true, add the condition to count only completed steps
        if (stepComplete) {
          sqlQuery += ' AND step_complete = ?';
          params.push(1);
        }

        tx.executeSql(
          sqlQuery,
          params,
          (tx2, results) => {
            const count = results.rows.item(0).count;
            resolve(count);
          },
          error => {
            reject(error);
          },
        );
      });
    });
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

  // const searchFilterFunction = text => {
  //   searchEquipmentFilter(text, woListforFilter, setWorkOrderList, setSearch);
  // };

  // const handleNewTagPush = tag => {
  //   setworkodrDetailsTags(prevTags => [...prevTags, tag]);
  //   setServiceId('');
  // };

  // useEffect(() => {
  //   selectUUID();
  //   // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, [route]);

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

  // useEffect(() => {
  //   selectassignment();
  //   // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, []);

  const selectassignment = () => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM assignment where work_order_id=?',
          [sono],
          (_, {rows}) => {
            const data = rows.raw();

            setwoScheduledDate(data[0]);
            // resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
  };

  const handleNewTagPush = async tag => {
    // const inpObj = {
    //   work_order_id: sono,
    //   referenceType: tag?.referenceType,
    //   referenceId: tag?.referenceId,
    //   name: tag?.name,
    //   color: tag?.color,
    // };
    // const res = await postTagsAsync(inpObj, uuid);
    setworkodrDetailsTags(prevTags => [...prevTags, tag]);
    setServiceId('');
  };

  const handleDeletedNotePush = deletedNoteId => {
    setServiceOrderNotes(prevNotes =>
      prevNotes.filter(note => note.note_id !== deletedNoteId),
    );
  };

  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
  };

  const tagUpdated = value => {
    let tagId = value?.id ? value?.id : value?.tag_id;
    const updateTagArr = workodrDetailsTags?.filter(it => it.id !== tagId);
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
              (tx, results) => {
                if (results.rows.length > 0) {
                  const technician = results.rows.item(0);

                  resolve(technician);
                } else {
                  resolve(null); // Resolve as null if no technician is found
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

    return wotechs.filter(tech => tech !== null); // Filter out null results if any
  };

  // const deleteTechFormDetails = async () => {
  //   if (props.techItem.length > 1) {
  //     const removeDetailsTech = deleteWoAssignment(
  //       props.selectedId,
  //       props.woId,
  //     );
  //     if (removeDetailsTech === true) {
  //       Alert.alert('Deleted successfully');
  //       // props.props3;
  //     }
  //   } else {
  //     Alert.alert('Atleast one technician is needed');
  //   }
  // };

  const deleteTechFormDetails = async () => {
    const removeDetailsTech = await deleteWoAssignment(techId, sono);
    if (removeDetailsTech > 0) {
      const deletedTech = WoTechinicians.filter(item => item.id !== techId);
      setWoTechinicians(deletedTech);
      // Alert.alert('Delete successfully');
      setTechnicianModalVisible(false);
      // props.props3;
    }
  };

  // const getWorkOrdersDetails = React.useCallback(async () => {
  //   setLoading(true);
  //   const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  //   const user = await getUserFromStorageAsync(Strings.EMPID);

  //   const res =
  //     // woObject === undefined
  //     await getWorkorderDetailsasync(sono, user, custNo);

  //   try {
  //     const workordertechs = await wolinkedTechs(res);
  //     const uniqueArray = workordertechs.filter(
  //       (value, index, self) =>
  //         index === self.findIndex(t => t.id === value.id),
  //     );
  //     setWoTechinicians(uniqueArray);
  //   } catch (error) {
  //     console.error('Error fetching work order techs:', error);
  //   }

  //   // : {WorkOrderDetails: woObject};
  //   // const res = {WorkOrderDetails: woObject};

  //   setAdditionalFieldsRes(res?.WorkOrderDetails?.additional_fields);
  //   setId(user);
  //   setWorkOrderList(res?.WorkOrderDetails?.equipments);
  //   // setWorkOrderTechnician(res?.WorkOrderDetails?.Technician);

  //   setworkodrDetailsTags(res?.WorkOrderDetails?.tags);

  //   setServiceOrderNotes(res?.WorkOrderDetails?.notes);

  //   setWoDetails(res?.WorkOrderDetails);
  //   setPrevStatus(res?.WorkOrderDetails?.status);
  //   setWoListforFilter(res?.WorkOrderDetails?.equipments);

  //   setcontactDisplayObj(
  //     res?.WorkOrderDetails?.contact ? res?.WorkOrderDetails?.contact : {},
  //   );

  //   setWoData(res);
  //   //   viewType,
  //   // referenceId,
  //   // referenceType,
  //   // workorderId,
  //   const flag = await findByRecordeRcentViewExists(
  //     10,
  //     sono,
  //     notesTagsTypes.work_order,
  //     sono,
  //   );

  //   setIsInMemoryBoard(flag);
  //   setLoading(false);
  // }, [custNo, sono]);
  const getWorkOrdersDetails = React.useCallback(async () => {
    setLoading(true);

    try {
      const [isConnected, user] = await Promise.all([
        NetInfo.fetch().then(state => state.isConnected),
        getUserFromStorageAsync(Strings.EMPID),
      ]);

      // Alert.alert('details page');
      const res = await getWorkorderDetailsasync(sono, user, custNo);

      if (res) {
        const workordertechs = await wolinkedTechs(res);
        const uniqueArray = Array.from(
          new Map(workordertechs.map(tech => [tech.id, tech])).values(),
        );
        setWoTechinicians(uniqueArray);

        // Use Promise.all to batch setState calls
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
          getConverstaionList(),
          getMemoryInfo(),
          selectUUID(),
          selectassignment(),
        ]);

        const flag = await findByRecordeRcentViewExists(
          10,
          sono,
          notesTagsTypes.work_order,
          sono,
        );
        setIsInMemoryBoard(flag);
      }
    } catch (error) {
      console.error('Error in getWorkOrdersDetails:', error);
    } finally {
      setLoading(false);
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

  const getConverstaionList = useCallback(async () => {
    setLoading(true);
    const Ttoken = await getUserFromStorageAsync(TWILIO_TOKEN);
    const client = TwilioClient(Ttoken);
    const conversationList = (await client.getSubscribedConversations()).items;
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
    const conversationArr = targetConversation.sort(
      (a, b) => new Date(b.dateCreated) - new Date(a.dateCreated),
    );
    let communicationArr = [...conversationArr, ...emailArr];
    setDataArr(communicationArr);
    setLoading(false);
  }, [sono]);

  // React.useEffect(() => {
  //   (async () => {
  //     try {
  //       let getSelected = await getUserFromStorageAsync('SelectedNoteId');
  //       setSelectedNoteId2(getSelected);
  //     } catch (error) {}
  //   })();
  // }, [setSelectedNoteId2]);

  const TwilioClient = Ttoken => {
    return new Client(Ttoken);
  };

  const temporaryContactPush = item => {
    setcontactDisplayObj(item);
  };

  const getMemoryInfo = React.useCallback(async () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM recent_view',
        [],
        async (_, results) => {
          if (results.rows.length > 0) {
            let memoryNoteData = [];
            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteData.push(results.rows.item(i));
            }

            // Filter memoryNoteData to remove items with reference_type equal to 100
            // const filteredData = memoryNoteData.filter(
            //   item => item.reference_type !== 100,
            // );

            const filteredData = memoryNoteData;

            let res = await fetchSingeResultSet(filteredData);

            // setSingeEntity(res);
            setmemoryBoardNote(res);
          } else {
            // Handle case when there are no results
          }
        },
        (_, error) => {
          // Handle SQL error
        },
      );
    });
  }, []);

  // React.useEffect(() => {
  //   getMemoryInfo();
  // }, [getMemoryInfo]);

  const removeItem = (woId, recentViewId) => {
    setmemoryBoardNote(prevNotes => {
      return prevNotes.filter(
        note =>
          // note.view_type !== viewType ||
          // note.reference_id !== referenceId ||
          // note.reference_type !== referenceType ||
          note.recent_view_id !== recentViewId || note.work_order_id !== woId,
      );
    });
    setIsInMemoryBoard(false);
  };
  const showWorkOrderDetailsHandle = React.useCallback(async () => {
    // await saveUserInLocalStorageAsync(!woViewExpanded, 'SHOW_OPEN_WORKORDERS');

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
      newStatus => {
        showWorkOrderDetailsHandle();
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [showWorkOrderDetailsHandle]);

  useFocusEffect(
    React.useCallback(() => {
      setServiceId('');
      setEquipmentId('');
      setWorkflowId('');
      // setSearch('');

      getWorkOrdersDetails();
      setSelectedNoteId2(selectedNoteId);

      return () => {};
    }, [getWorkOrdersDetails, selectedNoteId]),
  );

  // useEffect(() => {
  //   getWorkOrdersDetails();
  //   // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, [customerAllContactsList]);

  function chunkArray(arr, size) {
    const chunkedArr = [];
    let index = 0;

    while (index < arr.length) {
      const chunk = arr.slice(index, index + size);
      chunkedArr.push(chunk);
      index += size;
    }

    return chunkedArr;
  }

  if (!WoData) {
    return (
      <View style={WoDetailsStyles.loaderView}>
        {/* <Loader /> */}
        <WorkOrderSkeleton />
      </View>
    );
  }

  // const contactModalOpen = item => {
  //   setCreateContactModal(!createContactModal);
  //   setContactObj(item);
  // };

  const contactModalOpen = async item => {
    setContactObj(item);
    setCreateContactModal(false);
  };

  const setNewContact = item => {
    setcustomerAllContactsList(contactList => [item, ...contactList]);
  };

  const getContactFromStorage = item => {
    setcontactDisplayObj(item);
    // setcontactDisplayObj();
  };

  return (
    <ScrollView style={WoDetailsStyles.mainView}>
      {loading ? (
        <View>
          {/* <Loader /> */}
          <WorkOrderSkeleton />
        </View>
      ) : (
        <View
          pointerEvents={
            jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
          }>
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
                      <Image
                        style={WoDetailsStyles.infoImg(iconSize)}
                        source={require('../../assets/Images/detailsImg.png')}
                      />
                      <Text style={WoDetailsStyles.headerTextStyle2(fontSize)}>
                        Info
                      </Text>
                    </View>
                    <View style={WoDetailsStyles.servicedateView}>
                      {woDetails?.Customer?.latitude &&
                      woDetails?.Customer?.longitude ? (
                        <TouchableOpacity
                          onPress={() =>
                            // Linking.openURL(
                            //   `google.navigation:q=${item.Customer.latitude}+${item.Customer.longitude}`,
                            // )
                            Linking.openURL(
                              `https://www.google.com/maps?q=${woDetails?.Customer?.latitude},${woDetails?.Customer?.longitude}`,
                            )
                          }>
                          <Image
                            source={require('../../assets/Images/Locimg.png')}
                            style={WoDetailsStyles.locImg(iconSize)}
                          />
                        </TouchableOpacity>
                      ) : (
                        <Image
                          source={require('../../assets/Images/Locimg.png')}
                          style={WoDetailsStyles.grayImg(iconSize)}
                        />
                      )}

                      <TouchableOpacity
                        onPress={() => {
                          Linking.openURL(
                            `tel:${WoData?.WorkOrderDetails?.Customer?.phone}`,
                          );
                        }}>
                        <Image
                          source={require('../../assets/Images/Callimg.png')}
                          style={styles.callImage(iconSize)}
                        />
                      </TouchableOpacity>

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
                        <Image
                          source={require('../../assets/Images/Chatbubbleimg.png')}
                          style={styles.chatBubble(iconSize)}
                        />
                      </TouchableOpacity>

                      {isInMemoryBoard ? (
                        <TouchableOpacity
                          onPress={() => {
                            setMemoryBoardPreview(!MemoryBoardPreview);
                            setSelectedItem({
                              ...WoData.WorkOrderDetails,
                              type: 'WORKORDER',
                            });
                          }}>
                          <Image
                            source={require('../../assets/Images/MBoardBlue.png')}
                            style={WoDetailsStyles.mboardblue(iconSize)}
                          />
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          onPress={() => {
                            setAddMemoryBoardModalVisible(true);
                          }}>
                          <Image
                            source={require('../../assets/Images/MBoardimg.png')}
                            style={styles.mboardImg(iconSize)}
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
                {/* <View style={WoDetailsStyles.servicedateView}>
                  <Text>wo Type :</Text>
                  <Text>hi</Text>
                </View> */}
              </View>

              <View style={WoDetailsStyles.detailsMainView}>
                {WoData?.WorkOrderDetails?.Customer?.name && (
                  <View style={WoDetailsStyles.servicedateView}>
                    <View
                      style={{
                        // backgroundColor: 'red',
                        width: (WINDOWWIDTH * 70) / 100,
                      }}>
                      <Text
                        numberOfLines={1}
                        style={WoDetailsStyles.servicetypeText(fontSize)}>
                        {WoData && WoData.WorkOrderDetails
                          ? WoData?.WorkOrderDetails?.Customer?.name
                          : ''}
                      </Text>
                    </View>
                  </View>
                )}

                <View>
                  <View style={WoDetailsStyles.servicedateView}>
                    {/* <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                    {WoData && WoData.WorkOrderDetails
                      ? moment(WoData.WorkOrderDetails.request_date).format(
                          'MM/DD/YY',
                        )
                      : ''}
                  </Text> */}
                    <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                      {woDetails?.work_order_type}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={WoDetailsStyles.detailsMainView}>
                <View>
                  {WoData?.WorkOrderDetails?.Customer?.email && (
                    <View style={WoDetailsStyles.servicedateView}>
                      <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                        {WoData && WoData.WorkOrderDetails
                          ? WoData?.WorkOrderDetails?.Customer?.email
                          : ''}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={WoDetailsStyles.servicedateView}>
                  {/* <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                    {WoData && WoData.WorkOrderDetails
                      ? moment(WoData.WorkOrderDetails.request_date).format(
                          'MM/DD/YY',
                        )
                      : ''}
                  </Text> */}
                  {/* <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                    {woScheduledDate?.scheduled}
                  </Text> */}
                  <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                    {moment(woScheduledDate?.scheduled).format('MM/DD/YY')}
                  </Text>
                </View>
              </View>

              {/* <View style={WoDetailsStyles.detailsMaintimeView}>
                <View style={WoDetailsStyles.servicedateView}>
                  <Text style={WoDetailsStyles.servicetypeText}>
                    {WoData && WoData.WorkOrderDetails
                      ? moment(WoData.WorkOrderDetails.request_date).format(
                          'MM/DD/YY',
                        )
                      : ''}
                  </Text>
                </View>
                <View style={WoDetailsStyles.servicedateView}>
                  <Text style={WoDetailsStyles.servicetypeText}>
                    {WoData && WoData.WorkOrderDetails
                      ? moment(WoData.WorkOrderDetails.request_date).format(
                          'h:mm A',
                        )
                      : ''}
                  </Text>
                </View>
              </View>

              <View style={WoDetailsStyles.detailsMainView}>
                {WoData?.WorkOrderDetails?.Customer?.email && (
                  <View style={WoDetailsStyles.servicedateView}>
                    <Text style={WoDetailsStyles.servicetypeText}>
                      {WoData && WoData.WorkOrderDetails
                        ? WoData?.WorkOrderDetails?.Customer?.email
                        : ''}
                    </Text>
                  </View>
                )}
                <View style={WoDetailsStyles.servicedateView}>
                  <Text style={WoDetailsStyles.servicetypeText}>
                    {WoData && WoData.WorkOrderDetails
                      ? moment(WoData.WorkOrderDetails.request_date).format(
                          'h:mm A',
                        )
                      : ''}
                  </Text>
                </View>
              </View> */}

              <View style={WoDetailsStyles.detailsMainView}>
                <View style={WoDetailsStyles.servicetagView}>
                  <View>
                    <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                      {WoData?.WorkOrderDetails?.Customer?.address?.street_1
                        ? `${WoData?.WorkOrderDetails?.Customer?.phone.replace(
                            /(\d{3})(?=\d)/g,
                            match => match + '-',
                          )}`
                        : ''}
                    </Text>
                  </View>
                  <View style={WoDetailsStyles.servicedateView}>
                    {/* <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                    {WoData && WoData.WorkOrderDetails
                      ? moment(WoData.WorkOrderDetails.request_date).format(
                          'h:mm A',
                        )
                      : ''}
                  </Text> */}
                    <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                      {/* {woScheduledDate?.scheduled_time?.split('+')[0]} */}

                      {moment(woScheduledDate?.scheduled_time, 'HH:mm:ss')
                        .format('h:mm A')
                        .replace(':00', '')}
                    </Text>
                  </View>
                </View>
              </View>

              <View
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                }}>
                <View>
                  {WoData?.WorkOrderDetails?.Customer?.address?.street_1 && (
                    <View style={{paddingHorizontal: 10}}>
                      <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                        {WoData?.WorkOrderDetails?.Customer?.address.street_1}
                      </Text>
                    </View>
                  )}
                </View>
                <View style={{marginRight: 10}}>
                  <TouchableOpacity
                    onPress={() => {
                      setColorModalVisible(true);
                      setServiceId(sono);
                    }}>
                    <View style={WoDetailsStyles.DetailsRighttagView}>
                      <Text
                        style={WoDetailsStyles.DetailsRightTagTxt(fontSize)}>
                        Tag
                      </Text>
                      <Image
                        source={require('../../assets/Images/addround.png')}
                        style={WoDetailsStyles.DetailsAddImage(iconSize)}
                      />
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
              <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                {WoData?.WorkOrderDetails?.Customer?.address?.city && (
                  <View style={{paddingHorizontal: 10}}>
                    <Text style={WoDetailsStyles.servicetypecityText(fontSize)}>
                      {WoData?.WorkOrderDetails?.Customer?.address?.city}{' '}
                      {WoData?.WorkOrderDetails?.Customer?.address?.state && (
                        <Text>, </Text>
                      )}
                    </Text>
                  </View>
                )}
                {WoData?.WorkOrderDetails?.Customer?.address?.state && (
                  <View>
                    <Text
                      style={WoDetailsStyles.servicetypestateText(fontSize)}>
                      {WoData?.WorkOrderDetails?.Customer?.address?.state}{' '}
                      {WoData?.WorkOrderDetails?.Customer?.address?.zip && (
                        <Text>, </Text>
                      )}
                    </Text>
                  </View>
                )}
                {WoData?.WorkOrderDetails?.Customer?.address?.zip && (
                  <View style={{paddingHorizontal: 10}}>
                    <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                      {WoData?.WorkOrderDetails?.Customer?.address?.zip}{' '}
                    </Text>
                  </View>
                )}
              </View>

              {/* {WoData?.WorkOrderDetails?.Customer?.address && (
                <View style={WoDetailsStyles.detailsMainView}>
                  {WoData?.WorkOrderDetails?.Customer?.address ? (
                    <View>
                      <Text style={WoDetailsStyles.servicetypeText}>
                        {WoData?.WorkOrderDetails?.Customer?.address?.city
                          ? `${WoData?.WorkOrderDetails?.Customer?.address?.city} `
                          : ''}
                      </Text>
                      {WoData?.WorkOrderDetails?.Customer?.address?.state &&
                        WoData?.WorkOrderDetails?.Customer?.address?.zip && (
                          <Text style={WoDetailsStyles.servicetypeText}>
                            {WoData.WorkOrderDetails.Customer.address.state}
                            {WoData.WorkOrderDetails.Customer.address.zip}
                          </Text>
                        )}
                    </View>
                  ) : null}
                </View>
              )} */}

              {/* <View style={WoDetailsStyles.detailsMainView}>
                {WoData?.WorkOrderDetails?.Customer?.email && (
                  <View style={WoDetailsStyles.servicedateView}>
                    <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                      {WoData && WoData.WorkOrderDetails
                        ? WoData?.WorkOrderDetails?.Customer?.email
                        : ''}
                    </Text>
                  </View>
                )}
              </View> */}
              <ScrollView
                contentContainerStyle={{flexGrow: 1}}
                horizontal={false} // Allows vertical scrolling
                showsVerticalScrollIndicator={false} // Hide the scroll indicator
              >
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    padding: 3,
                  }}>
                  {workodrDetailsTags.map(it => (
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
              {/* <View style={WoDetailsStyles.DetailsTagsView}>
                {workodrDetailsTags?.slice(0, 4).map(it => (
                  <TouchableOpacity
                    onLongPress={() => handlerLongClick(it)}
                    onPress={() => handlerClick(it)}>
                    <View style={WoDetailsStyles.tagNameView} key={it.id}>
                      <Text
                        style={[
                          WoDetailsStyles.tagnameColorStyle(fontSize),
                          {backgroundColor: it.color},
                        ]}>
                        {it.name && it.name.length > 8
                          ? it.name.substring(0, 8)
                          : it.name || EMPTY}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
                {workodrDetailsTags?.length > 4 && !tagViewExpanded && (
                  <TouchableOpacity onPress={() => settagViewExpanded(true)}>
                    <Image
                      source={require('../../assets/Images/elipsehorizontal.png')}
                      style={WoDetailsStyles.threedots(iconSize)}
                    />
                  </TouchableOpacity>
                )}
              </View>
              {tagViewExpanded && workodrDetailsTags?.length > 1 && (
                <View>
                  {chunkArray(workodrDetailsTags?.slice(4), 4).map(
                    (chunk, rowIndex) => (
                      <View key={rowIndex} style={WoDetailsStyles.detailsTags}>
                        {chunk.map((it, index) => (
                          <TouchableOpacity
                            onLongPress={() => handlerLongClick(it)}
                            onPress={() => handlerClick(it)}>
                            <View
                              style={WoDetailsStyles.tagNameView}
                              key={it.id}>
                              <Text
                                style={[
                                  WoDetailsStyles.tagnameColorStyle(fontSize),
                                  {backgroundColor: it.color},
                                ]}>
                                {it.name && it.name.length > 8
                                  ? it.name.substring(0, 8)
                                  : it.name || EMPTY}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        ))}
                        {rowIndex ===
                          chunkArray(workodrDetailsTags?.slice(4), 4).length -
                            1 && (
                          <TouchableOpacity
                            onPress={() => settagViewExpanded(false)}>
                            <Icon
                              name={Strings.CHEVRONUPOUTLINE}
                              size={increaseIconSize(
                                IconSizes.MEDIUM,
                                iconSize,
                              )}
                              color={Colors.black2}
                              style={WoDetailsStyles.chevronUpIcon}
                            />
                          </TouchableOpacity>
                        )}
                      </View>
                    ),
                  )}
                </View>
              )} */}

              <View style={WoDetailsStyles.descriptionView}>
                <Text style={WoDetailsStyles.descView(fontSize)}>
                  Reason :
                  <Text style={WoDetailsStyles.descTxt(fontSize)}>
                    {' '}
                    {WoData?.WorkOrderDetails?.reason}
                  </Text>
                </Text>
              </View>

              <View style={WoDetailsStyles.descriptionView}>
                <Text style={WoDetailsStyles.descView(fontSize)}>
                  Description :
                  <Text style={WoDetailsStyles.descTxt(fontSize)}>
                    {' '}
                    {WoData?.WorkOrderDetails?.description}
                  </Text>
                </Text>
              </View>

              <View style={WoDetailsStyles.descriptionView}>
                <Text style={WoDetailsStyles.descView(fontSize)}>Techs :</Text>
              </View>

              {/* {woDetails !== undefined && */}
              {WoTechinicians.map((item, index) => (
                <View key={index} style={WoDetailsStyles.techsView}>
                  <TouchableOpacity
                    onPress={() => {
                      setTechnicianModalVisible(true, item);
                      setTechName(item?.name);
                      setTechId(item.id);
                    }}>
                    <View style={WoDetailsStyles.techsborderView}>
                      <Image
                        source={require('../../assets/Images/customerImg.png')}
                        style={WoDetailsStyles.techImageView(iconSize)}
                      />
                      <Text
                        numberOfLines={1}
                        style={WoDetailsStyles.WOtypeTxttech(fontSize)}>
                        {item?.name}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              ))}

              {/* // )} */}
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
                    {/* <TouchableOpacity> */}
                    <Image
                      source={CUSTOMER_DETAILS}
                      style={styles.customerDetails(iconSize)}
                    />
                    {/* </TouchableOpacity> */}
                    <View>
                      <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                        {Strings.CONTACTS}
                        {/* {contactDisplayObj.length} */}
                        {/* {WoData?.WorkOrderDetails?.contactDisplayObj?.length} */}
                        {/* {Object?.keys(contactDisplayObj)?.length} */}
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
              <View>
                <View style={WoDetailsStyles.contactsMainView}>
                  <View style={WoDetailsStyles.contactsSubView}>
                    <View style={WoDetailsStyles.iconTxtView}>
                      <View style={WoDetailsStyles.iconTxtView}>
                        {/* <TouchableOpacity
                          onPress={() => {
                            contactModalOpen(contactDisplayObj);
                            setNewContact(contactDisplayObj);
                            setEditContactModal(!editContactModal);
                          }}> */}
                        <View>
                          <Image
                            source={CONTACT_USER}
                            style={WoDetailsStyles.contactUserImg(iconSize)}
                          />
                        </View>
                        {/* </TouchableOpacity> */}
                        <View style={WoDetailsStyles.custText}>
                          <Text style={CreateWoUiStyles.ContactText(fontSize)}>
                            {' '}
                            {WoData?.WorkOrderDetails
                              ? contactDisplayObj?.name
                              : ''}
                          </Text>

                          <Text style={CreateWoUiStyles.PhoneText(fontSize)}>
                            {' '}
                            {WoData?.WorkOrderDetails
                              ? contactDisplayObj?.telephone
                              : ''}
                          </Text>
                          <Text style={CreateWoUiStyles.EmailText(fontSize)}>
                            {' '}
                            {WoData?.WorkOrderDetails
                              ? contactDisplayObj?.email
                              : ''}
                          </Text>
                        </View>
                      </View>
                      <View style={WoDetailsStyles.callUser}>
                        <TouchableOpacity
                          onPress={() => {
                            Linking.openURL(
                              `tel:${contactDisplayObj?.telephone}`,
                            );
                          }}>
                          <Image
                            source={CALL_USER}
                            style={WoDetailsStyles.calluserImg(iconSize)}
                          />
                        </TouchableOpacity>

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
                          <Image
                            source={CHAT_DETAILS}
                            style={styles.chatDetails(iconSize)}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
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
                            equipmentId: '',
                            id: id,
                            isCameraIconNotRequiard: true,
                            route: newRoute,
                          },
                          navigation: navigation,
                        });
                      }}>
                      <Image
                        source={require('../../assets/Images/inkedEqpt.png')}
                        style={WoDetailsStyles.newVectorEqptIcon(iconSize)}
                      />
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
                      <TouchableOpacity
                        onPress={() =>
                          SubNavigation({
                            to: ADDEQUIPMENT,
                            navigation: navigation,
                            params: {
                              sono: route.params.sono,
                              jobStatus: route.params.jobStatus,
                              custNo: route.params.custNo,
                              customerName: route.params.customerName,
                              interfacenumber: route.params.interfacenumber,
                              customerDesc: route.params.customerDesc,
                              work_order_workflow_id: 0,
                              workorder_step_id: 0,
                              pageName: 'workorder',
                            },
                          })
                        }>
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
              <View style={WoDetailsStyles.searchTop}>
                {/* <Search
                  onChangeText={text => searchFilterFunction(text)}
                  placeholder={Strings.SEARCHEQPT}
                  placeholderTextColor={Colors.detailsSearch}
                  value={search}
                  width={SearchDimensions.WIDTH2}
                  height={SearchDimensions.HEIGHT}
                  backgroundColor={Colors.searchbgColor}
                  inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
                  borderBottomWidth={2}
                  borderBottomColor={Colors.shadowColor}
                  isIconVisible={true}
                  iconColor={Colors.iconColor}
                /> */}
              </View>
              {WoData &&
              WoData?.WorkOrderDetails &&
              workOrderList?.length > 0 ? (
                <View>
                  {workOrderList?.slice(0, 3).map((item, index) => (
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
                      route={route}
                      mBoardProps={{
                        sono: WoData?.WorkOrderDetails?.id,
                        custNo: WoData?.WorkOrderDetails?.Customer?.id,
                        customerName: WoData?.WorkOrderDetails?.Customer?.name,
                        customerDesc: WoData?.WorkOrderDetails?.description,
                      }}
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
                            },
                            navigation: navigation,
                          });
                        }}>
                        <Image
                          source={require('../../assets/Images/EditIcon.png')}
                          style={WoDetailsStyles.newPencilIcon(iconSize)}
                        />
                      </TouchableOpacity>
                      <View>
                        <Text style={WoDetailsStyles.collapseNotes(fontSize)}>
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
                              SubNavigation({
                                to: ADDEDITNOTE,
                                params: {
                                  sono: sono,
                                  jobStatus: prevStatus,
                                  interfacenumber: interfacenumber,
                                  custNo: custNo,
                                  customerName: customerName,
                                  work_order_workflow_id: 0,
                                  workorder_step_id: 0,
                                  action: Strings.WORKORDERNOTE,
                                  flag: true,
                                  isDetailsNotes: true,
                                  isWorkflowsAdd: true,
                                  newFigmaScreens: true,
                                  isdetailsDel: true,
                                  handleDetailsSelectedNoteId:
                                    handleDetailsSelectedNoteId,
                                },
                                navigation: navigation,
                              });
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
              {/* {WoData &&
              WoData?.WorkOrderDetails &&
              serviceOrderNotes?.length > 0 ? ( */}
              {serviceOrderNotes?.length > 0 ? (
                <FlatList
                  data={serviceOrderNotes
                    ?.sort((a, b) => b.id - a.id)
                    .slice(0, 3)}
                  extraData={serviceOrderNotes}
                  keyExtractor={item => item.id}
                  initialNumToRender={serviceOrderNotes?.length}
                  renderItem={({item}) => (
                    <NotesItem
                      item={item}
                      params={route.params}
                      action={false}
                      // refresh={isFocused}
                      selectedNoteId={selectedNoteId2}
                      id={id}
                      when={handleDeletedNotePush}
                      isDetailsNotes={true}
                      handleDetailsSelectedNoteId={handleDetailsSelectedNoteId}
                      numberOfLinesTwo={true}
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
                      <Image
                        source={require('../../assets/Images/Chatbubbleimg.png')}
                        style={WoDetailsStyles.chatImg(iconSize)}
                      />
                    </TouchableOpacity>
                    <View>
                      <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                        {Strings.COMMUNICATION}
                      </Text>
                      {/* <TouchableOpacity
                        onPress={() =>
                          navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                            screen: Strings.COMMUNICATION,
                            params: {
                              ConArr: dataArr,
                              sono: sono,
                            },
                          })
                        }>
                        <Text style={WoDetailsStyles.OpenPageStyle}>
                          {Strings.OPENPAGE}
                        </Text>
                      </TouchableOpacity> */}
                    </View>
                    {/* <Icon
                      name={
                        !CommunicationsExpanded
                          ? Strings.ARROWUP
                          : Strings.CHEVRONDOWNOUTLINE
                      }
                      size={IconSizes.VERYSMALL}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconsViewchat}
                    /> */}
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
                      {/* <TouchableOpacity
                      onPress={() =>
                        navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                          screen: Strings.COMMUNICATION,
                          params: {
                            ConArr: dataArr,
                            sono: sono,
                          },
                        })
                      }>
                      <Image
                        source={require('../../assets/Images/ForwardArrow.png')}
                        style={WoDetailsStyles.forwardArrowView}
                      />
                    </TouchableOpacity> */}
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
          <View style={WoDetailsStyles.spacingView} />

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

          {/* <TagModal
            handlecolorModal={() => setColorModalVisible(!ColorModalVisible)}
            ColorModalVisible={ColorModalVisible}
          /> */}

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
              // wolisttype={true}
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
            props3={TechnicianModalVisible}
            technicianName={techName}
            techItem={WoTechinicians}
            selectedId={techId}
            woId={sono}
            deleteTechFormDetails={deleteTechFormDetails}
            // customerName={custName}
            // customerdesc={CustDesc}
            // custNo={CustNo}
            // Phone={custPhone}
            // latitude={latitude}
            // longitude={longitude}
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
    height: increaseIconSize(IconSizes.LARGE, iconSize),
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    marginLeft: 8,
    marginTop: 2,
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
    // marginTop: 2,
  }),
  callImage: iconSize => ({
    height: increaseIconSize(IconSizes.VERYSMALL, iconSize),
    width: increaseIconSize(IconSizes.VERYSMALL, iconSize),
    tintColor: 'black',
    marginRight: 10,
    marginTop: 1,
  }),
});
