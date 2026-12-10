import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Linking,
  StyleSheet,
  Pressable,
  RefreshControl,
} from 'react-native';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {
  NOTES,
  notesTagsTypes,
  PREFERENCES,
  getCountryCodeFromName,
  ContactDisplayFields,
  BOTTOM_TAB_NAVIGATION,
  WINDOWWIDTH,
} from '../../../utils/constants';
import {theme} from '../../../theme';

import AdditionalFields from '../../workorderdetails/AdditionalFields/AdditionalFields';
import db from '../../../sqlDatabase/SqliteMainDb';
import { useFontSize } from '../../../components/FontSizeContext';
import CreateContactModal from '../../workorder/workorder/createWo/CreateContactModal';
import { getContactList } from '../../../services/CreateWoService';
import WorkOrderSkeleton from '../../../components/organisms/WorkOrderSkeleton';
import { SubNavigation } from '../../../navigation/SubNavigation';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import { getCusttagDetails } from '../../../sqlDatabase/LocalDbComponents/DbTags';
import DeleteTagModal from '../../workorder/modals/tagdeletemodal/DeleteTagModal';
import AddMemoryBoardNote from '../../memoryBoard/AddMemoryBoardNote';
import { findByCustomerRcentViewExists } from '../../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import { useFocusEffect } from '@react-navigation/native';
import { findByCustomerId } from '../../../sqlDatabase/LocalDbComponents/NotesRepository';
import NotesItem from '../../workorderdetails/NotesItem';
import ColorModal from '../../workorderdetails/ColorModal';
import MemoryBoardModalPreview from '../../memoryBoard/MemoryBoardModalPreview';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { useUuid } from '../../../services/Uuid';
import { EventRegister } from 'react-native-event-listeners';
import AddEditNoteNewModal from '../../notes/AddEditNoteNewModal';
import { getSponsorCountry } from '../../../services/LocalStorage';
import { useWebSocket } from '../../WebSocket/WebSocketContext';
import { getDynamicPreferences } from '../../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
// (unused since the Add Tag pill moved to AddTagFace) import Icon from 'react-native-vector-icons/Ionicons';

import PersonsIcon from '../../../assets/Images/Persons.svg';
import ListIcon from '../../../assets/Images/list.svg';

import LocationIcon from '../../../assets/Images/location.svg';
import PhoneIcon from '../../../assets/Images/phone.svg';
import ChatIcon from '../../../assets/Images/chat.svg';
import MemoryBoardIcon from '../../../assets/Images/MemoryBoard.svg';
// import BlueMemoryBoardIcon from '../../../assets/Images/BlueMemoryBoard.svg';
// Themed: the SVG's blue vanished on a blue body.
import BlueMemoryBoardIcon from '../../../components/atoms/BlueMemoryBoardIcon';
import BlackIcon from '../../../assets/Images/EditPencil.svg';
import { MathTruncHandler, idVariants } from '../../../components/MathTruncHandler';
import parsePhoneNumberFromString, { isValidPhoneNumber } from 'libphonenumber-js';
import { toNationalDisplay } from '../../../utils/phoneFormat';
import { customer_test_ids } from '../../../utils/AutomationTestId';
import ContactDeleteModal from '../../workorderdetails/modals/ContactDeleteModal';
import { customerContactDelete, customerContactDeleteInLocalDb, syncCustomerContactsFromServer, syncCustomerRecordFromServer, syncCustomerTagsNotesFromServer } from '../../../services/CustomerService';
import ContactCard from '../../workorder/workorder/createWo/CustomCreateUIComponents/ContactCard';
import ShowMessageModal from '../../workflow/WorkFlowModals/ShowMessageModal';
import { isTablet } from 'react-native-device-info';
import DynamicTagRow from '../../../components/DynamicTagRow';
import { useLoginDetailsStore, useSubscribedPackagesStore } from '../../../store/globalStore';
import { moderateScale, scale } from '../../../utils/Responsive';
import AddIconSvg from '../../../assets/Images/AddIcon.svg';
import useCustInfoStore from './CustInfoStore';
import { getRolePermission } from '../../../utils/rolePermissions';
import EmptyListView from '../../../components/molecules/EmptyListView';
import useIsConnected from '../../../components/atoms/useIsConnected';
import {AddTagFace} from '../../../components/molecules/AddTagChip';
import {useNodeText} from '../../../Hooks/usePageNames';
import RecordLogsSection from '../../logs/RecordLogsSection';
import Walkthrough from '../../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughScroller, useWalkthroughTarget } from '../../../components/organisms/walkthrough/walkthroughRegistry';
import { CUST_INFO_TOUR_ID, CUST_INFO_WALKTHROUGH_STEPS } from './CustInfoWalkthrough';

