import React, {useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
  Alert,
  StyleSheet,
  FlatList,
} from 'react-native';

import Icon from 'react-native-vector-icons/Ionicons';
import {WoDetailsStyles} from './CustInfoStyles';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {
  ADDEDITNOTE,
  BOTTOM_TAB_NAVIGATION,
  NOTES,
  STATIC_EMIAL,
  Varaitions,
  WINDOWHEIGHT,
  notesTagsTypes,
} from '../../../utils/constants';
import {
  IconSizes,
  FontsFamily,
  FlexProps,
  increaseIconSize,
  increaseFontSize,
  FontsValues,
} from '../../../utils/Values';
import {WINDOWWIDTH} from '../../../utils/constants';
import AdditionalFields from '../../workorderdetails/AdditionalFields/AdditionalFields';
import db from '../../../sqlDatabase/SqliteMainDb';
import CreateWoUiStyles from '../../workorder/workorder/createWo/CreateWoUiStyles';
import {useFontSize} from '../../../components/FontSizeContext';
import CreateContactModal from '../../workorder/workorder/createWo/CreateContactModal';
import {
  getContactList,
  getcustomerWoAdditionalFieldsAync,
} from '../../../services/CreateWoService';
import WorkOrderSkeleton from '../../../components/organisms/WorkOrderSkeleton';
import {SubNavigation} from '../../../navigation/SubNavigation';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import TagItems from '../../workorder/workorder/tags/TagItems';
import {getCusttagDetails} from '../../../sqlDatabase/LocalDbComponents/DbTags';
import DeleteTagModal from '../../workorder/modals/tagdeletemodal/DeleteTagModal';
import AddMemoryBoardNote from '../../memoryBoard/AddMemoryBoardNote';
import {
  fetchSingeResultSet,
  findByCustomerRcentViewExists,
  findByRecordeRcentViewExists,
} from '../../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import {useFocusEffect} from '@react-navigation/native';
import TagModal from '../../workorderdetails/TagModal';
import {findByCustomerId} from '../../../sqlDatabase/LocalDbComponents/NotesRepository';
import NotesItem from '../../workorderdetails/NotesItem';
import ColorModal from '../../workorderdetails/ColorModal';
import MemoryBoardModalPreview from '../../memoryBoard/MemoryBoardModalPreview';
import {CommunicationStatusModalStyle} from '../../communication/modals/CommunicationStatusModal/CommunicationStatusModalStyle';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {useUuid, Uuid} from '../../../services/Uuid';
import {EventRegister} from 'react-native-event-listeners';

