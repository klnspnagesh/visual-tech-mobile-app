import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Linking,
  StyleSheet,
  FlatList,
  Pressable,
  Dimensions,
} from 'react-native';
import { WoDetailsStyles } from './CustInfoStyles';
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
import {
  IconSizes,
  FontsFamily,
  FlexProps,
  increaseIconSize,
  increaseFontSize,
  FontsValues,
  paddingValues,
} from '../../../utils/Values';

import AdditionalFields from '../../workorderdetails/AdditionalFields/AdditionalFields';
import db from '../../../sqlDatabase/SqliteMainDb';
import { useFontSize } from '../../../components/FontSizeContext';
import CreateContactModal from '../../workorder/workorder/createWo/CreateContactModal';
import { getContactList } from '../../../services/CreateWoService';
import WorkOrderSkeleton from '../../../components/organisms/WorkOrderSkeleton';
import { SubNavigation } from '../../../navigation/SubNavigation';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import TagItems from '../../workorder/workorder/tags/TagItems';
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
import { getSponsorCountry, getUserFromStorageAsync } from '../../../services/LocalStorage';
import { useWebSocket } from '../../WebSocket/WebSocketContext';
import { getDynamicPreferences } from '../../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';

import PersonsIcon from '../../../assets/Images/Persons.svg';
import ListIcon from '../../../assets/Images/list.svg';

import LocationIcon from '../../../assets/Images/location.svg';
import PhoneIcon from '../../../assets/Images/phone.svg';
import ChatIcon from '../../../assets/Images/chat.svg';
import MemoryBoardIcon from '../../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../../assets/Images/BlueMemoryBoard.svg';
import BlackIcon from '../../../assets/Images/EditPencil.svg';
import EditPlusIcon from '../../../assets/Images/EditPlus.svg';
import AddIcon from '../../../assets/Images/plus.svg';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import parsePhoneNumberFromString, { isValidPhoneNumber } from 'libphonenumber-js';
import { CustomerTestIds } from '../../../utils/AutomationTestId';
import ContactDeleteModal from '../../workorderdetails/modals/ContactDeleteModal';
import { customerContactDelete, customerContactDeleteInLocalDb } from '../../../services/CustomerService';
import ContactCard from '../../workorder/workorder/createWo/CustomCreateUIComponents/ContactCard';
import ShowMessageModal from '../../workflow/WorkFlowModals/ShowMessageModal';
import { UseAppContext } from '../../AppContextLogin/LoginAppContext';
import { isTablet } from 'react-native-device-info';
import Icon from 'react-native-vector-icons/Ionicons';
import DynamicTagRow from '../../../components/DynamicTagRow';