const HeaderRightIcons = React.memo(({
  mapUrl,
  iconSizeValue,
  iconColor,
  subscribedPackages,
  isInMemoryBoard,
  setMemoryBoardPreview,
  setAddMemoryBoardModalVisible,
  navigateToCommuncation,
  onPhonePress,
  tourRef,
}) => {
  const handleMapPress = useCallback(() => {
    if (mapUrl) Linking.openURL(mapUrl);
  }, [mapUrl]);

  const handleChatPress = useCallback(() => {
    navigateToCommuncation();
  }, [navigateToCommuncation]);

  const handleMemoryToggle = useCallback(() => {
    setMemoryBoardPreview(prev => !prev);
  }, [setMemoryBoardPreview]);

  const handleAddMemory = useCallback(() => {
    setAddMemoryBoardModalVisible(true);
  }, [setAddMemoryBoardModalVisible]);

  return (
    <View ref={tourRef} collapsable={false} style={styles.rightContainer}>
      <View style={styles.iconRow}>
        <Pressable
          testID={customer_test_ids.customer_info_map_button}
          accessible={true}
          accessibilityLabel={customer_test_ids.customer_info_map_button}
          style={styles.iconBtn}
          onPress={handleMapPress}
          disabled={!mapUrl}>
          <LocationIcon width={iconSizeValue} height={iconSizeValue} style={{ color: iconColor }} />
        </Pressable>

        {subscribedPackages?.hasCommunications && (
          <Pressable
            testID={customer_test_ids.customer_info_phone_button}
            accessible={true}
            accessibilityLabel={customer_test_ids.customer_info_phone_button}
            style={styles.iconBtn}
            onPress={onPhonePress}>
            <PhoneIcon width={iconSizeValue} height={iconSizeValue} />
          </Pressable>
        )}

        {subscribedPackages?.hasCommunications && (
          <Pressable
            testID={customer_test_ids.customer_info_chat_button}
            accessible={true}
            accessibilityLabel={customer_test_ids.customer_info_chat_button}
            style={styles.iconBtn}
            onPress={handleChatPress}>
            <ChatIcon width={iconSizeValue} height={iconSizeValue} />
          </Pressable>
        )}

        <Pressable
          onPress={isInMemoryBoard ? handleMemoryToggle : handleAddMemory}
          testID={isInMemoryBoard ? customer_test_ids.customer_blue_memory_board : customer_test_ids.customer_memory_board}
          accessible={true}
          accessibilityLabel={isInMemoryBoard ? customer_test_ids.customer_blue_memory_board : customer_test_ids.customer_memory_board}
        >
          {isInMemoryBoard ? (
            <BlueMemoryBoardIcon
              width={iconSizeValue}
              height={iconSizeValue}
            />
          ) : (
            <MemoryBoardIcon
              width={iconSizeValue}
              height={iconSizeValue}
            />
          )}
        </Pressable>
      </View>
    </View>
  );
});