const CustInfo = ({route, navigation, data}) => {
  const sono = route?.params?.wonum;

  // const custItem = route?.params.custNumber
  const {fontSize, iconSize} = useFontSize();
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
    React.useState('');
  const [serviceId, setServiceId] = React.useState('');
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [equipTags, setEquipTags] = React.useState(data?.tags || []);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
  const [TagFullName, SetTagFullName] = React.useState({});
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    useState(false);
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);
  const [selectedNoteId2, setSelectedNoteId2] = useState(null);
  const [memoryBoardNote, setmemoryBoardNote] = React.useState({});
  const [selectedItem, setSelectedItem] = React.useState(null);
  const [custViewExpanded, setcustViewExpanded] = React.useState(true);

  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [editData, setEditData] = useState();
  // const uuid = Uuid();
  const uuid = useUuid();

  let orientation = HandleModeChange();

  // const handleCustomerSelectedNoteId = noteId => {
  //   setSelectedNoteId2(noteId);
  // };

  const handleCustomerSelectedNoteId = (noteObj, isEdited) => {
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
      notes: noteObj?.notes,
      type: noteObj?.type,
      note_id: noteObj?.id,
    };
    setSelectedNoteId2(noteObj?.id);
    // setCustomerNotesData(prevNotes => [...prevNotes, targetObj]);
  };
  // React.useEffect(() => {
  //   const fetchCustomerNotes = async () => {
  //     try {
  //       const customerNotesRes = await findByCustomerId(
  //         route?.params?.custItem,
  //         notesTagsTypes.customer,
  //       );
  //       setCustomerNotesData(customerNotesRes);
  //     } catch (error) {
  //       console.error('Error fetching customer notes:', error);
  //     }
  //   };

  //   fetchCustomerNotes();
  // }, [route?.params?.custItem, customerNotesData]);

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

  const showCustomerDetailsHandle = React.useCallback(async newStatus => {
    // await saveUserInLocalStorageAsync(!woViewExpanded, 'SHOW_OPEN_WORKORDERS');

    setDetailsExpanded(newStatus);
    setContactExpanded(newStatus);
    setAdditionalFields(newStatus);
    setNotesExpanded(newStatus);

    // setCommunicationsExpanded(!CommunicationsExpanded);
    // setTechniciansExpanded(!TechniciansExpanded);
  }, []);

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
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM customer WHERE customer_id=?',
        [route?.params?.custItem],
        async (_, results) => {
          if (results.rows.length > 0) {
            let customerData = [];
            for (let i = 0; i < results.rows.length; i++) {
              customerData.push(results.rows.item(i));
            }

            getMemoryInfo(customerData);

            setLoading(false);

            setCustomerData(customerData);

            let customerNotesRes = await findByCustomerId(
              route?.params?.custItem,
              notesTagsTypes.customer,
            );
            setCustomerNotesData(customerNotesRes);
          } else {
          }
        },
        (_, error) => {},
      );
    });

    try {
      const res = await getContactList(route?.params?.custItem);

      setcustomerAllContactsList(res);
    } catch (error) {}

    const customerNotesRes = await findByCustomerId(
      route?.params?.custItem,
      notesTagsTypes.customer,
    );
    setCustomerNotesData(customerNotesRes);

    const TagsList = await getCusttagDetails(route?.params?.custItem);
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

    const res = await getcustomerWoAdditionalFieldsAync();
    if (route?.params?.custItem) {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM customer WHERE customer_id = ?',
          [parseInt(route?.params?.custItem)],
          async (txn, results) => {
            try {
              if (results.rows.length > 0) {
                const CustomerDetails = results.rows.item(0);
                const updatedFields = res?.map((field, i) => {
                  const fieldName = 'extra_field_' + (i + 1);
                  const updatedValue =
                    CustomerDetails[fieldName] || field.value;
                  return {...field, value: updatedValue};
                });
                setcustomerAdditionalFields(updatedFields);
              }
            } catch (error) {}
          },
          error => {},
        );
      });
    }
    setcustomerAdditionalFields(res);

    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route?.params?.custItem]);

  const getMemoryInfo = customerData => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM recent_view where reference_type=? and reference_id=?',
        [notesTagsTypes.customer, customerData[0].customer_id],
        async (_, results) => {
          if (results.rows.length > 0) {
            let memoryNoteData = [];
            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteData.push(results.rows.item(i));
            }

            const combinedData = memoryNoteData.map(item => {
              return {...item, ...customerData[0]};
            });

            let addedData = {...combinedData[0], type: 'CUSTOMER'};

            setmemoryBoardNote(addedData);
            // setCustomerData({...combinedData[0], type: 'CUSTOMER'});
          } else {
            // Handle case when there are no results
          }
        },
        (_, error) => {
          // Handle SQL error
        },
      );
    });
  };

  // React.useEffect(() => {
  //   getMemoryInfo();
  // }, [getMemoryInfo]);

  const removeItem = (woId, recentViewId) => {
    setmemoryBoardNote(prevNotes => {
      return prevNotes;
    });
    setIsInMemoryBoard(false);
  };
  React.useEffect(() => {
    const checkMemoryBoard = async () => {
      const flag = await findByCustomerRcentViewExists(
        10,
        route?.params?.custItem,
        notesTagsTypes.customer,
      );

      // const flag = await findByRecordeRcentViewExists(
      //   10,
      //   route?.params?.custItem,
      //   notesTagsTypes.customer,
      //   route?.params?.wonum,
      // );

      setIsInMemoryBoard(flag);
    };
    checkMemoryBoard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      const loadData = () => {
        try {
          Promise.all([getCustomerInfo()]);
        } catch (error) {}
      };
      loadData();
    }, [getCustomerInfo]),
  );

  // const setNewContact = item => {
  //   setcustomerAllContactsList(contactList => [item, ...contactList]);
  // };
  const setNewContact = item => {
    setcustomerAllContactsList(contactList => {
      // Check if the contact with the same contact_id already exists in the list
      const contactExists = contactList.some(
        contact => contact.contact_id === item.contact_id,
      );

      if (contactExists) {
        // If contact exists, replace the old contact with the updated one
        return contactList.map(contact =>
          contact.contact_id === item.contact_id ? item : contact,
        );
      } else {
        // If contact doesn't exist, add it as a new contact
        return [item, ...contactList];
      }
    });
  };

  const openEmailApp = () => {
    const email = STATIC_EMIAL;
    Linking.openURL(email)
      .then(() => {})
      .catch(err => {
        Alert.alert(err);
      });
  };

  const getContactFromStorage = React.useCallback(item => {
    // setcustomerContact(item);
    // setWorkOrderData({...workOrderData, contact_id: item.contact_id});
  }, []);

  const handleNewTagPush = tag => {
    setEquipTags(prevTags => [...prevTags, tag]);
    setServiceId('');
  };

  const tagUpdated = value => {
    let tagId = value?.id ? value?.id : value?.tag_id;
    const updateTagArr = equipTags.filter(it => it.id !== tagId);
    setEquipTags(updateTagArr);
  };

  const handleClearAction = () => {
    setServiceId('');
    // setEquipmentId('');
    // setWorkflowId('');
  };

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

  const handlerClick = tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
  };
  // React.useEffect(() => {
  //   const checkMemoryBoard = async () => {

  //   };
  //   checkMemoryBoard();
  // }, [route.params.custNo]);

  const handleDeletedCustomerNotePush = deletedNoteId => {
    setCustomerNotesData(prevNotes =>
      prevNotes.filter(note => note.note_id !== deletedNoteId),
    );
  };

  const handleEditDetails = data => {
    console.log(data, 'handleEditDetails');
    setEditData(data);
  };

  return (
    <ScrollView style={WoDetailsStyles.mainView}>
      <View>
        {loading ? (
          <View>
            <WorkOrderSkeleton />
          </View>
        ) : (
          <View>
            <View>
              <TouchableOpacity
                onPress={() => {
                  setDetailsExpanded(!DetailsExpanded);
                }}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.contactView}>
                    <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                      <Image
                        source={require('../../../assets/Images/Desk_alt_fill.png')}
                        style={WoDetailsStyles.custImgView(iconSize)}
                      />
                      <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                        Info
                      </Text>
                    </View>

                    <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                      <View style={WoDetailsStyles.servicedateView}>
                        {customerData[0]?.latitude &&
                        customerData[0]?.longitude ? (
                          <TouchableOpacity
                            onPress={() =>
                              // Linking.openURL(
                              //   `google.navigation:q=${item.Customer.latitude}+${item.Customer.longitude}`,
                              // )
                              Linking.openURL(
                                `https://www.google.com/maps?q=${customerData[0]?.latitude},${customerData[0]?.longitude}`,
                              )
                            }>
                            <View style={styles.imageicons}>
                              <Image
                                source={require('../../../assets/Images/Locimg.png')}
                                style={styles.locImageStyle(iconSize)}
                              />
                              {/* <Icon
                            name={'location'}
                            size={IconSizes.MEDIUM}
                            color={Colors.shadow}
                            style={WoDetailsStyles.iconsView}
                          /> */}
                            </View>
                          </TouchableOpacity>
                        ) : (
                          <Image
                            source={require('../../../assets/Images/Locimg.png')}
                            style={styles.grayImg(iconSize)}
                          />
                        )}

                        <TouchableOpacity
                          onPress={() => {
                            Linking.openURL(
                              `tel:${customerData[0]?.telephone}`,
                            );
                          }}>
                          <View style={styles.imageicons}>
                            <Image
                              source={require('../../../assets/Images/Callimg.png')}
                              style={[styles.callImageStyle(iconSize)]}
                            />
                          </View>
                        </TouchableOpacity>

                        <TouchableOpacity>
                          <View style={styles.imageicons}>
                            <Image
                              source={require('../../../assets/Images/Chatbubbleimg.png')}
                              style={styles.chatBubbleImageStyle(iconSize)}
                            />
                          </View>
                        </TouchableOpacity>
                        {isInMemoryBoard ? (
                          <View style={styles.imageicons}>
                            <TouchableOpacity
                              onPress={() => {
                                // // setSelectedItem(customerData);
                                // const combinedData = {
                                //   ...item,
                                //   ...customerData[0],
                                // };

                                // setmemoryBoardNote({
                                //   ...combinedData[0],
                                //   type: 'CUSTOMER',
                                // });
                                setMemoryBoardPreview(!MemoryBoardPreview);
                              }}>
                              <Image
                                source={require('../../../assets/Images/MBoardBlue.png')}
                                style={styles.MBoardBlueStyle(iconSize)}
                              />
                            </TouchableOpacity>
                          </View>
                        ) : (
                          //
                          <TouchableOpacity
                            onPress={() => {
                              setAddMemoryBoardModalVisible(true, customerData);
                            }}>
                            <View style={styles.imageicons}>
                              <Image
                                source={require('../../../assets/Images/MBoardimg.png')}
                                style={styles.MBoardImageStyle(iconSize)}
                              />
                            </View>
                          </TouchableOpacity>
                        )}

                        {/* <TouchableOpacity
                      <TouchableOpacity
                        onPress={() => {
                          setAddMemoryBoardModalVisible(true);
                        }}>
                        <View style={styles.imageicons}>
                          <Image
                            source={require('../../../assets/Images/MBoardimg.png')}
                            style={{
                              height: 20,
                              width: 20,
                              tintColor: 'black',
                              marginTop: 1,
                            }}
                          />
                        </View>
                      </TouchableOpacity> */}
                      </View>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>

              {DetailsExpanded === true && (
                <View>
                  <View style={WoDetailsStyles.flexAdd}>
                    <View
                      style={{
                        flex: 1,
                        width: '100%',
                        // backgroundColor: 'yellow',
                      }}>
                      {/* <View>
                        <Text>hi</Text>
                      </View> */}
                      {customerData?.map((item, index) => (
                        <View>
                          <View>
                            {item?.name && (
                              <View>
                                <Text style={styles.addressView(fontSize)}>
                                  {item?.name}
                                </Text>
                              </View>
                            )}
                          </View>

                          <View>
                            {item?.address && (
                              <View>
                                <Text style={styles.addressView(fontSize)}>
                                  {item?.address}, {item?.city}
                                </Text>
                              </View>
                            )}
                          </View>

                          <View>
                            {item?.country && (
                              <View>
                                <Text style={styles.addressView(fontSize)}>
                                  {item?.country}
                                </Text>
                              </View>
                            )}
                          </View>

                          <View>
                            {item?.zip_code && (
                              <Text
                                style={[
                                  WoDetailsStyles.techdescTxt(fontSize),
                                  {fontFamily: FontsFamily.SOFIAPROBOLD},
                                ]}>
                                {item?.zip_code}
                              </Text>
                            )}
                          </View>

                          <View
                            style={{
                              flex: 1,
                              flexDirection: 'row',
                              // backgroundColor: 'orange',
                              width: '100%',
                              justifyContent: 'space-between',
                            }}>
                            <View>
                              {item?.email && (
                                <View>
                                  <Text style={styles.addressView(fontSize)}>
                                    {item?.email}
                                  </Text>
                                </View>
                              )}
                            </View>

                            <View>
                              <TouchableOpacity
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
                                  <Image
                                    source={require('../../../assets/Images/addround.png')}
                                    style={WoDetailsStyles.DetailsAddImage(
                                      iconSize,
                                    )}
                                  />
                                </View>
                              </TouchableOpacity>
                            </View>
                          </View>
                          <View>
                            {/* {item?.zip_code && ( */}
                            <Text style={styles.addressView(fontSize)}>
                              {item?.telephone.replace(
                                /(\d{3})(\d{3})(\d{4})/,
                                (_, areaCode, prefix, lineNumber) =>
                                  `${areaCode}-${prefix}-${lineNumber}`,
                              )}
                              {/* {item?.telephone.replace(
                                /(\d{3})(?=\d)/g,
                                match => match + '-',
                              )} */}
                              {/* {item?.telephone} */}
                            </Text>

                            {/* : ''} */}
                            {/* )} */}
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                  <View
                    style={{alignItems: 'flex-end', paddingRight: 8}}></View>
                  <View style={Workorderstyles.tagView}>
                    {/* {equipTags?.slice(0, 4).map((it, index2) => (
                      <TagItems
                        key={it.id}
                        it={it}
                        item={data}
                        handlerClick={handlerClick}
                        handlerLongClick={handlerLongClick}
                        isEquipmentTag={true}
                      />
                    ))} */}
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
                        {equipTags.map(it => (
                          <TagItems
                            key={it.id}
                            it={it}
                            item={data}
                            handlerClick={handlerClick}
                            handlerLongClick={handlerLongClick}
                            isEquipmentTag={true}
                          />
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                </View>
              )}
            </View>

            <View>
              <TouchableOpacity
                style={WoDetailsStyles.collapseHeaderView}
                onPress={() => {
                  setContactExpanded(!ContactExpanded);
                }}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.contactView}>
                    <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: 'CustomerContacts',
                            navigation: navigation,
                            customerIdforContact: route?.params?.custItem,
                            params: {
                              getContactFromStorage,
                              customerIdforContact: route?.params?.custItem,
                              custinfoParam: true,
                            },
                          });
                        }}>
                        <Image
                          source={require('../../../assets/Images/contactsimg.png')}
                          style={WoDetailsStyles.contactImgView(iconSize)}
                        />
                      </TouchableOpacity>
                      <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                        Contacts ({customerAllContactsList?.length})
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        setCreateContactModal(!createContactModal);
                      }}>
                      <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                        <View style={WoDetailsStyles.servicedateView}>
                          <View style={styles.singleIcon}>
                            <Icon
                              name={'add'}
                              size={increaseIconSize(
                                IconSizes.MEDIUM,
                                iconSize,
                              )}
                              color={Colors.shadow}
                              style={WoDetailsStyles.iconsView}
                            />
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>

              {ContactExpanded === true && (
                <View>
                  {Array.isArray(customerAllContactsList) &&
                    customerAllContactsList
                      // ?.reverse()
                      .slice(0, 3)
                      .map((it, index) => {
                        return (
                          <View
                            style={WoDetailsStyles.flexAdddetails}
                            key={index}>
                            <View style={{width: '100%', alignSelf: 'center'}}>
                              <View
                                style={{
                                  marginTop: 4,
                                  width: '100%',
                                  alignSelf: 'center',
                                }}>
                                <View
                                  style={{
                                    flex: 1,
                                    width: '100%',
                                    alignSelf: 'center',
                                  }}>
                                  <View
                                    style={{
                                      flex: 1,
                                      padding: 2,
                                      height: 'auto',
                                      // width: (WINDOWWIDTH * 95) / 100,
                                      width:
                                        orientation === Varaitions.LANDSCAPE
                                          ? '98%'
                                          : (WINDOWWIDTH * 97) / 100,
                                      borderWidth: 1,
                                      borderColor: Colors.TXTINPT,
                                      borderRadius: 8,
                                      alignSelf: 'center',
                                    }}>
                                    <View
                                      style={{
                                        flexDirection: 'row',
                                        justifyContent: 'space-between',
                                      }}>
                                      <View style={{flexDirection: 'row'}}>
                                        <TouchableOpacity
                                          onPress={() => {
                                            console.log(it, 'customerDataaa');
                                            handleEditDetails(it);
                                            setEditContactModal(
                                              !editContactModal,
                                            );
                                          }}>
                                          <Image
                                            resizeMode="contain"
                                            source={require('../../../assets/Images/ChatUser.png')}
                                            style={styles.chatUserImageStyle(
                                              iconSize,
                                            )}
                                          />
                                        </TouchableOpacity>

                                        <View>
                                          <View>
                                            {/* {it?.name && ( */}
                                            <View>
                                              <Text
                                                style={CreateWoUiStyles.headingTextNAME(
                                                  fontSize,
                                                )}>
                                                {it?.name
                                                  ? it?.name
                                                  : `${it.first_name} ${it.last_name}`}
                                              </Text>
                                            </View>
                                            {/* )} */}
                                          </View>
                                          <View>
                                            <Text
                                              style={CreateWoUiStyles.headingPhoneText(
                                                fontSize,
                                              )}>
                                              {it?.telephone.replace(
                                                /(\d{3})(\d{3})(\d{4})/,
                                                (
                                                  _,
                                                  areaCode,
                                                  prefix,
                                                  lineNumber,
                                                ) =>
                                                  `${areaCode}-${prefix}-${lineNumber}`,
                                              )}
                                            </Text>
                                          </View>
                                          <View>
                                            <Text
                                              style={CreateWoUiStyles.headingEmailText(
                                                fontSize,
                                              )}>
                                              {it?.email}
                                            </Text>
                                          </View>
                                        </View>
                                      </View>
                                      <View
                                        style={{
                                          justifyContent: 'center',
                                          alignItems: 'center',
                                          flexDirection: 'row',
                                        }}>
                                        <Image
                                          resizeMode="contain"
                                          source={require('../../../assets/Images/Callimg.png')}
                                          style={styles.callimageStyle(
                                            iconSize,
                                          )}
                                        />
                                        <Image
                                          resizeMode="contain"
                                          source={require('../../../assets/Images/Chatbubbleimg.png')}
                                          style={styles.chatbubbleImageStyle(
                                            iconSize,
                                          )}
                                        />
                                      </View>
                                    </View>
                                  </View>
                                </View>
                              </View>
                            </View>
                          </View>
                        );
                      })}
                </View>
              )}
            </View>

            <AdditionalFields
              additionalFields={!additionalFields}
              setAdditionalFields={() => setAdditionalFields(!additionalFields)}
              navigation={navigation}
              funExpand={funExpand}
              additionalFieldsRes={customerAdditionalFields}
            />
            <View>
              <TouchableOpacity
                style={WoDetailsStyles.collapseHeaderView}
                onPress={() => {
                  setNotesExpanded(!NotesExpanded);
                }}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.contactView}>
                    <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: NOTES,
                            params: {
                              sono: route?.params?.wonum,
                              jobStatus: route?.params?.status
                                ? route?.params?.status
                                : route?.params?.status,
                              custNo: route?.params?.custItem,

                              customerName: route?.params?.custItem?.Customer
                                ?.name
                                ? route?.params?.custItem?.Customer?.name
                                : route?.params?.custName,
                              action: Strings.WORKORDERNOTE,
                              navFalsey: true,
                              custnotes: true,
                              isCustomerNotes: true,
                            },
                            navigation: navigation,
                          });
                        }}>
                        <Image
                          resizeMode="contain"
                          source={require('../../../assets/Images/EditIcon.png')}
                          style={styles.notesPencilIcon(iconSize)}
                        />
                      </TouchableOpacity>
                      <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                        Notes ({customerNotesData?.length})
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        SubNavigation({
                          to: ADDEDITNOTE,
                          params: {
                            sono: route?.params?.wonum,
                            jobStatus: route?.params?.status,
                            interfacenumber: route?.params?.interfacenumber,
                            custNo: route?.params?.custItem,
                            customerName: route?.params?.custName,
                            // work_order_workflow_id: 0,
                            // workorder_step_id: 0,
                            action: Strings.WORKORDERNOTE,
                            flag: true,
                            isCustomerNotes: true,
                            isWorkflowsAdd: true,
                            isCustNote: true,
                            newFigmaScreens: true,
                            isdetailsDel: true,
                            handleCustomerSelectedNoteId:
                              handleCustomerSelectedNoteId,
                          },
                          navigation: navigation,
                        });
                      }}>
                      <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                        <View style={WoDetailsStyles.servicedateView}>
                          <View style={{marginRight: 5, marginTop: 2}}>
                            <Icon
                              name={'add'}
                              size={increaseIconSize(
                                IconSizes.MEDIUM,
                                iconSize,
                              )}
                              color={Colors.shadow}
                              style={WoDetailsStyles.iconsView}
                            />
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
              {/* //expanded true for contacts.... */}
              {NotesExpanded === true && (
                <View>
                  <FlatList
                    data={customerNotesData
                      ?.sort((a, b) => b.note_id - a.note_id)
                      .slice(0, 3)}
                    extraData={customerNotesData}
                    keyExtractor={item => item.note_id}
                    // initialNumToRender={customerNotesData?.length}
                    renderItem={({item}) => (
                      <NotesItem
                        item={item}
                        params={route.params}
                        action={false}
                        // refresh={isFocused}
                        // selectedNoteId={selectedNoteId2}
                        // id={item.note_id}
                        when={handleDeletedCustomerNotePush}
                        isDetailsNotes={false}
                        isCustomerName={true}
                        isCustomerNotes={true}
                        sono={route?.params?.wonum}
                        custNo={route?.params?.custItem}
                        customerName={route?.params?.custName}
                        handleCustomerSelectedNoteId={
                          handleCustomerSelectedNoteId
                        }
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

            <CreateContactModal
              handleModalContact={() => {
                setCreateContactModal(false);
                setEditContactModal(false);
              }}
              handleModal={createContactModal || editContactModal}
              cidNo={route?.params?.custItem}
              setNewContact={setNewContact}
              editContactModal={editContactModal}
              editData={editData}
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

            {Object.keys(memoryBoardNote).length > 0 && (
              <MemoryBoardModalPreview
                ModalVisible={() => setMemoryBoardPreview(false)}
                handleModal={MemoryBoardPreview}
                navigation={navigation}
                preview={memoryBoardNote}
                // customermbnote={true}
                custtype={true}
                removeItem={removeItem}
                mBoardProps={{
                  sono: route?.params?.sono, //sending custnum as sono
                  custNo: route?.params?.custItem,
                  wonumb: route?.params?.wonum,
                  // customerName: item?.Customer?.name,
                }}
                setIsInMemoryBoardState={() => setIsInMemoryBoard(false)}
              />
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );
};

export default CustInfo;

const styles = StyleSheet.create({
  notesPencilIcon: iconSize => ({
    height: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    width: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    marginTop: 5,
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
  MBoardImageStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    // tintColor: 'black',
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
    // marginBottom: 2,
  }),
  locImageStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    tintColor: 'black',
  }),
  addressView: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.5,
    color: Colors.black3,
    marginLeft: 5,
    marginTop: 1,
  }),
  grayImg: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    tintColor: 'gray', // Change color to gray for the blurred icon
    marginRight: 10,
  }),
  imageicons: {marginRight: 8},
  singleIcon: {marginRight: 5, marginTop: 2},
});
