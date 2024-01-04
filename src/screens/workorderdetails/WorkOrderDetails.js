import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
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
import Loader from '../../utils/Loader';
import ColorModal from './ColorModal';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import TagNameModal from '../workorder/modals/tagdeletemodal/TagNameModal';
import {
  IconSizes,
  YEARMONTHDATE,
  SearchDimensions,
  FontsFamily,
  alignProps,
  FlexProps,
  FontsValues,
} from '../../utils/Values';
import Search from '../workorder/search/Search';
import {SubNavigation} from '../../navigation/SubNavigation';
import {
  EQUIPMENT,
  ADDEDITNOTE,
  NOTES,
  BOTTOM_TAB_NAVIGATION,
  WINDOWWIDTH,
  TWILIO_TOKEN,
  EMAIL,
  PASSWORD,
} from '../../utils/constants';
import {searchEquipmentFilter} from '../../utils/SearchUtils';
import {useIsFocused} from '@react-navigation/native';
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';
import db from '../../sqlDatabase/SqliteMainDb';
import NetInfo from '@react-native-community/netinfo';

import WOCommunicationList from './WOCommunicationList';
import {readMailsFromCust} from '../../services/AuthService';
import {Client} from '@twilio/conversations';
import SelectComTypeModal from './modals/SelectComTypeModal';
import AdditionalFields from './AdditionalFields/AdditionalFields';

