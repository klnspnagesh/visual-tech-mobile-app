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
import {findByRecordeRcentViewExists} from '../../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import {useFocusEffect} from '@react-navigation/native';
import TagModal from '../../workorderdetails/TagModal';
import {findByCustomerId} from '../../../sqlDatabase/LocalDbComponents/NotesRepository';
import NotesItem from '../../workorderdetails/NotesItem';

const CustInfo = ({route, navigation, data}) => {
  const sono = route?.params?.custItem?.Customer?.id;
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
  const [additionalFields, setAdditionalFields] = React.useState(false);
  const [customerData, setCustomerData] = React.useState([]);
  const [customerNotesData, setCustomerNotesData] = React.useState([]);
  const [customerAdditionalFields, setcustomerAdditionalFields] =
    React.useState([]);
  const [createContactModal, setCreateContactModal] = React.useState(false);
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

  const handleCustomerSelectedNoteId = noteId => {
    setSelectedNoteId2(noteId);
  };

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

  const getCustomerInfo = React.useCallback(async () => {
    setLoading(true);
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM customer WHERE customer_id=?',
        [route?.params?.custItem?.Customer?.id],
        async (_, results) => {
          if (results.rows.length > 0) {
            let customerData = [];
            for (let i = 0; i < results.rows.length; i++) {
              customerData.push(results.rows.item(i));
            }
            setCustomerData(customerData);
            let customerNotesRes = await findByCustomerId(
              route?.params?.custItem?.Customer?.id,
            );
            setCustomerNotesData(customerNotesRes);
          } else {
          }
        },
        (_, error) => {},
      );
    });

    const flag = await findByRecordeRcentViewExists(
      10,
      route?.params?.custItem?.Customer?.id,
      10,
    );

    setIsInMemoryBoard(flag);

    try {
      const res = await getContactList(route?.params?.custItem?.Customer?.id);
      setcustomerAllContactsList(res);
    } catch (error) {}

    const TagsList = await getCusttagDetails(
      route?.params?.custItem?.Customer?.id,
    );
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

    // try {
    //   const res = await getContactList(route?.params?.custItem?.Customer?.id);
    //   console.log(res, 'line146');
    //   setcustomerAllContactsList(res);
    // } catch (error) {}

    const res = await getcustomerWoAdditionalFieldsAync();
    if (route?.params?.custItem?.Customer?.id) {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM customer WHERE customer_id = ?',
          [parseInt(route?.params?.custItem?.Customer?.id)],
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
  }, [route?.params?.custItem?.Customer?.id]);

  useFocusEffect(
    React.useCallback(async () => {
      const loadData = async () => {
        try {
          await Promise.all([getCustomerInfo()]);
        } catch (error) {}
      };
      loadData();
    }, [getCustomerInfo]),
  );

  const setNewContact = item => {
    setcustomerAllContactsList(contactList => [item, ...contactList]);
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
    const updateTagArr = equipTags.filter(it => it.id !== value.id);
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
      prevNotes.filter(note => note.id !== deletedNoteId),
    );
  };

  return (
    <ScrollView style={WoDetailsStyles.mainView}>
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
                      <TouchableOpacity>
                        <View style={styles.imageicons}>
                          <Image
                            source={require('../../../assets/Images/Locimg.png')}
                            style={styles.locImageStyle(iconSize)}
                          />
                        </View>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={item => {
                          Linking.openURL(`tel:${item?.telephone}`);
                        }}>
                        <View style={styles.imageicons}>
                          <Image
                            source={require('../../../assets/Images/Callimg.png')}
                            style={styles.callImageStyle(iconSize)}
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
                          <Image
                            source={require('../../../assets/Images/MBoardBlue.png')}
                            style={styles.MBoardBlueStyle(iconSize)}
                          />
                        </View>
                      ) : (
                        //
                        <TouchableOpacity
                          onPress={() => {
                            setAddMemoryBoardModalVisible(true);
                          }}>
                          <View style={styles.imageicons}>
                            <Image
                              source={require('../../../assets/Images/MBoardimg.png')}
                              style={styles.MBoardImageStyle(iconSize)}
                            />
                          </View>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </View>
              </View>
            </TouchableOpacity>

            {DetailsExpanded === true && (
              <View>
                <View style={WoDetailsStyles.flexAdd}>
                  <View>
                    {customerData.map((item, index) => (
                      <View>
                        {item?.name && (
                          <View>
                            <Text style={styles.addressView(fontSize)}>
                              {item?.name}
                            </Text>
                          </View>
                        )}

                        {item?.address && (
                          <View>
                            <Text style={styles.addressView(fontSize)}>
                              {item?.address}, {item?.city}
                            </Text>
                          </View>
                        )}

                        {item?.country && (
                          <View>
                            <Text style={styles.addressView(fontSize)}>
                              {item?.country}
                            </Text>
                          </View>
                        )}

                        {item?.zip_code && (
                          <Text
                            style={[
                              WoDetailsStyles.techdescTxt(fontSize),
                              {fontFamily: FontsFamily.SOFIAPROBOLD},
                            ]}>
                            {item?.zip_code}
                          </Text>
                        )}
                        <View style={{flexDirection: 'row'}}>
                          <View style={{width: (WINDOWWIDTH * 80) / 100}}>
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
                                setServiceId(sono);
                              }}>
                              <View style={WoDetailsStyles.DetailsRighttagView}>
                                <Text
                                  style={WoDetailsStyles.DetailsRightTagTxt}>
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
                      </View>
                    ))}
                  </View>
                </View>
                <View style={{alignItems: 'flex-end', paddingRight: 8}}>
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
                        source={require('../../../assets/Images/addround.png')}
                        style={WoDetailsStyles.DetailsAddImage(iconSize)}
                      />
                    </View>
                  </TouchableOpacity>
                </View>
                <View style={Workorderstyles.tagView}>
                  {equipTags?.slice(0, 4).map((it, index2) => (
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
                          customerIdforContact:
                            route?.params?.custItem?.Customer?.id,
                          params: {
                            getContactFromStorage,
                            customerIdforContact:
                              route?.params?.custItem?.Customer?.id,
                            custinfoParam: true,
                          },
                        });
                      }}>
                      <Image
                        source={require('../../../assets/Images/contacts.png')}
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
                            size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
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
                    .map((it, index) => (
                      <View style={WoDetailsStyles.flexAdddetails} key={index}>
                        <View>
                          <View
                            style={{
                              marginTop: 4,
                            }}>
                            <View
                              style={{
                                flex: 1,
                              }}>
                              <View
                                style={{
                                  flex: 1,
                                  padding: 2,
                                  // paddingHorizontal: 5,
                                  height: 'auto',
                                  width: (WINDOWWIDTH * 95) / 100,
                                  borderWidth: 1,
                                  borderColor: Colors.TXTINPT,
                                  borderRadius: 8,
                                }}>
                                <View
                                  style={{
                                    flexDirection: 'row',
                                    justifyContent: 'space-between',
                                  }}>
                                  <View style={{flexDirection: 'row'}}>
                                    <View
                                      style={
                                        {
                                          // justifyContent: 'center',
                                          // alignItems: 'center',
                                        }
                                      }>
                                      <Image
                                        resizeMode="contain"
                                        source={require('../../../assets/Images/ChatUser.png')}
                                        style={styles.chatUserImageStyle(
                                          iconSize,
                                        )}
                                      />
                                    </View>

                                    <View>
                                      <View>
                                        {it?.name && (
                                          <View>
                                            <Text
                                              style={CreateWoUiStyles.headingTextNAME(
                                                fontSize,
                                              )}>
                                              {it?.name}
                                            </Text>
                                          </View>
                                        )}
                                      </View>
                                      <View>
                                        <Text
                                          style={CreateWoUiStyles.headingPhoneText(
                                            fontSize,
                                          )}>
                                          {it?.telephone}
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
                                      style={styles.callimageStyle(iconSize)}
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
                    ))}
              </View>
            )}
          </View>

          <AdditionalFields
            additionalFields={additionalFields}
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
                            sono: route?.params?.custItem?.id,
                            jobStatus: route?.params?.custItem?.status,
                            custNo: route?.params?.custItem?.Customer?.id,
                            customerName:
                              route?.params?.custItem?.Customer?.name,
                            action: Strings.WORKORDERNOTE,
                            navFalsey: true,
                          },
                          navigation: navigation,
                        });
                      }}>
                      <Image
                        resizeMode="contain"
                        source={require('../../../assets/Images/EditIcon.png')}
                        style={styles.editIconStyle(iconSize)}
                      />
                    </TouchableOpacity>
                    <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                      Notes
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => {
                      SubNavigation({
                        to: ADDEDITNOTE,
                        params: {
                          sono: route?.params?.custItem?.id,
                          jobStatus: route?.params?.custItem?.status,
                          interfacenumber:
                            route?.params?.custItem?.interfacenumber,
                          custNo: route?.params?.custItem?.Customer?.id,
                          customerName: route?.params?.custItem?.Customer?.name,
                          work_order_workflow_id: 0,
                          workorder_step_id: 0,
                          action: Strings.WORKORDERNOTE,
                          flag: true,
                          isCustomerNotes: true,
                          isWorkflowsAdd: true,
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
                            size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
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
                    ?.sort((a, b) => b.id - a.id)
                    .slice(0, 3)}
                  extraData={customerNotesData}
                  keyExtractor={item => item.id}
                  initialNumToRender={customerNotesData?.length}
                  renderItem={({item}) => (
                    <NotesItem
                      item={item}
                      params={route.params}
                      action={false}
                      // refresh={isFocused}
                      // selectedNoteId={selectedNoteId2}
                      // id={id}
                      when={handleDeletedCustomerNotePush}
                      isDetailsNotes={true}
                      isCustomerName={true}
                      // handleCustomerSelectedNoteId={
                      //   handleCustomerSelectedNoteId
                      // }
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
            handleModalContact={() => setCreateContactModal(false)}
            handleModal={createContactModal}
            cidNo={route?.params?.custItem?.Customer?.id}
            setNewContact={setNewContact}
          />

          <TagModal
            handlecolorModal={() => setColorModalVisible(!ColorModalVisible)}
            ColorModalVisible={ColorModalVisible}
          />

          {/* <ColorModal
            handlecolorModal={() => setColorModalVisible(false)}
            handleCloseModal={ColorModalVisible}
            navigation={navigation}
            serviceId={serviceId}
            equipmentId={route?.params?.equipmentId}
            workflowId={0}
            onNewTagPush={handleNewTagPush}
            handleClearAction={handleClearAction}
          /> */}

          <AddMemoryBoardNote
            ModalVisible={() => setAddMemoryBoardModalVisible(false)}
            handleModal={AddMemoryBoardModalVisible}
            navigation={navigation}
            mBoardProps={{
              sono: route?.custNo,
            }}
            customer={true}
            setIsInMemoryBoardState={() => setIsInMemoryBoard(true)}
          />
        </View>
      )}
    </ScrollView>
  );
};

export default CustInfo;

const styles = StyleSheet.create({
  editIconStyle: iconSize => ({
    height: increaseIconSize(18, iconSize),
    width: increaseIconSize(18, iconSize),
  }),
  chatBubbleImageStyle: iconSize => ({
    height: increaseIconSize(20, iconSize),
    width: increaseIconSize(20, iconSize),
    marginRight: 4,
  }),
  callImageStyle: iconSize => ({
    height: increaseIconSize(16, iconSize),
    width: increaseIconSize(16, iconSize),
    marginRight: 9,
  }),
  chatUserImageStyle: iconSize => ({
    height: increaseIconSize(30, iconSize),
    width: increaseIconSize(30, iconSize),
    marginRight: 5,
  }),
  MBoardImageStyle: iconSize => ({
    height: increaseIconSize(20, iconSize),
    width: increaseIconSize(20, iconSize),
    // tintColor: 'black',
    marginTop: 1,
  }),
  MBoardBlueStyle: iconSize => ({
    height: increaseIconSize(20, iconSize),
    width: increaseIconSize(20, iconSize),
    marginTop: 1,
  }),
  chatbubbleImageStyle: iconSize => ({
    height: increaseIconSize(20, iconSize),
    width: increaseIconSize(20, iconSize),
    tintColor: 'black',
  }),
  callimageStyle: iconSize => ({
    height: increaseIconSize(16, iconSize),
    width: increaseIconSize(16, iconSize),
    tintColor: 'black',
    marginTop: 4,
  }),
  locImageStyle: iconSize => ({
    height: increaseIconSize(20, iconSize),
    width: increaseIconSize(20, iconSize),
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
  imageicons: {marginRight: 8},
  singleIcon: {marginRight: 5, marginTop: 2},
});