const CustInfo = ({ route, navigation }) => {
  const sono = route?.params?.wonum;
  const { getFlagForSocketRender, resetFlagForSocketRender } = useWebSocket();
  const { fontSize, iconSize } = useFontSize();
  const [DetailsExpanded, setDetailsExpanded] = React.useState(true);
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [ContactExpanded, setContactExpanded] = React.useState(true);
  const [NotesExpanded, setNotesExpanded] = React.useState(true);
  const [EquipmentsExpanded, setEquipmentsExpanded] = React.useState(false);
  const [CommunicationsExpanded, setCommunicationsExpanded] =
    React.useState(false);
  const [TechniciansExpanded, setTechniciansExpanded] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [additionalFields, setAdditionalFields] = React.useState(true);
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
  const [communicationEnable, setCommunicationenable] = useState(false);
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
  const [orientationKey, setOrientationKey] = React.useState(0);
  const [tagContainerWidth, setTagContainerWidth] = useState(0);
  const orientation = HandleModeChange();
 const containerWidth =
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

  const scrollWidth = containerWidth;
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
    };
    setSelectedNoteId2(noteID);
    if (isEdited) {
      const updatedNoteList = customerNotesData.map(note => {
        if (
          MathTruncHandler(note.note_id).toString() ===
          MathTruncHandler(noteID).toString()
        ) {
          return { ...note, note: noteObj?.note };
        } else {
          return note;
        }
      });

      setCustomerNotesData(updatedNoteList);
    } else {
      setCustomerNotesData(prevNotes => [targetObj, ...prevNotes]);
    }
  };
  React.useEffect(() => {
    const sub = Dimensions.addEventListener('change', () => {
      setOrientationKey(prev => prev + 1); // forces re-render
    });
    return () => sub?.remove();
  }, []);
  const funExpand = item => {
    switch (item) {
      case Strings.WODETAILSDETAILS:
        setDetailsExpanded(!DetailsExpanded);
        break;
      case Strings.WODETAILSNOTES:
        setNotesExpanded(!NotesExpanded);
        break;
      case Strings.WODETAILSEQUIPMENTS:
        setEquipmentsExpanded(!EquipmentsExpanded);
        break;
      case Strings.WODETAILSCOMMUNICATIONS:
        setCommunicationsExpanded(!CommunicationsExpanded);
        break;
      case 'Additional Fields':
        setAdditionalFields(!additionalFields);
        break;
      case Strings.WODETAILSTECHNICIANS:
        setTechniciansExpanded(!TechniciansExpanded);
        break;

      default:
        break;
    }
  };

  const iconSizeValue = increaseIconSize(22, iconSize);

  const showCustomerDetailsHandle = React.useCallback(
    async newStatus => {
      setDetailsExpanded(newStatus);
      setContactExpanded(newStatus);
      setAdditionalFields(newStatus);
      setNotesExpanded(newStatus);
    },
    [DetailsExpanded, ContactExpanded, additionalFields, NotesExpanded],
  );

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

  const getCustomerInfo = React.useCallback(async () => {
    setLoading(true);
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
            ? parsedNumber.formatNational()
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
  React.useEffect(() => {
    const checkMemoryBoard = async () => {
      const create_contact = await getUserFromStorageAsync('create_contact');
      setCreateCnctenable(create_contact);
      const communication_enable = await getUserFromStorageAsync(
        'communication_enable',
      );
      setCommunicationenable(communication_enable);
      const flag = await findByCustomerRcentViewExists(
        10,
        route?.params?.custItem,
        notesTagsTypes.customer,
      );

      setIsInMemoryBoard(flag);
    };
    checkMemoryBoard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleModal = () => {
    setNoteModalVisible(!isNoteModalVisible);
  };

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

  React.useEffect(() => {
    const { fetchFlag, workOrderData } = getFlagForSocketRender();

    setSocketNote(fetchFlag, workOrderData);
  }, [getFlagForSocketRender, setSocketNote]);

  const setSocketNote = React.useCallback(
    async (_fetchFlag, workOrderData) => {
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
    [handleCustomerSelectedNoteId],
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

  const getContactFromStorage = React.useCallback(_item => { }, []);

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

  const isNameVisible = showHideFields?.some(
    i => i?.master_field === 'name' && i?.view,
  );

  const isAddressVisible = showHideFields?.some(
    i => i?.master_field === 'address' && i?.view,
  );

  const isCountryVisible = showHideFields?.some(
    i => i?.master_field === 'country' && i?.view,
  );

  const isZipCodeVisible = showHideFields?.some(
    i => i?.master_field === 'zip_code' && i?.view,
  );

  const isEmailVisible = showHideFields?.some(
    i => i?.master_field === 'email' && i?.view,
  );

  const isPhoneVisible = showHideFields?.some(
    i => i?.master_field === 'telephone' && i?.view,
  );

  const isContactVisible = showHideFields?.some(
    i => i?.master_field === 'contact_id' && i?.view,
  );

  const getAddress = (item) => {

        return `${isAddressVisible && item?.state?.trim() && item?.state +", "}${isAddressVisible && item?.city?.trim() !== '' && item?.city + ", " }${isZipCodeVisible && item?.zip_code !== '' && item.zip_code + ', '}${isCountryVisible && item?.country !== '' && item?.country}`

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
      <View style={{paddingHorizontal: 4}}>
      <ContactCard
        item={item}
        size={size}
        communicationEnable={communicationEnable}
        onPressEdit={() => handleContactEdit(item)}
        onLongPressDelete={() => itemToBeDeleted(item, primaryContact)}
        navigation={navigation}
        disabled={false}
      />
      </View>
    );
  };

  const handleContactEdit = (item) => {
    setEditContactModal(!editContactModal);
    handleEditDetails(item);
  };

  const itemToBeDeleted = (item,primaryContact) => {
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
    setContactDelete(true);
    const deleteResponse = await customerContactDelete(
      contactDeleteItem?.item?.customer_id,
      contactDeleteItem?.item?.contact_id,
    );
    if(!deleteResponse?.success){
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
 const phoneLink = async (telephone) => {
  try {
    if (!telephone) return;

    const sponsorCountry = await getSponsorCountry();
    const callingCode = sponsorCountry?.callingCode || "";

    const cleaned = telephone.replace(/\D/g, "");
    const fullNumber = `tel:+${callingCode}${cleaned}`;

    Linking.openURL(fullNumber);
  } catch (error) {
  throw new Error('Unable to make phone call');
}
};
const navigateToCommuncation = () => {
        navigation.navigate(BOTTOM_TAB_NAVIGATION, {
          screen: Strings.COMMUNICATION,
          params: {
            ConArr: [],
            sono: sono,
          },
        })
  }
 const {subscribedPackages} = UseAppContext()
  return (
    <ScrollView
      style={WoDetailsStyles.mainView}
      keyboardShouldPersistTaps="always">
      <View>
        {loading ? (
          <View>
            <WorkOrderSkeleton />
          </View>
        ) : (
          <View>
            <View>
              <Pressable
                onPress={() => {
                  setDetailsExpanded(!DetailsExpanded);
                }}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.contactView}>
                    <View style={{ flexDirection: FlexProps.DIRECTIONROW }}>
                      <View style={{ left: 0 }}>
                        <ListIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                          style={{ marginTop: 6 }}
                        />
                      </View>
                      <View style={{ marginTop: 5 }}>
                        <Text
                          style={WoDetailsStyles.headerInfoCustomerStyle(
                            fontSize,
                          )}>
                          Info
                        </Text>
                      </View>
                    </View>

                    <View
                      style={{
                        flexDirection: FlexProps.DIRECTIONROW,
                        marginTop: 5,
                      }}>
                      <View style={WoDetailsStyles.servicedateView}>
                          <Pressable style={{ marginRight: 5 }}
                             hitSlop={{ top: 20, bottom: 20, left: 20, right: 0 }}
                            onPress={() => Linking.openURL(mapUrl)}
                            disabled={!mapUrl}
                          >
                            <View style={styles.imageicons}>
                              <LocationIcon
                                width={iconSizeValue}
                                height={iconSizeValue}
                                style={{ color: iconColor }}
                              />
                            </View>
                          </Pressable>

                        {subscribedPackages?.hasCommunications && (
                          <Pressable
                           onPress={() => phoneLink(customerData?.[0]?.telephone)}
                               hitSlop={{ top: 20, bottom: 20, left: 0, right: 0 }}
                            style={{ marginRight: 3 }}>
                            <View style={styles.imageicons}>
                              <View style={{ marginRight: 3 }}>
                                <PhoneIcon
                                  width={iconSizeValue}
                                  height={iconSizeValue}
                                  style={{ color: 'black', marginRight: 2 }}
                                />
                              </View>
                            </View>
                          </Pressable>
                        )}
                        {subscribedPackages?.hasCommunications && (
                          <Pressable style={{ marginRight: 3 }}
                           onPress={navigateToCommuncation}
                             hitSlop={{ top: 20, bottom: 20, left: 0, right: 0 }}>
                            <View style={styles.imageicons}>
                              <ChatIcon
                                width={iconSizeValue}
                                height={iconSizeValue}
                                style={{ color: 'black', marginRight: 2 }}
                              />
                            </View>
                          </Pressable>
                        )}
                        {isInMemoryBoard ? (
                          <View style={styles.imageicons}>
                            <Pressable
                              testID={CustomerTestIds.custBlueMemBoard}
                              onPress={() => {
                                setMemoryBoardPreview(!MemoryBoardPreview);
                              }}
                              hitSlop={{ top: 20, bottom: 20, left: 0, right: 20 }}>
                              <BlueMemoryBoardIcon
                                width={iconSizeValue}
                                height={iconSizeValue}
                                style={{ color: 'black' }}
                              />
                            </Pressable>
                          </View>
                        ) : (
                          //
                          <Pressable
                            testID={CustomerTestIds.custMemBoard}
                            onPress={() => {
                              setAddMemoryBoardModalVisible(true, customerData);
                            }}
                                  hitSlop={{ top: 20, bottom: 20, left: 0, right: 20 }}>
                            <View style={styles.imageicons}>
                              <MemoryBoardIcon
                                width={iconSizeValue}
                                height={iconSizeValue}
                                style={{ color: 'black' }}
                              />
                            </View>
                          </Pressable>
                        )}
                      </View>
                    </View>
                  </View>
                </View>
              </Pressable>

              {DetailsExpanded === true && (
                <View>
                  <View style={WoDetailsStyles.flexAdd}>
                    <View
                      style={{
                        flex: 1,
                        width: '100%',
                      }}>
                      {customerData?.map((item, _index) => (
                        <View>
                          <View>

                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%' }}>
                              {isNameVisible && item?.name?.trim() !== '' && (
                                <View style={{ width: '80%'}}>
                                  <Text style={styles.addressView(fontSize)}>
                                    {item?.name}
                                  </Text>
                                </View>
                              )}

                               <View>
                              <Pressable
                                  testID={CustomerTestIds.custTagAddButton}
                                  onPress={() => {
                                    setColorModalVisible(true);
                                    setServiceId(route?.params?.wonum);
                                  }}>
                                  <View
                                    style={WoDetailsStyles.DetailsRighttagView}>
                                    <Text
                                      style={WoDetailsStyles.DetailsRightTagTxt(
                                        fontSize,
                                      )}>
                                      Tag
                                    </Text>
                                    <EditPlusIcon
                                      width={15}
                                      height={15}
                                      style={{ color: 'black', marginLeft: 3 }}
                                    />
                                  </View>
                                </Pressable>
                               </View>
                            </View>
                                {isPhoneVisible && item?.name && item?.telephone?.trim() !== '' && (
                              <View>
                                <Text style={styles.addressView(fontSize)}>
                                  {item?.telephone.replace(
                                    /(\d{3})(\d{3})(\d{4})/,
                                    (_, areaCode, prefix, lineNumber) =>
                                      `${areaCode}-${prefix}-${lineNumber}`,
                                  )}
                                </Text>
                              </View>
                            )}

                            {isEmailVisible && item?.name?.trim() && item?.email?.trim() !== '' && (
                              <View style={{ width: '90%' }}>
                                <Text style={styles.addressView(fontSize)}>{item?.email}</Text>
                              </View>
                            )}

                                {isAddressVisible && item?.name && item?.address?.trim() !== '' && (
                              <View>
                                <Text style={styles.addressView(fontSize)}>
                                  {item?.address?.trim() !== '' && (
                                  <Text style={styles.addressView(fontSize)}>{item?.address}</Text>
                                )}
                                </Text>
                              </View>
                            )}
                            <View style={{
                              flexDirection: 'row',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                            }}>
                              <Text style={styles.addressView(fontSize)}>{getAddress(item)}</Text> 
                            </View>
                          </View>

                        
                        </View>
                      ))}
                    </View>
                  </View>
                  <View
                    style={{ alignItems: 'flex-end', paddingRight: 8 }}></View>
   <DynamicTagRow
     // ref={tagsViewRef}     // ✅ now works
     tags={equipTags}
     expanded={expanded}
     setExpanded={setExpanded}
     showDots={showDots}
     setShowDots={setShowDots}
     scrollWidth={scrollWidth}
     iconStyle={Workorderstyles.iconHorizontal}
     // orientationKey={orientationKey}
     onLongPressTag={handlerLongClick}
   />
                </View>
              )}
            </View>
            {isContactVisible && (
              <View>
                <Pressable
                  onPress={() => {
                    setContactExpanded(!ContactExpanded);
                  }}>
                  <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                    <View style={WoDetailsStyles.contactView}>
                      <View style={{ flexDirection: FlexProps.DIRECTIONROW }}>
                        <Pressable>
                          <View style={{ marginTop: 2 }}>
                            <PersonsIcon
                              width={iconSizeValue}
                              height={iconSizeValue}
                            />
                          </View>
                        </Pressable>
                        <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                          Contacts
                        </Text>
                      </View>
                      {createCnctenable === true && (
                        <Pressable
                            onPress={navigateToCustomerContacts}
                          >
                          <View style={{ flexDirection: FlexProps.DIRECTIONROW }}>
                            <View style={WoDetailsStyles.servicedateView}>
                              <View style={styles.singleIcon}>
                                <AddIcon
                                  width={iconSizeValue}
                                  height={iconSizeValue}
                                />
                              </View>
                            </View>
                          </View>
                        </Pressable>
                      )}
                    </View>
                  </View>
                </Pressable>
                {ContactExpanded === true && (
                  <View>
                      <Text style={[styles.subHeaderTextStyle(fontSize), { marginTop: 5 }]}>
                        Primary contact:
                      </Text>

                      {custPrimaryContact && Object.keys(custPrimaryContact).length > 0 &&
                      (ContactDisplayFields.some(key => custPrimaryContact?.[key]?.trim())) ? (
                        <View style={{paddingHorizontal: 4}}>
                        <ContactCard
                          item={custPrimaryContact}
                          size={{avatar: 30,icon: 22}}
                          communicationEnable={communicationEnable}
                          onPressEdit={() => handleContactEdit(custPrimaryContact)}
                          onLongPressDelete={() => itemToBeDeleted(custPrimaryContact, true)}
                          navigation={navigation}
                          disabled={false}
                        />
                        </View>
                      ) : (
                        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                          <Text style={{ fontSize: 16, fontWeight: 'bold', color: 'black' }}>
                            No primary contact available
                          </Text>
                        </View>
                      )}

                      <Text style={[styles.subHeaderTextStyle(fontSize), { marginTop: 5 }]}>
                        {`Additional Contacts(${customerAllContactsList?.length})`}:
                      </Text>
                    
                      <FlatList
                        data={customerAllContactsList
                          ?.filter(item => ContactDisplayFields.some(key => item?.[key]?.trim()))
                          .slice(0, 3)}
                        renderItem={({ item }) =>
                          RenderContactItem({
                            item,
                            size: {
                              avatar: 30,
                              icon: 22,
                            },
                            primaryContact: false,
                          })
                        }
                        keyExtractor={item => item.contact_id}
                        ListEmptyComponent={() => (
                          <View style={styles.noContactsView}>
                            <Text style={{ textAlign: 'center' }}>No Contacts found</Text>
                          </View>
                        )}
                      />
                  </View>
                )}
              </View>
            )}

            <AdditionalFields
              additionalFields={!additionalFields}
              setAdditionalFields={() => setAdditionalFields(!additionalFields)}
              navigation={navigation}
              funExpand={funExpand}
              additionalFieldsRes={customerAdditionalFields}
              custDetails={true}
            />
            <View>
              <Pressable
                onPress={() => {
                  setNotesExpanded(!NotesExpanded);
                }}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.contactView}>
                    <View style={{ flexDirection: FlexProps.DIRECTIONROW }}>
                      <Pressable
                        testID='custNotesList'
                        onPress={() => {
                          SubNavigation({
                            to: NOTES,
                            params: {
                              sono: route?.params?.wonum,
                              jobStatus: route?.params?.status
                                ? route?.params?.status
                                : route?.params?.status,
                              custNo: route?.params?.custItem,
                              interface_number: customerData[0]?.interface_number || '',
                              customerName: route?.params?.custItem?.Customer
                                ?.name
                                ? route?.params?.custItem?.Customer?.name
                                : route?.params?.custName,
                              action: Strings.WORKORDERNOTE,
                              navFalsey: true,
                              custnotes: true,
                              isCustomerNotes: true,
                              on_Press: Strings.CUSTNOTES
                            },
                            navigation: navigation,
                          });
                        }}>
                        <View style={{ marginTop: 4 }}>
                          <BlackIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                          />
                        </View>
                      </Pressable>
                      <Text
                        style={{
                          fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                          fontSize: increaseFontSize(
                            FontsValues.MEDIUM,
                            fontSize,
                          ),
                          color: Colors.shadow,
                          paddingLeft: 8,
                          marginTop: 4,
                        }}>
                        Notes ({customerNotesData?.length})
                      </Text>
                    </View>

                    <Pressable
                      testID='CustNotes'
                      onPress={() => {
                        setNoteModalVisible(!isNoteModalVisible);
                      }}
                      >
                      <View style={{ flexDirection: FlexProps.DIRECTIONROW }}>
                        <View style={WoDetailsStyles.servicedateView}>
                          <View style={{ marginRight: 5, marginTop: 2 }}>
                            <AddIcon width={iconSizeValue} height={iconSizeValue} />
                          </View>
                        </View>
                      </View>
                    </Pressable>
                  </View>
                </View>
              </Pressable>
              {/* //expanded true for contacts.... */}
              {NotesExpanded === true && (
                <View>
                  <FlatList
                    data={customerNotesData
                      ?.sort(
                        (a, b) =>
                          MathTruncHandler(b.note_id) -
                          MathTruncHandler(a.note_id),
                      )
                      .slice(0, 3)}
                    extraData={customerNotesData}
                    keyExtractor={item => MathTruncHandler(item.note_id)}
                    initialNumToRender={customerNotesData?.length}
                    renderItem={({ item }) => (
                      <NotesItem
                        item={item}
                        params={route.params}
                        action={false}
                        isEdited={true}
                        when={item => handleDeletedCustomerNotePush(item)}
                        isDetailsNotes={false}
                        isCustomerName={true}
                        isCustomerNotes={true}
                        sono={route?.params?.wonum}
                        custNo={route?.params?.custItem}
                        customerName={route?.params?.custName}
                        handleCustomerSelectedNoteId={
                          handleCustomerSelectedNoteId
                        }
                        noteIdUrl={route?.params?.custItem} //referenceid
                        postEditGoBack={true}
                        numberOfLinesTwo={true}
                      />
                    )}
                  />
                </View>
              )}
            </View>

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
              }}
              customer={true}
              setIsInMemoryBoardState={() => setIsInMemoryBoard(true)}
            />
            {isNoteModalVisible && (<AddEditNoteNewModal
              NoteModalVisible={isNoteModalVisible}
              handleNoteModal={toggleModal}
              sono={0}
              jobStatus={route?.params?.status}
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
  );
};

export default CustInfo;

const styles = StyleSheet.create({
  notesPencilIcon: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    marginTop: 5,
    marginLeft: 9,
    resizeMode: 'contain',
  }),
  editIconStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    width: increaseIconSize(IconSizes.SEMISMALL, iconSize),
  }),
  chatBubbleImageStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    marginRight: 4,
  }),
  callImageStyle: iconSize => ({
    height: increaseIconSize(IconSizes.VERYSMALL, iconSize),
    width: increaseIconSize(IconSizes.VERYSMALL, iconSize),
    marginRight: 9,
    marginTop: 3,
  }),
  chatUserImageStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE30, iconSize),
    width: increaseIconSize(IconSizes.SIZE30, iconSize),
    marginRight: 5,
  }),
  chatUserImageStylePic: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE30, iconSize),
    width: increaseIconSize(IconSizes.SIZE30, iconSize),
    margin: 5,
    borderRadius: 20,
  }),
  MBoardImageStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    marginTop: 1,
  }),
  MBoardBlueStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    marginTop: 1,
  }),
  chatbubbleImageStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    tintColor: 'black',
  }),
  callimageStyle: iconSize => ({
    height: increaseIconSize(IconSizes.VERYSMALL, iconSize),
    width: increaseIconSize(IconSizes.VERYSMALL, iconSize),
    tintColor: 'black',
    marginTop: 2,
    marginRight: 10,
  }),
  locImageStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    tintColor: 'black',
  }),
  addressView: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black2,
    marginLeft: 5,
    width:'90%'
    // marginTop: 1,
  }),
  grayImg: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    tintColor: 'gray',
    marginRight: 10,
  }),
  imageicons: { marginRight: 3 },
  singleIcon: { marginRight: 5, marginTop: 2 },
  subHeaderTextStyle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    color: Colors.shadow,
    paddingLeft: paddingValues.PADDING_10,
    margin: 1,
  }),
  
});