// tourActive: TopCustTabsNavigation sets it while Info is the open tab, so the
// page tour only runs there.
const CustInfo = ({ route, navigation, tourActive = false }) => {
  const canViewNameField = getRolePermission('customers.details.fields.name.view');
  const canViewAddressField = getRolePermission('customers.details.fields.address.view');
  const canViewEmailField = getRolePermission('customers.details.fields.email.view');
  const canViewTelephoneField = getRolePermission('customers.details.fields.telephone.view');
  const canViewContacts = getRolePermission('customers.details.contacts.view');
  const canCreateContact = getRolePermission('customers.details.contacts.create');
  const canEditContacts = getRolePermission('customers.details.contacts.edit');
  const canDeleteContacts = getRolePermission('customers.details.contacts.delete');
  // Sponsor's name for the contacts node (e.g. "Cust Parichayalu"), else "Contacts".
  const nt = useNodeText();
  const canViewNotes = getRolePermission('customers.details.notes.view');
  const canCreateNote = getRolePermission('customers.details.notes.create');
  const collapseStates = useCustInfoStore(state => state.collapseStates);
  const setAllCollapsesState = useCustInfoStore(state => state.setAllCollapsesState);
  const setCollapseState = useCustInfoStore(state => state.setCollapseState);
  const setAllCollapsesFalse = useCustInfoStore(state => state.setAllCollapsesFalse);

  const sono = route?.params?.wonum;
  const { getFlagForSocketRender } = useWebSocket();
  const { fontSize } = useFontSize();
  const [callingCode, setCallingCode] = React.useState('');
  const [phoneRegion, setPhoneRegion] = React.useState('US');
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [CommunicationsExpanded, setCommunicationsExpanded] =
    React.useState(false);
  const [TechniciansExpanded, setTechniciansExpanded] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const isConnected = useIsConnected();
  const [customerData, setCustomerData] = React.useState([]);
  const [customerNotesData, setCustomerNotesData] = React.useState([]);
  const [customerAdditionalFields, setcustomerAdditionalFields] =
    React.useState([]);
  const [createContactModal, setCreateContactModal] = React.useState(false);
  const [editContactModal, setEditContactModal] = React.useState(false);
  const [customerAllContactsList, setcustomerAllContactsList] =
    React.useState([]);
  const [custPrimaryContact, setCustPrimaryContact] = React.useState({});
  const [contactDeleteModal, setContactDeleteModal] = useState(false);
  const [contactDeleteItem, setContactDeleteItem] = useState({});
  const [serviceId, setServiceId] = React.useState('');
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [equipTags, setEquipTags] = React.useState([]);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
  const [TagFullName, SetTagFullName] = React.useState({});
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    useState(false);
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);
  const [selectedNoteId2, setSelectedNoteId2] = useState(null);
  const [memoryBoardNote, setmemoryBoardNote] = React.useState({});
  const [isNoteModalVisible, setNoteModalVisible] = React.useState(false);
  const [createCnctenable, setCreateCnctenable] = useState(false);
  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [editData, setEditData] = useState({});
  const [showHideFields, setShowHideFields] = React.useState([]);
  const uuid = useUuid();
  const [hasValidCoordinates, setHasValidCoordinates] = React.useState(false);
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [contactDelete, setContactDelete] = useState(false);
  const [tagsStartY, setTagsStartY] = React.useState(0);
  const [expanded, setExpanded] = React.useState(false);
  const [showDots, setShowDots] = React.useState(false);
  const orientation = HandleModeChange();

  // Page tour: section targets, plus the ScrollView so it can scroll them into view.
  const tourScrollRef = useRef(null);
  const tourScrollYRef = useRef(0);
  useWalkthroughScroller(CUST_INFO_TOUR_ID, tourScrollRef, tourScrollYRef);
  const infoTourRef = useWalkthroughTarget(CUST_INFO_TOUR_ID, 'info');
  const quickActionsTourRef = useWalkthroughTarget(CUST_INFO_TOUR_ID, 'quickActions');
  const tagsTourRef = useWalkthroughTarget(CUST_INFO_TOUR_ID, 'tags');
  const contactsTourRef = useWalkthroughTarget(CUST_INFO_TOUR_ID, 'contacts');
  const notesTourRef = useWalkthroughTarget(CUST_INFO_TOUR_ID, 'notes');
  const handleTourScroll = useCallback(e => {
    tourScrollYRef.current = e.nativeEvent.contentOffset.y;
  }, []);
 const scrollWidth =
    tagsStartY <= 100 - 1
      ? orientation !== 'LANDSCAPE'
        ? WINDOWWIDTH * 0.68
        : isTablet()
        ? WINDOWWIDTH * 1.4
        : WINDOWWIDTH * 1.6
      : orientation !== 'LANDSCAPE'
      ? WINDOWWIDTH
      : isTablet()
      ? WINDOWWIDTH * 1.6
      : WINDOWWIDTH * 1.9;

  const handleCustomerSelectedNoteId = (noteObj, isEdited, isSocket) => {
    const noteID = isSocket ? noteObj?.note_id : noteObj?.id;
    const targetObj = {
      work_order_id: noteObj?.workorder_id,
      reference_id: noteObj?.reference_id,
      reference_type: noteObj?.reference_type,
      uuid_id: noteObj?.uuid_id,
      created_date: noteObj?.created_date,
      title: noteObj?.title,
      modified_date: noteObj?.modified_date,
      modified_by: noteObj?.modified_by,
      transaction_id: noteObj?.transaction_id,
      created_by: noteObj?.created_by,
      note: noteObj?.note,
      type: noteObj?.type,
      note_id: noteID,
      userDetails: noteObj?.userDetails,
    };
    setSelectedNoteId2(noteID);
    if (isEdited) {
      const updatedNoteList = customerNotesData.map(note => {
        if (
          MathTruncHandler(note.note_id).toString() ===
          MathTruncHandler(noteID).toString()
        ) {
          return { ...note, note: noteObj?.note, modified_date: noteObj?.modified_date,created_date: noteObj?.created_date, userDetails: noteObj?.userDetails };
        } else {
          return note;
        }
      });
 
      setCustomerNotesData(updatedNoteList);
    } else {
      setCustomerNotesData(prevNotes => [targetObj, ...prevNotes]);
    }
  };
  const subscribedPackages = useSubscribedPackagesStore(state => state.subscribedPackages);
  const funExpand = item => {
    switch (item) {
      case Strings.WODETAILSDETAILS:
        setCollapseState('info', !collapseStates.info);
        break;
      case Strings.WODETAILSNOTES:
        setCollapseState('notes', !collapseStates.notes);
        break;
      case Strings.WODETAILSEQUIPMENTS:
        setCollapseState('equipments', !collapseStates.equipments);
        break;
      case Strings.WODETAILSCOMMUNICATIONS:
        setCommunicationsExpanded(!CommunicationsExpanded);
        break;
      case 'Additional Fields':
        setCollapseState('additionalFields', !collapseStates.additionalFields);
        break;
      case Strings.WODETAILSTECHNICIANS:
        setTechniciansExpanded(!TechniciansExpanded);
        break;

      default:
        break;
    }
  };

  const iconSizeValue = 24;

  const showCustomerDetailsHandle = React.useCallback(
    async () => {
      const toggleHeaderState = useCustInfoStore.getState().toggleHeaderState;
      toggleHeaderState();
    },
    [],
  );

  React.useEffect(() => {
    getSponsorCountry().then(sponsorCountry => {
      if (sponsorCountry?.callingCode) setCallingCode(sponsorCountry.callingCode);
      setPhoneRegion(getCountryCodeFromName(sponsorCountry?.country));
    });
  }, []);

  React.useEffect(() => {
    setAllCollapsesFalse();
  }, [route?.params?.custItem, setAllCollapsesFalse]);

  React.useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'EXPANDED_ALL_CUSTOMERS',
      newStatus => {
        showCustomerDetailsHandle(newStatus);
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [showCustomerDetailsHandle]);

  const getCustomerInfo = React.useCallback(async (showLoader = true) => {
    if (showLoader) {
      setLoading(true);
    }
    const customerData = [];
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM customer WHERE customer_id=?',
        [Number(route?.params?.custItem)],
        async (_, results) => {
          if (results.rows.length > 0) {
            for (let i = 0; i < results.rows.length; i++) {
              customerData.push(results.rows.item(i));
            }

            getMemoryInfo(customerData);

            setLoading(false);

            setCustomerData(customerData);

            const customerNotesRes = await findByCustomerId(
              Number(route?.params?.custItem),
              notesTagsTypes.customer,
            );
            setCustomerNotesData(customerNotesRes);
          } else {
            /* empty */
          }
        },
        (_, _error) => { },
      );
    });

    try {
      const res = await getContactList(Number(route?.params?.custItem));
      const updatedContacts = await fetchFormattedPhone(res);
      setCustPrimaryContact(updatedContacts?.find(i => i?.contact_id == customerData[0]?.contact_id));
      setcustomerAllContactsList(updatedContacts?.filter((contact => contact?.contact_id != customerData[0]?.contact_id)));
    } catch (error) { }

    const customerNotesRes = await findByCustomerId(
      Number(route?.params?.custItem),
      notesTagsTypes.customer,
    );
    setCustomerNotesData(customerNotesRes);

    const TagsList = await getCusttagDetails(Number(route?.params?.custItem));
    const renameTagArr = TagsList?.map(item => ({
      color: item?.color,
      equipment_id: item?.equipment_id,
      id: item?.tag_id,
      name: item?.tag_data,
      work_order_id: item?.work_order_id,
      workflow_id: item?.workflow_id,
      workorder_workflow: item?.workorder_workflow_id || 0,
    }));
    setEquipTags(renameTagArr);
  }, [route?.params?.custItem]);