const WorkOrderDetails = ({route, navigation}) => {
  const {sono, custNo, customerName, selectedNoteId, jobStatus, description} =
    route.params;

  const [selectedNoteId2, setSelectedNoteId2] = useState(null);
  const isFocused = useIsFocused();
  const [WoData, setWoData] = useState(null);
  const [DetailsExpanded, setDetailsExpanded] = React.useState(false);
  const [NotesExpanded, setNotesExpanded] = React.useState(false);
  const [EquipmentsExpanded, setEquipmentsExpanded] = React.useState(false);
  const [CommunicationsExpanded, setCommunicationsExpanded] =
    React.useState(false);
  const [TechniciansExpanded, setTechniciansExpanded] = React.useState(false);
  const [tagViewExpanded, settagViewExpanded] = React.useState(false);
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [workOrderList, setWorkOrderList] = React.useState([]);
  const [workOrderTechnician, setWorkOrderTechnician] = React.useState([]);
  const [workodrDetailsTags, setworkodrDetailsTags] = React.useState([]);
  const [workOrderAttachments, setWorkOrderAttachments] = React.useState('');
  const [woListforFilter, setWoListforFilter] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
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

  const [internetConnection, setinternetConnection] = React.useState(false);
  const [additionalFields, setAdditionalFields] = React.useState(false);
  const [additionalFieldsRes, setAdditionalFieldsRes] = React.useState([]);

  NetInfo.fetch().then(state => {
    setinternetConnection(state.isConnected);
  });
  const [dataArr, setDataArr] = React.useState([]);
  const [selComTypeModal, setSelComTypeModal] = React.useState(false);

  const funExpand = item => {
    switch (item) {
      case Strings.WODETAILSDETAILS:
        setDetailsExpanded(!DetailsExpanded);
        break;
      case Strings.WODETAILSNOTES:
        setNotesExpanded(!NotesExpanded);
        break;
      case 'Additional Fields':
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

  const NavigateToImage = it => {
    setImageModalVisible(true);
    SetWoImage(it);
    setWorkOrderAttachments(workOrderList?.attachments);
  };

  const searchFilterFunction = text => {
    searchEquipmentFilter(text, woListforFilter, setWorkOrderList, setSearch);
  };
  const handleNewTagPush = tag => {
    setworkodrDetailsTags(prevTags => [...prevTags, tag]);
    setServiceId('');
  };

  const handleDeletedNotePush = deletedNoteId => {
    setServiceOrderNotes(prevNotes =>
      prevNotes.filter(note => note.id !== deletedNoteId),
    );
  };

  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
  };

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

  const handlerClick = tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
  };

  const tagUpdated = value => {
    const updateTagArr = workodrDetailsTags?.filter(it => it.id !== value.id);
    setworkodrDetailsTags(updateTagArr);
  };

  const getWorkOrdersDetails = React.useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(sono, user, custNo);
    console.log(res, 'onlineDetails');
    setAdditionalFieldsRes(res?.WorkOrderDetails?.additional_fields);
    setId(user);
    setWorkOrderList(res?.WorkOrderDetails?.equipments);
    setWorkOrderTechnician(res?.WorkOrderDetails?.Technician);
    setworkodrDetailsTags(res?.WorkOrderDetails?.tags);
    setServiceOrderNotes(res?.notes);
    setPrevStatus(res?.WorkOrderDetails?.status);
    setWoListforFilter(res?.WorkOrderDetails?.equipments);
    setWoData(res);
    setLoading(false);
  }, [sono, custNo]);

  const DetailsScriptsFun = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await new Promise((resolve, reject) => {
        db.transaction(function (txn) {
          let data = {};
          txn.executeSql(
            'SELECT * from notes WHERE wrk_ord_nbr = ?',
            [sono],
            async function (tx, res) {
              const tempNotesArr = [];
              for (let i = 0; i < res.rows.length; i++) {
                const noteItem = res.rows.item(i);
                tempNotesArr.push(noteItem);
              }
              data.notes = tempNotesArr;
            },
          );
          txn.executeSql(
            'SELECT * from technician WHERE wrk_ord_nbr = ?',
            [sono],
            async function (tx, res) {
              const techArr = [];
              for (let i = 0; i < res.rows.length; i++) {
                techArr.push(res.rows.item(i));
              }
              data.technician = techArr;
            },
          );

          txn.executeSql(
            'SELECT * from customer WHERE customer_id = ?',
            [custNo],
            async function (tx, res) {
              let customerArr = {};
              for (let i = 0; i < res.rows.length; i++) {
                customerArr = res.rows.item(i);
              }
              data.customer = customerArr;
            },
          );

          txn.executeSql(
            'SELECT * from tag WHERE work_order_id = ?',
            [sono],
            async function (tx, res) {
              const tagArr = [];
              for (let i = 0; i < res.rows.length; i++) {
                tagArr.push(res.rows.item(i));
              }
              data.tags = tagArr;
              resolve(data);
            },
          );
        });
      });
      setWorkOrderList(data?.WorkOrderDetails?.equipments);
      setWorkOrderTechnician(data?.Technician);
      setworkodrDetailsTags(data?.tags);
      setServiceOrderNotes(data?.notes);
      setPrevStatus(jobStatus);
      setWoListforFilter(data?.WorkOrderDetails?.equipments);
      setWoData(data);
      setLoading(false);
    } catch (error) {}
  }, [custNo, jobStatus, sono]);

  const getConverstaionList = useCallback(async () => {
    setLoading(true);
    const Ttoken = await getUserFromStorageAsync(TWILIO_TOKEN);
    const client = TwilioClient(Ttoken);
    const conversationList = (await client.getSubscribedConversations()).items;
    let inpObj = {
      user: EMAIL,
      password: PASSWORD,
    };
    const res = await readMailsFromCust(inpObj);
    let emailArr = res?.data?.emails?.sort(
      (a, b) => new Date(b.date) - new Date(a.date),
    );
    emailArr = emailArr === undefined ? [] : emailArr;
    const conversationArr = conversationList.sort(
      (a, b) => new Date(b.dateCreated) - new Date(a.dateCreated),
    );
    let communicationArr = [...conversationArr, ...emailArr];
    setDataArr(communicationArr);
    setLoading(false);
  }, []);

  const TwilioClient = Ttoken => {
    return new Client(Ttoken);
  };
  useEffect(() => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
    setSearch('');
    getConverstaionList();
    getWorkOrdersDetails();
    setSelectedNoteId2(selectedNoteId);
  }, [
    getConverstaionList,
    getWorkOrdersDetails,
    internetConnection,
    isFocused,
    selectedNoteId,
    DetailsScriptsFun,
  ]);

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
        <Loader />
      </View>
    );
  }

  return (
    <ScrollView style={WoDetailsStyles.mainView}>
      {loading ? (
        <View style={WoDetailsStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <View pointerEvents={jobStatus === 'Completed' ? 'none' : 'auto'}>
          <Collapse
            isExpanded={!DetailsExpanded}
            onToggle={isExpanded => setDetailsExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSDETAILS)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View
                    style={{
                      flex: 1,
                      flexDirection: FlexProps.DIRECTIONROW,
                      justifyContent: 'space-between',
                    }}>
                    <View
                      style={{
                        flexDirection: FlexProps.DIRECTIONROW,
                        //justifyContent: 'space-between',
                      }}>
                      <Image
                        source={require('../../assets/Images/Union.png')}
                        style={WoDetailsStyles.newVectorIcon}
                      />
                      <Text style={WoDetailsStyles.headerTextStyle2}>
                        {Strings.DETAILS}
                      </Text>
                      <Icon
                        name={
                          !DetailsExpanded
                            ? Strings.ARROWUP
                            : Strings.CHEVRONDOWNOUTLINE
                        }
                        size={IconSizes.VERYSMALL}
                        color={Colors.shadow}
                        style={{marginTop: 4, marginRight: 7}}
                      />
                    </View>

                    <Icon
                      name={'location'}
                      size={IconSizes.SMALL}
                      color={Colors.gray}
                      style={{marginTop: 2, marginRight: 7}}
                    />
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={WoDetailsStyles.detailsMainView}>
                <View style={WoDetailsStyles.servicedateView}>
                  <Text style={WoDetailsStyles.WOtypeTxt}>Customer Name :</Text>
                  <Text style={WoDetailsStyles.servicetypeText}>
                    {WoData && WoData.WorkOrderDetails
                      ? WoData.WorkOrderDetails.Customer.name
                      : ''}
                  </Text>
                </View>
              </View>

              <View style={WoDetailsStyles.detailsMainView}>
                <View style={WoDetailsStyles.servicedateView}>
                  <Text style={WoDetailsStyles.WOtypeTxt}>Date and Time :</Text>
                  <Text style={WoDetailsStyles.servicetypeText}>
                    {WoData && WoData.WorkOrderDetails
                      ? moment(WoData.WorkOrderDetails.request_date).format(
                          YEARMONTHDATE.MMDDYYYY,
                        )
                      : ''}
                  </Text>
                </View>
              </View>

              <View style={WoDetailsStyles.detailsMainView}>
                <View style={WoDetailsStyles.servicedateView}>
                  <Text style={WoDetailsStyles.WOtypeTxt}>
                    {Strings.WOTYPE}
                  </Text>
                  <Text style={WoDetailsStyles.servicetypeText}>
                    {WoData && WoData.WorkOrderDetails
                      ? WoData.WorkOrderDetails.problem_code
                      : ''}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => {
                    setColorModalVisible(true);
                    setServiceId(sono);
                  }}>
                  <View style={WoDetailsStyles.DetailsRighttagView}>
                    <Text style={WoDetailsStyles.DetailsRightTagTxt}>
                      {Strings.TAGS}
                    </Text>
                    <Image
                      source={require('../../assets/Images/addround.png')}
                      style={WoDetailsStyles.DetailsAddImage}
                    />
                  </View>
                </TouchableOpacity>
              </View>

              <View style={WoDetailsStyles.DetailsTagsView}>
                {workodrDetailsTags?.slice(0, 4).map(it => (
                  <TouchableOpacity
                    onLongPress={() => handlerLongClick(it)}
                    onPress={() => handlerClick(it)}>
                    <View style={WoDetailsStyles.tagNameView} key={it.id}>
                      <Text
                        style={[
                          WoDetailsStyles.tagnameColorStyle,
                          {backgroundColor: it.color},
                        ]}>
                        {it.name && it.name.length > 8
                          ? it.name.substring(0, 8)
                          : it.name || 'Empty'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
                {workodrDetailsTags?.length > 4 && !tagViewExpanded && (
                  <TouchableOpacity onPress={() => settagViewExpanded(true)}>
                    <Image
                      source={require('../../assets/Images/elipsehorizontal.png')}
                      style={WoDetailsStyles.threedots}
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
                                  WoDetailsStyles.tagnameColorStyle,
                                  {backgroundColor: it.color},
                                ]}>
                                {it.name && it.name.length > 8
                                  ? it.name.substring(0, 8)
                                  : it.name || 'Empty'}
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
                              size={IconSizes.MEDIUM}
                              color={Colors.black2}
                              style={WoDetailsStyles.chevronUpIcon}
                            />
                          </TouchableOpacity>
                        )}
                      </View>
                    ),
                  )}
                </View>
              )}

              <View style={WoDetailsStyles.descriptionView}>
                <Text style={WoDetailsStyles.WOtypeTxt}>
                  Description :
                  <Text style={WoDetailsStyles.descTxt}>
                    {WoData?.WorkOrderDetails?.description}
                  </Text>
                </Text>
              </View>

              <View style={WoDetailsStyles.descriptionView}>
                <Text style={WoDetailsStyles.WOtypeTxt}>Techs :</Text>
              </View>
              <View
                style={{
                  paddingHorizontal: 14,
                  marginTop: 4,
                  flexDirection: 'row',
                }}>
                <View
                  style={{
                    flexDirection: 'row',
                    height: 42,
                    width: 140,
                    borderWidth: 1,
                    borderColor: '#CCCCCC',
                    alignItems: 'center',
                    borderRadius: 5,
                    justifyContent: 'space-evenly',
                  }}>
                  <Image
                    source={require('../../assets/Images/customerImg.png')}
                    style={{height: 24, width: 24}}
                  />
                  <Text numberOfLines={1} style={WoDetailsStyles.WOtypeTxttech}>
                    {workOrderTechnician?.name}
                  </Text>
                </View>
              </View>

              {/* <View style={WoDetailsStyles.descriptionView}>
                <Text style={WoDetailsStyles.WOtypeTxt}>
                  Reason :
                  <Text style={WoDetailsStyles.descTxt}>
                    {WoData?.WorkOrderDetails?.description}
                  </Text>
                </Text>
              </View> */}

              {/* <View style={WoDetailsStyles.bottomView} /> */}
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
                    {/* <Icon
                      name={
                        !EquipmentsExpanded
                          ? Strings.CHEVRONDOWNOUTLINE
                          : Strings.CHEVRONFORWARDOUTLINE
                      }
                      size={IconSizes.LARGE}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconStyle}
                    /> */}
                    <Image
                      source={require('../../assets/Images/Vector.png')}
                      style={WoDetailsStyles.newVectorEqptIcon}
                    />
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      {Strings.EQUIPMENTS} ({workOrderList?.length})
                    </Text>
                    <Icon
                      name={
                        !EquipmentsExpanded
                          ? Strings.ARROWUP
                          : Strings.CHEVRONDOWNOUTLINE
                      }
                      size={IconSizes.VERYSMALL}
                      color={Colors.shadow}
                      style={{marginTop: 4, marginLeft: 4}}
                    />
                  </View>

                  <View
                    style={{
                      alignSelf: alignProps.ITEMSCENTER,
                      marginRight: 7,
                      flexDirection: 'row',
                    }}>
                    <Icon
                      name={'add'}
                      size={IconSizes.LARGE}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconStyle}
                    />
                    <TouchableOpacity
                      onPress={() => {
                        SubNavigation({
                          to: EQUIPMENT,
                          params: {woId: sono, custId: custNo},
                          navigation: navigation,
                        });
                      }}>
                      <Image
                        source={require('../../assets/Images/ForwardArrow.png')}
                        style={{marginTop: 5, height: 20, marginLeft: 5}}
                      />
                    </TouchableOpacity>
                    {/* <Icon
                      name={
                        !EquipmentsExpanded
                          ? Strings.CHEVRONDOWNOUTLINE
                          : Strings.CHEVRONFORWARDOUTLINE
                      }
                      size={IconSizes.LARGE}
                      color={Colors.shadow}
                      style={{marginTop: 2, marginLeft: 4}}
                    /> */}
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View>
                <Search
                  onChangeText={text => searchFilterFunction(text)}
                  placeholder={Strings.SEARCHEQPT}
                  placeholderTextColor={Colors.detailsSearch}
                  value={search}
                  width={(WINDOWWIDTH * 95) / 100}
                  height={SearchDimensions.HEIGHT}
                  backgroundColor={Colors.searchbgColor}
                  inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
                  borderBottomWidth={2}
                  borderBottomColor={Colors.shadowColor}
                  isIconVisible={true}
                  iconColor={Colors.iconColor}
                />
              </View>
              {WoData &&
              WoData?.WorkOrderDetails &&
              workOrderList?.length > 0 ? (
                <View>
                  {workOrderList?.slice(0, 3).map(item => (
                    <View
                      style={{
                        justifyContent: 'center',
                        alignItems: 'center',
                        marginTop: 7,
                      }}>
                      <View
                        style={{
                          borderWidth: 1,
                          borderColor: Colors.grey45,
                          width: (WINDOWWIDTH * 97) / 100,
                          borderRadius: 5,
                        }}>
                        <TouchableOpacity
                          onPress={() => {
                            navigation.navigate(
                              Strings.TOP_EQUIP_TABS_NAVIGATION,
                              {
                                screen: Strings.EQUIPMENT_INFO,
                                params: {equipmentName: item.equipment_name},
                              },
                            );
                          }}>
                          <View style={WoDetailsStyles.eqptMainView}>
                            <View>
                              <View>
                                <Text
                                  numberofLines={1}
                                  style={WoDetailsStyles.eqptTxtView}>
                                  {item.equipment_name}
                                </Text>
                              </View>
                            </View>
                            <View style={WoDetailsStyles.srNoView}>
                              <TouchableOpacity
                                onPress={() => {
                                  setColorModalVisible(true);
                                  setEquipmentId(item?.alternate_equipment);
                                }}>
                                <View style={WoDetailsStyles.tagImgView}>
                                  <Text style={WoDetailsStyles.tagImgTxt}>
                                    {Strings.TAGS}
                                  </Text>
                                  <Image
                                    source={require('../../assets/Images/addround.png')}
                                    style={WoDetailsStyles.addImgWhite}
                                  />
                                </View>
                              </TouchableOpacity>
                            </View>
                          </View>

                          <View style={WoDetailsStyles.srmodalMainView}>
                            <View style={WoDetailsStyles.modalView}>
                              <Text
                                numberofLines={1}
                                style={WoDetailsStyles.srTxtView}>
                                {Strings.SERIAL}
                              </Text>
                              <Text style={WoDetailsStyles.modalserialop}>
                                {item.serial_number}
                              </Text>
                            </View>

                            <View style={WoDetailsStyles.modalRightView}>
                              <Text style={WoDetailsStyles.eqptmodalTxtView}>
                                {Strings.MODAL}
                              </Text>
                              <Text style={WoDetailsStyles.modaloutput}>
                                {item.equipment_modal}
                              </Text>
                            </View>
                          </View>
                        </TouchableOpacity>

                        <View>
                          <View style={WoDetailsStyles.imagesView}>
                            <View style={WoDetailsStyles.apiImage}>
                              {item.attachments.slice(0, 5).map(it => (
                                <View style={WoDetailsStyles.imageLeft}>
                                  <TouchableOpacity
                                    onPress={() => NavigateToImage(it)}>
                                    <Image
                                      key={it.ID}
                                      source={{uri: it.thumbnail}}
                                      style={WoDetailsStyles.imageStyle}
                                    />
                                  </TouchableOpacity>
                                </View>
                              ))}
                              <View>
                                {item.attachments.length > 5 &&
                                  !imageViewExpanded && (
                                    <TouchableOpacity
                                      onPress={() =>
                                        setimageViewExpanded(true)
                                      }>
                                      <Image
                                        source={require('../../assets/Images/elipsehorizontal.png')}
                                        style={WoDetailsStyles.imagethreedots}
                                      />
                                    </TouchableOpacity>
                                  )}
                              </View>
                            </View>
                          </View>
                        </View>
                        {imageViewExpanded && item.attachments.length > 1 && (
                          <View style={WoDetailsStyles.imagetagView}>
                            {chunkArray(item.attachments.slice(6), 6).map(
                              (chunk, rowIndex) => (
                                <View
                                  key={rowIndex}
                                  style={WoDetailsStyles.expandedView}>
                                  {chunk.map((it, index) => (
                                    <View style={WoDetailsStyles.specfImg}>
                                      <TouchableOpacity
                                        onPress={() => NavigateToImage(it)}>
                                        <Image
                                          key={it.ID}
                                          source={{uri: it.thumbnail}}
                                          style={WoDetailsStyles.imageStyle}
                                        />
                                      </TouchableOpacity>
                                    </View>
                                  ))}
                                  {rowIndex ===
                                    chunkArray(item.attachments.slice(5), 5)
                                      .length -
                                      1 && (
                                    <TouchableOpacity
                                      onPress={() =>
                                        setimageViewExpanded(false)
                                      }>
                                      <Icon
                                        name={Strings.CHEVRONUPOUTLINE}
                                        size={IconSizes.MEDIUM}
                                        color={Colors.black2}
                                        style={WoDetailsStyles.upicon}
                                      />
                                    </TouchableOpacity>
                                  )}
                                </View>
                              ),
                            )}
                          </View>
                        )}
                        {/* <View style={WoDetailsStyles.lineCenterView}>
                        <View style={WoDetailsStyles.notelineView} />
                      </View> */}
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={WoDetailsStyles.noeqptTxt}>
                  {Strings.NOEQUIPMENTS}
                </Text>
              )}
            </CollapseBody>
          </Collapse>
          {/* <View style={WoDetailsStyles.spacingView} /> */}
          <Collapse
            isExpanded={!NotesExpanded}
            onToggle={isExpanded => setNotesExpanded(isExpanded)}>
            <CollapseHeader>
              <View style={WoDetailsStyles.notes}>
                <TouchableOpacity
                  onPress={() => funExpand(Strings.WODETAILSNOTES)}
                  style={WoDetailsStyles.collapseHeaderView}>
                  <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                    <View
                      style={{
                        flex: 1,
                        flexDirection: FlexProps.DIRECTIONROW,
                        // padding: 4,
                        // justifyContent: 'center',
                        // alignItems: 'center',
                        // marginLeft: 7,
                      }}>
                      {/* <Icon
                        name={
                          !NotesExpanded
                            ? Strings.CHEVRONDOWNOUTLINE
                            : Strings.CHEVRONFORWARDOUTLINE
                        }
                        size={IconSizes.LARGE}
                        color={Colors.shadow}
                        style={WoDetailsStyles.iconStyle}
                      /> */}
                      <Image
                        source={require('../../assets/Images/EditIcon.png')}
                        style={WoDetailsStyles.newPencilIcon}
                      />
                      <Text
                        style={{
                          fontFamily: FontsFamily.SOFIAPROBOLD,
                          fontSize: FontsValues.MEDIUM,
                          color: Colors.shadow,
                          paddingLeft: 8,
                          marginTop: 1,
                        }}>
                        {Strings.NOTES} ({serviceOrderNotes?.length})
                      </Text>
                      <Icon
                        name={
                          !NotesExpanded
                            ? Strings.ARROWUP
                            : Strings.CHEVRONDOWNOUTLINE
                        }
                        size={IconSizes.VERYSMALL}
                        color={Colors.shadow}
                        style={{marginTop: 4, marginLeft: 4}}
                      />
                    </View>
                    <View>
                      <View
                        style={{
                          alignSelf: alignProps.ITEMSCENTER,
                          marginRight: 7,
                          flexDirection: 'row',
                        }}>
                        <TouchableOpacity
                          onPress={() => {
                            SubNavigation({
                              to: ADDEDITNOTE,
                              params: {
                                sono: sono,
                                jobStatus: prevStatus,
                                custNo: custNo,
                                customerName: customerName,
                                work_order_workflow_id: 0,
                                workorder_step_id: 0,
                                action: Strings.WORKORDERNOTE,
                                flag: true,
                                // navBack: true,
                              },
                              navigation: navigation,
                            });
                          }}>
                          <Icon
                            name={'add'}
                            size={IconSizes.LARGE}
                            color={Colors.shadow}
                            style={WoDetailsStyles.iconStyle}
                          />
                        </TouchableOpacity>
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
                              },
                              navigation: navigation,
                            });
                          }}>
                          <Image
                            source={require('../../assets/Images/ForwardArrow.png')}
                            style={{marginTop: 5, height: 20, marginLeft: 5}}
                          />
                        </TouchableOpacity>
                        {/* <Icon
                          name={
                            !NotesExpanded
                              ? Strings.CHEVRONDOWNOUTLINE
                              : Strings.CHEVRONFORWARDOUTLINE
                          }
                          size={IconSizes.LARGE}
                          color={Colors.shadow}
                          style={{marginTop: 2, marginLeft: 4}}
                        /> */}
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>
            </CollapseHeader>
            <CollapseBody>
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
                    refresh={isFocused}
                    selectedNoteId={selectedNoteId2}
                    id={id}
                    when={handleDeletedNotePush}
                  />
                )}
              />
            </CollapseBody>
          </Collapse>
          {/* <View style={WoDetailsStyles.spacingView} /> */}
          <Collapse
            isExpanded={!CommunicationsExpanded}
            onToggle={isExpanded => setCommunicationsExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSCOMMUNICATIONS)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    {/* <Icon
                      name={
                        !CommunicationsExpanded
                          ? Strings.CHEVRONDOWNOUTLINE
                          : Strings.CHEVRONFORWARDOUTLINE
                      }
                      size={IconSizes.LARGE}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconStyle}
                    /> */}

                    <Image
                      source={require('../../assets/Images/ChatsImg.png')}
                      style={{
                        marginTop: 5.5,
                        height: 19,
                        width: 20,
                        marginLeft: 10,
                      }}
                    />
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      {Strings.COMMUNICATION}
                    </Text>
                    <Icon
                      name={
                        !CommunicationsExpanded
                          ? Strings.ARROWUP
                          : Strings.CHEVRONDOWNOUTLINE
                      }
                      size={IconSizes.VERYSMALL}
                      color={Colors.shadow}
                      style={{marginTop: 5, marginLeft: 4}}
                    />
                  </View>
                  <View
                    style={{
                      alignSelf: alignProps.ITEMSCENTER,
                      marginRight: 7,
                      flexDirection: 'row',
                    }}>
                    <TouchableOpacity
                      onPress={() => setSelComTypeModal(!selComTypeModal)}>
                      <Icon
                        name={'add'}
                        size={IconSizes.LARGE}
                        color={Colors.shadow}
                        style={WoDetailsStyles.iconStyle}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                          screen: Strings.COMMUNICATION,
                          params: {ConArr: dataArr},
                        })
                      }>
                      <Image
                        source={require('../../assets/Images/ForwardArrow.png')}
                        style={{marginTop: 5, height: 20, marginLeft: 5}}
                      />
                    </TouchableOpacity>
                  </View>
                  {/* <View style={WoDetailsStyles.communicationIcn}>
                    <TouchableOpacity
                      style={WoDetailsStyles.imageIconView}
                      onPress={() => setSelComTypeModal(!selComTypeModal)}>
                      <Image
                        source={require('../../assets/Images/AddMain.png')}
                        style={WoDetailsStyles.addNoteIcon}
                      />
                      <TouchableOpacity />

                      <TouchableOpacity
                        onPress={() =>
                          navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                            screen: Strings.COMMUNICATION,
                            params: {ConArr: dataArr},
                          })
                        }>
                        <Image
                          source={require('../../assets/Images/ForwardArrow.png')}
                          styles={{marginTop: 33}}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() =>
                          funExpand(Strings.WODETAILSCOMMUNICATIONS)
                        }>
                        <Icon
                          name={
                            !CommunicationsExpanded
                              ? Strings.CHEVRONDOWNOUTLINE
                              : Strings.CHEVRONFORWARDOUTLINE
                          }
                          size={IconSizes.LARGE}
                          color={Colors.shadow}
                        />
                      </TouchableOpacity>
                    </TouchableOpacity>
                  </View> */}
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <WOCommunicationList
                navigation={navigation}
                dataArr={dataArr.slice(0, 3)}
              />
            </CollapseBody>
          </Collapse>
          <View style={WoDetailsStyles.spacingView} />
          {/* <Collapse
            isExpanded={!TechniciansExpanded}
            onToggle={isExpanded => setTechniciansExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSTECHNICIANS)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    <Icon
                      name={
                        !TechniciansExpanded
                          ? Strings.CHEVRONDOWNOUTLINE
                          : Strings.CHEVRONFORWARDOUTLINE
                      }
                      size={IconSizes.LARGE}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconStyle}
                    />
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      {Strings.TECHNICIANS}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View>
                <View style={WoDetailsStyles.technicianView}>
                  <Image
                    source={require('../../assets/Images/customerImg.png')}
                    style={WoDetailsStyles.avatarView}
                  />
                  <Text style={WoDetailsStyles.techNameTxt}>
                    {workOrderTechnician?.name}
                  </Text>
                </View>
                <View style={WoDetailsStyles.techDescView}>
                  <Text style={WoDetailsStyles.techdescTxt}>
                    {workOrderTechnician?.description}
                  </Text>
                </View>
                <View style={WoDetailsStyles.callchatView}>
                  <TouchableOpacity>
                    <View style={WoDetailsStyles.callChat}>
                      <Image
                        source={require('../../assets/Images/Calling.png')}
                        style={WoDetailsStyles.callChatImg}
                      />
                      <Text style={WoDetailsStyles.callchatTxt}>
                        {Strings.CALL}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity>
                    <View style={WoDetailsStyles.callChat}>
                      <Image
                        source={require('../../assets/Images/chatImg.png')}
                        style={WoDetailsStyles.callChatImg}
                      />
                      <Text style={WoDetailsStyles.callchatTxt}>
                        {Strings.MESSAGE}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
              <View style={WoDetailsStyles.bottomView} />
            </CollapseBody>
          </Collapse> */}
          <ColorModal
            handlecolorModal={() => setColorModalVisible(false)}
            handleCloseModal={ColorModalVisible}
            navigation={navigation}
            serviceId={serviceId}
            equipmentId={equipmentId}
            workflowId={workflowId}
            onNewTagPush={handleNewTagPush}
            handleClearAction={handleClearAction}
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
        </View>
      )}
    </ScrollView>
  );
};

export default WorkOrderDetails;