const fetchFormattedPhone = async (contactList) => {
  try {
    const sponsorCountry = await getSponsorCountry();

    const updatedContacts = await Promise.all(
      contactList.map(async (item) => {
      if (!item) return item;

      try {
        const parsedNumber = parsePhoneNumberFromString(
          item?.telephone,
          getCountryCodeFromName(sponsorCountry?.country) || 'US'
        );

        const formattedPhone =
          parsedNumber && isValidPhoneNumber(parsedNumber.number)
            ? toNationalDisplay(parsedNumber)
            : item?.telephone;

        return { ...item, telephone: formattedPhone };
        } catch {
          return item;
        }
      })
    );

    return updatedContacts;
  } catch {
    return [];
  }
};

  const getMemoryInfo = customerData => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM recent_view where reference_type=? and reference_id=?',
        [notesTagsTypes.customer, Number(customerData[0].customer_id)],
        async (_, results) => {
          if (results.rows.length > 0) {
            const memoryNoteData = [];
            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteData.push(results.rows.item(i));
            }

            const combinedData = memoryNoteData.map(item => {
              return { ...item, ...customerData[0] };
            });

            const addedData = { ...combinedData[0], type: 'CUSTOMER' };

            setmemoryBoardNote(addedData);
          } else {
            /* empty */
          }
        },
        (_, _error) => { },
      );
    });
  };

  const removeItem = () => {
    setmemoryBoardNote(prevNotes => {
      return prevNotes;
    });
    setIsInMemoryBoard(false);
  };
  const checkMemoryBoard = React.useCallback(async () => {
    const create_contact = useLoginDetailsStore.getState()?.create_contact;;
    setCreateCnctenable(create_contact);

    const flag = await findByCustomerRcentViewExists(
      10,
      route?.params?.custItem,
      notesTagsTypes.customer,
    );

    setIsInMemoryBoard(flag);
  }, [route?.params?.custItem]);

  React.useEffect(() => {
    checkMemoryBoard();
  }, [checkMemoryBoard]);

  const toggleModal = () => {
    setNoteModalVisible(!isNoteModalVisible);
  };

  // Downloads contacts, tags, notes and memory board for this customer into SQLite.
  // Resolves true when at least one download brought data back.
  const syncCustomerFromServer = React.useCallback(async () => {
    const custId = MathTruncHandler(route?.params?.custItem);
    const results = await Promise.allSettled([
      syncCustomerContactsFromServer(custId),
      syncCustomerTagsNotesFromServer(custId, { removeMissing: true }),
    ]);
    return results.some(result => result.status === 'fulfilled' && result.value);
  }, [route?.params?.custItem]);

  useFocusEffect(
    React.useCallback(() => {
      const loadData = () => {
        try {
          Promise.all([getCustomerInfo()]);
        } catch (error) { }
      };
      loadData();
    }, [getCustomerInfo]),
  );

  const handlePullToRefresh = React.useCallback(async () => {
    if (!isConnected) {
      return;
    }
    setRefreshing(true);
    try {
      // The customer record is only re-downloaded on pull to refresh, not on focus.
      await Promise.allSettled([
        syncCustomerRecordFromServer(MathTruncHandler(route?.params?.custItem)),
        syncCustomerFromServer(),
      ]);
      await getCustomerInfo(false);
      await checkMemoryBoard();
    } catch (error) {
      console.error('CustInfo pull to refresh error:', error);
    } finally {
      setRefreshing(false);
    }
  }, [isConnected, route?.params?.custItem, syncCustomerFromServer, getCustomerInfo, checkMemoryBoard]);

  React.useEffect(() => {
    const { fetchFlag, workOrderData } = getFlagForSocketRender();

    setSocketNote(fetchFlag, workOrderData);
  }, [getFlagForSocketRender, setSocketNote]);

  const setSocketNote = React.useCallback(
    async (_fetchFlag, workOrderData) => {
      const custId = String(route?.params?.custItem);
      const socketRecords = Array.isArray(workOrderData) ? workOrderData.flat() : [workOrderData];
      const touchesThisCustomer = socketRecords.some(record =>
        (record?.objects || []).some(obj =>
          record?.tableName === 'tag'
            ? obj?.reference_type == notesTagsTypes.customer && String(obj?.reference_id) === custId
            : ['contact', 'customer'].includes(record?.tableName) && String(obj?.customer_id) === custId,
        ),
      );
      if (touchesThisCustomer) {
        getCustomerInfo(false);
      }
      // A memory board note added or removed for this customer on another device:
      // re-check the header icon, and reload the row so the preview shows the new note.
      // A DELETE may carry only recent_view_id, so any recent_view delete re-checks.
      const memoryBoardRecords = socketRecords.filter(record => record?.tableName === 'recent_view');
      const memoryBoardDeleted = memoryBoardRecords.some(record => record?.operation === 'DELETE');
      const memoryBoardSaved = memoryBoardRecords.some(
        record =>
          record?.operation !== 'DELETE' &&
          (record?.objects || []).some(
            obj =>
              Number(obj?.reference_type) === notesTagsTypes.customer &&
              idVariants(obj?.reference_id)[0] === idVariants(custId)[0],
          ),
      );
      if (memoryBoardSaved || memoryBoardDeleted) {
        checkMemoryBoard();
      }
      if (memoryBoardSaved && !touchesThisCustomer) {
        getCustomerInfo(false);
      }
      if (Array.isArray(workOrderData) && workOrderData.length > 0) {
        const [firstEntry] = workOrderData;
        if (
          firstEntry?.operation === 'INSERT' &&
          firstEntry?.tableName === 'note' 
          && firstEntry?.objects[0]?.reference_type === notesTagsTypes.customer
        ) {
          handleCustomerSelectedNoteId(firstEntry?.objects[0], false, true);
        } else if (
          firstEntry?.operation === 'UPDATE' &&
          firstEntry?.tableName === 'note' && firstEntry?.objects[0]?.reference_type === notesTagsTypes.customer
        ) {
          handleCustomerSelectedNoteId(firstEntry?.objects[0], true, true);
        }
      } else if (typeof workOrderData === 'object' && workOrderData !== null) {
        if (
          workOrderData?.objects?.length > 0 &&
          workOrderData?.operation === 'DELETE' &&
          workOrderData?.tableName === 'note'
        ) {
          handleDeletedCustomerNotePush(
            workOrderData?.objects[0]?.note_id.toString(),
          );
        }
      }
    },
    [handleCustomerSelectedNoteId, getCustomerInfo, checkMemoryBoard, route?.params?.custItem],
  );

  const setNewContact = item => {
    setcustomerAllContactsList(contactList => {
      const contactExists = contactList.some(
        contact => contact.contact_id === item.contact_id,
      );

      if (contactExists) {
        return contactList.map(contact =>
          contact.contact_id === item.contact_id ? item : contact,
        );
      } else {
        return [item, ...contactList];
      }
    });
    getCustomerInfo();
  };

  const handleNewTagPush = tag => {
    setEquipTags(prevTags => [...prevTags, tag]);
    setServiceId('');
  };

  const tagUpdated = value => {
    const tagId = value?.id ? value?.id : value?.tag_id;
    const updateTagArr = equipTags.filter(it => it.id !== tagId);
    setEquipTags(updateTagArr);
  };

  const handleClearAction = () => {
    setServiceId('');
  };

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

  const handlerClick = tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
  };

  const handleDeletedCustomerNotePush = deletedNoteId => {
    setCustomerNotesData(prevNotes => {
      const updatedNotes = prevNotes.filter(
        note =>
          MathTruncHandler(note.note_id).toString() !==
          MathTruncHandler(deletedNoteId).toString(),
      );

      return updatedNotes;
    });
  };

  const handleEditDetails = data => {
    setEditData(data);
  };

  const getAdditionalFieldsFun = React.useCallback(async () => {
    const res = await getDynamicPreferences(PREFERENCES.Customer);
    const parsed = JSON.parse(res[0].customer_preferences);
    const originalFields = parsed.filter(item => !item?.additional);
    setShowHideFields(originalFields);
    const additional_fields = parsed?.filter(item => item?.additional);
    const filteredAndUpdatedFields = additional_fields
      ?.filter(
        item => Object.keys(customerData[0]).includes(item?.master_field),
        // &&
        //   customerData[0]?.[item.master_field]?.toString().trim() !== '',
      )
      .map(item => ({
        ...item,
        value: customerData[0]?.[item.master_field] ?? '',
      }));

    setcustomerAdditionalFields(filteredAndUpdatedFields);
  }, [customerData]);

  React.useEffect(() => {
    getAdditionalFieldsFun();
  }, [customerData]);

  const isNameVisible = canViewNameField && showHideFields?.some(
    i => i?.master_field === 'name' && i?.view,
  );

  const isAddressVisible = canViewAddressField && showHideFields?.some(
    i => i?.master_field === 'address' && i?.view,
  );

  const isCountryVisible = canViewAddressField && showHideFields?.some(
    i => i?.master_field === 'country' && i?.view,
  );

  const isZipCodeVisible = canViewAddressField && showHideFields?.some(
    i => i?.master_field === 'zip_code' && i?.view,
  );

  const isEmailVisible = canViewEmailField && showHideFields?.some(
    i => i?.master_field === 'email' && i?.view,
  );

  const isPhoneVisible = canViewTelephoneField && showHideFields?.some(
    i => i?.master_field === 'telephone' && i?.view,
  );

  const isContactVisible = canViewContacts && showHideFields?.some(
    i => i?.master_field === 'contact_id' && i?.view,
  );

  const getAddress = (item) => {

        return `${isAddressVisible && item?.state?.trim() && item?.state +", "}${isAddressVisible && item?.city?.trim() !== '' && item?.city + ", " }${isZipCodeVisible && item?.zip_code !== '' && item.zip_code + ', '}${isCountryVisible && item?.country?.trim() && item.country}`

  }

  React.useEffect(() => {
    const checkCoordinates = () => {
      const isValid =
        customerData[0]?.latitude &&
        customerData[0]?.longitude &&
        customerData[0]?.latitude !== '0.0000' &&
        customerData[0]?.longitude !== '0.0000' &&
        customerData[0]?.latitude !== '0.0' &&
        customerData[0]?.longitude !== '0.0';
      setHasValidCoordinates(isValid);
    };

    checkCoordinates();
  }, [customerData[0]]);

  const info = customerData[0];
  const fullAddress = [
    info?.address,
    info?.address_2,
    info?.address?.city,
    info?.address?.state,
    info?.address?.zip_code,
    info?.address?.country,
  ]
    .filter(Boolean)
    .join(", ");
  
  
      const mapUrl = hasValidCoordinates
    ? `https://www.google.com/maps?q=${info?.latitude},${info?.longitude}`
    : fullAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`
    : null;
  
    const iconColor = mapUrl ? Colors.black : '#f0eeed';

  const RenderContactItem = ({ item, size, primaryContact }) => {
    return (
      <View key={item?.contact_id}>
      <ContactCard
        item={item}
        size={size}
        onPressEdit={() => handleContactEdit(item)}
        onLongPressDelete={() => itemToBeDeleted(item, primaryContact)}
        navigation={navigation}
        disabled={false}
      />
      </View>
    );
  };

  const handleContactEdit = (item) => {
    if (!canEditContacts) return;
    setEditContactModal(!editContactModal);
    handleEditDetails(item);
  };

  const itemToBeDeleted = (item,primaryContact) => {
    if (!canDeleteContacts) return;
    setContactDeleteItem({
      item: item,
      isPrimary: primaryContact,
    })
    openContactDeleteModal();
  };

  const openContactDeleteModal = () => {
    setContactDeleteModal(true);
  }

  const closeContactDeleteModal = () => {
    setContactDeleteModal(false);
    setContactDeleteItem({});
  }

  const handleDeleteCustomerContact = async () => {
    if (!canDeleteContacts) return;
    setContactDelete(true);
    const deleteResponse = await customerContactDelete(
      contactDeleteItem?.item?.customer_id,
      contactDeleteItem?.item?.contact_id,
    );
    if (!deleteResponse?.success){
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
    if(contactDeleteItem?.isPrimary){
      setCustPrimaryContact({});
    }else{
     setcustomerAllContactsList(prev=>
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

  const handleCustPrimaryContact = async (item) => {
    setCustPrimaryContact(item || {});
  }

  const navigateToCustomerContacts = () => {
    SubNavigation({
      to: 'CustomerContacts',
      navigation: navigation,
      customerIdforContact: route?.params?.custItem,
      params: {
        handleCustPrimaryContact,
        customerIdforContact: route?.params?.custItem,
        screen: 'custInfo'
      },
    });
  };
 const phoneLink = (telephone) => {
    if (typeof telephone !== 'string' || !telephone.trim()) return;
    const parsed = parsePhoneNumberFromString(telephone, phoneRegion);
    if (parsed?.isValid()) {
      // E.164 already carries the country code — prefixing again would dial
      // numbers like +1 +1 631...
      Linking.openURL(`tel:${parsed.number}`);
      return;
    }
    const cleaned = telephone.replace(/\D/g, '');
    const prefix = callingCode ? `+${callingCode}` : '';
    Linking.openURL(`tel:${prefix}${cleaned}`);
};
const navigateToCommuncation = useCallback(() => {
    navigation.navigate(BOTTOM_TAB_NAVIGATION, {
      screen: Strings.COMMUNICATION,
      params: {
        ConArr: [],
        sono: sono,
      },
    });
  }, [navigation, sono]);

  const onPhonePress = useCallback(() => {
    phoneLink(customerData?.[0]?.telephone);
  }, [customerData]);

  const handleTagPress = () => {
    setColorModalVisible(true);
    setServiceId(route?.params?.wonum);
  };

    const addTagButton = (
      <Pressable
        testID={customer_test_ids.customer_tag_add_button}
        accessible={true}
        accessibilityLabel={customer_test_ids.customer_tag_add_button}
        onPress={handleTagPress}
      >
        {/* AddTagFace doesn't forward a ref, so the tour target wraps it and hugs the pill. */}
        <View ref={tagsTourRef} collapsable={false} style={styles.addTagTourTarget}>
          <AddTagFace style={styles.addTagView} textStyle={styles.tagText(fontSize)} />
        </View>
      </Pressable>
    );

  const formatPhoneNumber = (phone) => {
    if (typeof phone !== 'string' || !phone.trim()) return phone ?? '';

    // Same formatter the contact cards use, so both read the same on screen.
    // An unparseable number is shown exactly as stored rather than forced
    // into a shape it doesn't have.
    const parsed = parsePhoneNumberFromString(phone, phoneRegion);
    if (!parsed?.isValid()) return phone;

    return parsed.country && parsed.country !== phoneRegion
      ? parsed.formatInternational()
      : toNationalDisplay(parsed);
  };

  const renderCustomerDetails = (item) => {
    if (!item) return null;
    const {
      name,
      telephone,
      email,
      address,
    } = item;

    return (
      <View>
        {/* Header Row */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            width: '100%',
            paddingVertical:scale(1),
          }}
        >
          {isNameVisible && name?.trim() !== '' && (
            <View style={{ width: '100%'}}>
              <Text style={styles.addressView(fontSize)}>
                {name}
              </Text>
            </View>
          )}

          {/* <Pressable
            testID={CustomerTestIds.custTagAddButton}
            onPress={handleTagPress}
          >
            <View style={WoDetailsStyles.DetailsRighttagView}>
              <Text style={WoDetailsStyles.DetailsRightTagTxt(fontSize)}>
                Tag
              </Text>
              <EditPlusIcon
                width={theme.iconSize.px15}
                height={theme.iconSize.px15}
                style={{ color: 'black', marginLeft: 3 }}
              />
            </View>
          </Pressable> */}
        </View>

        {/* Phone */}
        {isPhoneVisible && name && !!telephone?.trim() && (
          <Text style={styles.addressView(fontSize)}>
            {formatPhoneNumber(telephone)}
          </Text>
        )}

        {/* Email */}
        {isEmailVisible && name?.trim() && email?.trim() !== '' && (
          <View>
            <Text style={styles.addressView(fontSize)}>
              {email}
            </Text>
          </View>
        )}

        {/* Address */}
        {isAddressVisible && name && address?.trim() !== '' && (
          <Text style={styles.addressView(fontSize)}>
            {`${address}, ${[item?.city, item?.state?.trim(), item?.zip_code, item?.country].filter(Boolean).join(', ')}`}
          </Text>
        )}

        {/* Full Address */}
        {/* <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <Text style={styles.addressView(fontSize)}>
            {getAddress(item)}
          </Text>
        </View> */}

          <DynamicTagRow
            tags={equipTags}
            expanded={expanded}
            setExpanded={setExpanded}
            showDots={showDots}
            setShowDots={setShowDots}
            scrollWidth={scrollWidth}
            iconStyle={Workorderstyles.iconHorizontal}
            onLongPressTag={handlerLongClick}
            leadingComponent={addTagButton}
          />
      </View>
    );
  };

  const handleCustomerNotesPress = () => {
  SubNavigation({
    to: NOTES,
    params: {
      sono: route?.params?.wonum,
      jobStatus: route?.params?.status
        ? route?.params?.status
        : route?.params?.status,
      custNo: route?.params?.custItem,
      interface_number: customerData[0]?.interface_number || '',
      customerName: route?.params?.custItem?.Customer?.name
        ? route?.params?.custItem?.Customer?.name
        : route?.params?.custName,
      action: Strings.WORKORDERNOTE,
      navFalsey: true,
      custnotes: true,
      isCustomerNotes: true,
      on_Press: Strings.CUSTNOTES,
    },
    navigation: navigation,
  });
};

  const additionalContacts = customerAllContactsList
    ?.filter(item => ContactDisplayFields.some(key => item?.[key]?.trim()))
    .slice(0, 3);

  return (
    <>
    <ScrollView
      // style={WoDetailsStyles.mainView}
      ref={tourScrollRef}
      onScroll={handleTourScroll}
      scrollEventThrottle={16}
      contentContainerStyle={{ paddingBottom: 60 }}
      keyboardShouldPersistTaps="always"
      testID={customer_test_ids.customer_info_refresh}
      accessibilityLabel={customer_test_ids.customer_info_refresh}
      refreshControl={
        isConnected ? (
          <RefreshControl refreshing={refreshing} onRefresh={handlePullToRefresh} />
        ) : undefined
      }
    >
      <View>
      {loading ? (
        <WorkOrderSkeleton scrollEnabled={false} />
      ) : (
        <View style={{ paddingHorizontal: scale(4) }}>

          {/* ================= INFO SECTION ================= */}
          <View ref={infoTourRef} collapsable={false}>
            <Pressable
            testID={customer_test_ids.customer_info_section_toggle}
            accessible={true}
            accessibilityLabel={customer_test_ids.customer_info_section_toggle}
            onPress={() => setCollapseState('info', !collapseStates.info)}
            style={styles.touchWrapper}>
              <View style={styles.headerRow}>
                {/* //Icon */}
                <View style={styles.leftHeader}>
                  <ListIcon width={iconSizeValue} height={iconSizeValue} />
                  <Text style={styles.headerInfoCustomerStyle(fontSize,)}>Info</Text>
                </View>

                <HeaderRightIcons
                  mapUrl={mapUrl}
                  iconSizeValue={iconSizeValue}
                  iconColor={iconColor}
                  subscribedPackages={subscribedPackages}
                  onPhonePress={onPhonePress}
                  isInMemoryBoard={isInMemoryBoard}
                  setMemoryBoardPreview={setMemoryBoardPreview}
                  setAddMemoryBoardModalVisible={setAddMemoryBoardModalVisible}
                  navigateToCommuncation={navigateToCommuncation}
                  tourRef={quickActionsTourRef}
                />
              </View>
            </Pressable>

            {!collapseStates.info && (
              <>
                <View style={{paddingHorizontal:scale(4)}}>
                  {customerData?.map((item, index) => (
                    <View key={index}  style={styles.touchWrapper}>
                      {renderCustomerDetails(item)}
                    </View>
                  ))}
                </View>

              </>
            )}
          </View>

          {/* ================= CONTACTS ================= */}
          {isContactVisible && (
            <View ref={contactsTourRef} collapsable={false} style={{marginTop:scale(2)}}>
              <Pressable 
              onPress={() => setCollapseState('contacts', !collapseStates.contacts)}
                testID={customer_test_ids.customer_contact_list}
                accessible={true}
                accessibilityLabel={customer_test_ids.customer_contact_list}
              style={styles.touchWrapper}>
                <View style={styles.headerRow}>

                  <Pressable
                    onPress={navigateToCustomerContacts}
                    testID={customer_test_ids.customer_contact_header_navigate}
                    accessible={true}
                    accessibilityLabel={customer_test_ids.customer_contact_header_navigate}
                    style={styles.leftHeader}>
                    <PersonsIcon width={iconSizeValue} height={iconSizeValue} />
                    <Text style={styles.headerInfoCustomerStyle(fontSize,)}>{nt('customers.details.contacts', 'Contacts')}</Text>
                  </Pressable>

                      {createCnctenable && canCreateContact && (
                        <Pressable onPress={navigateToCustomerContacts}
                        hitSlop={styles.hitSlopRight}
                        testID={customer_test_ids.customer_contact_add}
                         accessible={true}
                        accessibilityLabel={customer_test_ids.customer_contact_add}
                        >

                          <AddIconSvg
                            width={iconSizeValue}
                            height={iconSizeValue}
                          />

                        </Pressable>
                      )}
                </View>
              </Pressable>

              {!collapseStates.contacts && (
                <>
                  {/* Primary */}
                  <Text style={styles.subHeader(fontSize)}>Primary Contact</Text>

                  {custPrimaryContact &&
                    Object.keys(custPrimaryContact).length > 0 &&
                    ContactDisplayFields.some(key =>
                      custPrimaryContact?.[key]?.trim(),
                    ) ? (
                    <View>
                      <ContactCard
                        item={custPrimaryContact}
                        size={{ avatar: 30, icon: 22 }}
                        onPressEdit={() =>
                          handleContactEdit(custPrimaryContact)
                        }
                        onLongPressDelete={() =>
                          itemToBeDeleted(custPrimaryContact, true)
                        }
                        navigation={navigation}
                        disabled={false}
                      />
                    </View>
                  ) : (
                    <EmptyListView message={Strings.NO_PRIMARY_CONTACT} />
                  )}

                  {/* Additional */}
                  <Text style={styles.subHeader(fontSize)}>
                    Additional Contacts ({customerAllContactsList?.length})
                  </Text>

                  {/* Plain map, not a FlatList: this sits inside the screen's
                      ScrollView, and nesting a VirtualizedList there warns. */}
                  {additionalContacts?.length > 0 ? (
                    additionalContacts.map(item =>
                      RenderContactItem({
                        item,
                        size: { avatar: 30, icon: 22 },
                        primaryContact: false,
                      }),
                    )
                  ) : (
                    <EmptyListView message={Strings.NO_CONTACTS_FOUND} />
                  )}
                </>
              )}
            </View>
          )}

          <AdditionalFields
            additionalFieldsRes={customerAdditionalFields}
            custDetails={true}
          />

          {/* ================= NOTES ================= */}
          {canViewNotes && (
          <View ref={notesTourRef} collapsable={false}>
            <Pressable
            testID={customer_test_ids.customer_notes_section_toggle}
            accessible={true}
            accessibilityLabel={customer_test_ids.customer_notes_section_toggle}
            onPress={() => setCollapseState('notes', !collapseStates.notes)}
             style={styles.touchWrapper}>
                  <View style={styles.headerRow}>
                    <View style={styles.leftHeader}>
                      <Pressable
                        testID={customer_test_ids.customer_notes_list}
                        accessible={true}
                        accessibilityLabel={customer_test_ids.customer_notes_list}
                        onPress={handleCustomerNotesPress}>
                        <BlackIcon width={iconSizeValue} height={iconSizeValue} />
                      </Pressable>
                      <Text style={styles.headerInfoCustomerStyle(fontSize,)}>Notes ({customerNotesData?.length})</Text>
                    </View>

                    {canCreateNote && (
                      <Pressable
                        onPress={() => setNoteModalVisible(true)}
                        testID={customer_test_ids.customer_notes_add}
                        accessible={true}
                        accessibilityLabel={customer_test_ids.customer_notes_add}
                        hitSlop={styles.hitSlopRight}>
                        <AddIconSvg width={iconSizeValue} height={iconSizeValue} />
                      </Pressable>
                    )}
                  </View>
            </Pressable>

            {!collapseStates.notes &&
              [...(customerNotesData || [])]
                .sort(
                  (a, b) =>
                    MathTruncHandler(b.note_id) - MathTruncHandler(a.note_id),
                )
                .map(item => (
                  <NotesItem
                    key={MathTruncHandler(item.note_id)}
                    item={item}
                    params={route.params}
                    action={false}
                    isEdited={true}
                    when={item => handleDeletedCustomerNotePush(item)}
                    isCustomerName
                    isCustomerNotes
                    sono={route?.params?.wonum}
                    custNo={route?.params?.custItem}
                    customerName={route?.params?.custName}
                    handleCustomerSelectedNoteId={
                      handleCustomerSelectedNoteId
                    }
                    noteIdUrl={route?.params?.custItem}
                  />
                ))}
          </View>
          )}

          {/* ================= LOGS ================= */}
          {/* This customer's latest 5 changes; the header arrow opens All Logs
              when there are more. Opens / closes with Expand / Collapse all. */}
          <RecordLogsSection
            recordType="customer"
            recordId={route?.params?.custItem}
            maxItems={5}
            variant="customer"
            collapsed={collapseStates.logs}
            onToggleCollapsed={() => setCollapseState('logs', !collapseStates.logs)}
          />
          {/* ================= EXTRA SPACE ================= */}

            <DeleteTagModal
              handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
              handleDeleteTagCloseModal={DeleteTagModalVisible}
              navigation={navigation}
              tagname={DeleteTag}
              tagupdate={value => tagUpdated(value)}
            />

            {(createContactModal || editContactModal) && <CreateContactModal
              handleModalContact={() => {
                setCreateContactModal(false);
                setEditContactModal(false);
              }}
              handleModal={createContactModal || editContactModal}
              cidNo={route?.params?.custItem}
              setNewContact={setNewContact}
              editContactModal={editContactModal}
              editData={editData}
              navigation={navigation}
              isCustomerFlow={true}
            />}

            <ColorModal
              handlecolorModal={() => setColorModalVisible(false)}
              handleCloseModal={ColorModalVisible}
              navigation={navigation}
              serviceId={serviceId}
              equipmentId={route?.params?.equipmentId}
              workflowId={0}
              custNo={route?.params?.custItem}
              onNewTagPush={handleNewTagPush}
              handleClearAction={handleClearAction}
              customertag={true}
              uuid={uuid}
              referenceType={notesTagsTypes.customer}
            />

            <AddMemoryBoardNote
              ModalVisible={() => {
                setAddMemoryBoardModalVisible(false);
                getCustomerInfo();
              }}
              handleModal={AddMemoryBoardModalVisible}
              navigation={navigation}
              mBoardProps={{
                sono: route?.params?.custItem,
                workordno: route?.params?.wonum,
                assignmentId: route?.params?.assignmentId,
              }}
              customer={true}
              setIsInMemoryBoardState={() => setIsInMemoryBoard(true)}
            />
            {isNoteModalVisible && (<AddEditNoteNewModal
              NoteModalVisible={isNoteModalVisible}
              handleNoteModal={toggleModal}
              sono={0}
              interfacenumber={route?.params?.interfacenumber}
              custNo={route?.params?.custItem}
              customerName={route?.params?.custName}
              action={Strings.WORKORDERNOTE}
              flag={true}
              isCustomerNotes={true}
              isWorkflowsAdd={true}
              isCustNote={true}
              newFigmaScreens={true}
              isdetailsDel={true}
              handleCustomerSelectedNoteId={handleCustomerSelectedNoteId}
              noteIdForUrl={route?.params?.custItem}
            />)}

            {Object.keys(memoryBoardNote).length > 0 && (
              <MemoryBoardModalPreview
                ModalVisible={() => setMemoryBoardPreview(false)}
                handleModal={MemoryBoardPreview}
                navigation={navigation}
                preview={memoryBoardNote}
                custtype={true}
                removeItem={removeItem}
                mBoardProps={{
                  sono: route?.params?.sono,
                  custNo: route?.params?.custItem,
                  wonumb: route?.params?.wonum,
                  assignmentId: route?.params?.assignmentId,
                }}
                setIsInMemoryBoardState={() => setIsInMemoryBoard(false)}
              />
            )}
              {contactDeleteModal && (<ContactDeleteModal
                isDeleteModal={contactDeleteModal}
                closeModal={closeContactDeleteModal}
                handleDeleteItem={handleDeleteCustomerContact}
                deleteText={'Are you sure you want to delete the contact?'}
                deleteProgress={contactDelete}
                deleteButtonText={Strings.DELETE}
                deleteProgressButtonText={Strings.DELETING}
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
        <View style={{ marginBottom: 50 }}></View>
      </View>
    </ScrollView>
    <Walkthrough
      tourId={CUST_INFO_TOUR_ID}
      steps={CUST_INFO_WALKTHROUGH_STEPS}
      ready={!loading && customerData.length > 0}
      enabled={tourActive}
    />
    </>
  );
};

export default CustInfo;

const styles = StyleSheet.create({
  addressView: fontSize => ({
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    color: Colors.black2,
    // Full width: the 90% (inside another 90% for the email) wrapped long
    // emails and addresses early at a large text size, leaving the right of
    // the section empty.
    paddingVertical: scale(1),
  }),
  headerInfoCustomerStyle: fontSize => ({
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.lg,
    color: Colors.shadow,
     paddingHorizontal: scale(2),
    flexShrink: 1,
  }),
  touchWrapper: {
    paddingVertical:scale(2),
  },
rightContainer: {
  flexDirection: 'row',
  justifyContent: 'flex-end',
  // paddingHorizontal: scale(10),
},

iconRow: {
  flexDirection: 'row',
  alignItems: 'center',
},

iconBtn: {
  marginRight: scale(14),
},

  hitSlopRight: {
    top: 10,
    bottom: 10,
    left: 10,
    right: 10,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  leftHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  subHeader: fontSize => ({
    color: '#222',
    fontWeight: '500',
    fontSize: theme.fontSize.base,
  }),
  addTagView: {
  flexDirection: 'row',
  alignItems: 'center',
  alignSelf: 'flex-start',
  borderRadius: scale(20),
  backgroundColor: Colors.TXTINPT,
  padding:scale(2)
  },
  addTagTourTarget: {
  alignSelf: 'flex-start',
  },
  tagText: (fontSize) => ({
  color: 'black',
  fontSize: theme.fontSize.sm,
  fontFamily: theme.fontFamily.regular,
  textAlign: 'center',
  marginLeft: 4,
}),
});
