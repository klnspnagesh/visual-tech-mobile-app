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
  SearchDimensions,
  FontsFamily,
  FlexProps,
} from '../../utils/Values';
import Search from '../workorder/search/Search';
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
  CREATEEQUIPMENT,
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
import EquipmentCard from '../equipment/components/EquipmentCard';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';

const WorkOrderDetails = ({route, navigation}) => {
  const {sono, custNo, customerName, selectedNoteId, jobStatus} = route.params;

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
  const [workOrderAttachments] = React.useState('');
  const [woListforFilter, setWoListforFilter] = React.useState([]);
  const [search, setSearch] = React.useState('');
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
  const [internetconnection, setinternetconnection] = React.useState('');

  const handleDetailsSelectedNoteId = noteId => {
    setSelectedNoteId2(noteId);
  };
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

  const tagUpdated = value => {
    const updateTagArr = workodrDetailsTags?.filter(it => it.id !== value.id);
    setworkodrDetailsTags(updateTagArr);
  };

  const networkConnection = async () => {
    const network = await InternetConnectionCheck();
    setinternetconnection(network);
  };
  React.useEffect(() => {
    networkConnection();
  }, []);

  const getWorkOrdersDetails = React.useCallback(async () => {
    setLoading(true);
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(sono, user, custNo);

    setAdditionalFieldsRes(res?.WorkOrderDetails?.additional_fields);
    setId(user);
    setWorkOrderList(
      !isConnected ? res?.WorkOrderDetails?.equipments : res?.equipments,
    );
    setWorkOrderTechnician(res?.WorkOrderDetails?.Technician);
    setworkodrDetailsTags(res?.WorkOrderDetails?.tags);
    setServiceOrderNotes(
      !isConnected ? res?.WorkOrderDetails?.notes : res?.notes,
    );
    // setServiceOrderNotes(res?.WorkOrderDetails?.notes);
    setWoDetails(res?.WorkOrderDetails);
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
          let dataObj = {};
          txn.executeSql(
            'SELECT * from notes WHERE wrk_ord_nbr = ?',
            [sono],
            async function (tx, res) {
              const tempNotesArr = [];
              for (let i = 0; i < res.rows.length; i++) {
                const noteItem = res.rows.item(i);
                tempNotesArr.push(noteItem);
              }
              dataObj.notes = tempNotesArr;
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
              dataObj.technician = techArr;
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
              dataObj.customer = customerArr;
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
              dataObj.tags = tagArr;
              resolve(dataObj);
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

  React.useEffect(() => {
    (async () => {
      try {
        let getSelected = await getUserFromStorageAsync('SelectedNoteId');
        setSelectedNoteId2(getSelected);
      } catch (error) {}
    })();
  }, [isFocused, setSelectedNoteId2]);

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
  ]);

  const refreshnewEquipment = equipment => {};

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
                    <View
                      style={{
                        flexDirection: FlexProps.DIRECTIONROW,
                      }}>
                      <Image
                        source={require('../../assets/Images/Union.png')}
                        style={WoDetailsStyles.newVectorIcon}
                      />
                      <Text style={WoDetailsStyles.headerTextStyle2}>
                        Details
                      </Text>
                      <Icon
                        name={
                          !DetailsExpanded
                            ? Strings.ARROWUP
                            : Strings.CHEVRONDOWNOUTLINE
                        }
                        size={IconSizes.VERYSMALL}
                        color={Colors.shadow}
                        style={WoDetailsStyles.iconsView}
                      />
                    </View>
                    {woDetails?.latitude && woDetails?.longitude ? (
                      <TouchableOpacity
                        onPress={() =>
                          Linking.openURL(
                            `google.navigation:q=${woDetails?.latitude}+${woDetails?.longitude}`,
                          )
                        }>
                        <Image
                          source={require('../../assets/Images/location_main.png')}
                          style={styles.locationDetailsIconFigma}
                        />
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity>
                        <Image
                          source={require('../../assets/Images/Navigation-Button.png')}
                          style={styles.locationDetailsIconFigma}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={WoDetailsStyles.detailsMainView}>
                <View style={WoDetailsStyles.servicedateView}>
                  <Text style={WoDetailsStyles.WOtypeTxt}>Customer Name :</Text>
                  {internetconnection ? (
                    <Text style={WoDetailsStyles.servicetypeText}>
                      {WoData && WoData.WorkOrderDetails
                        ? WoData.WorkOrderDetails.Customer.name
                        : ''}
                    </Text>
                  ) : (
                    <Text style={WoDetailsStyles.servicetypeText}>
                      {WoData && WoData.WorkOrderDetails
                        ? WoData.WorkOrderDetails.Customer.name
                        : ''}
                    </Text>
                  )}
                </View>
              </View>

              <View style={WoDetailsStyles.detailsMainView}>
                <View style={WoDetailsStyles.servicedateView}>
                  <Text style={WoDetailsStyles.WOtypeTxt}>
                    {Strings.DETAILSDATEANDTIME}
                  </Text>
                  <Text style={WoDetailsStyles.servicetypeText}>
                    {WoData && WoData.WorkOrderDetails
                      ? moment(WoData.WorkOrderDetails.request_date).format(
                          'h:mm A [on] MM/DD/YY',
                        )
                      : ''}
                  </Text>
                </View>
              </View>

              <View style={WoDetailsStyles.detailsMainView}>
                <View>
                  {woDetails?.latitude && woDetails?.longitude ? (
                    <TouchableOpacity
                      onPress={() =>
                        Linking.openURL(
                          `google.navigation:q=${woDetails.latitude}+${woDetails.longitude}`,
                        )
                      }>
                      <View>
                        <Text style={Workorderstyles.addresstext}>
                          {WoData?.WorkOrderDetails?.Customer?.address?.street_1
                            ? `${WoData?.WorkOrderDetails?.Customer?.address?.street_1}, `
                            : ''}
                          {WoData?.WorkOrderDetails?.Customer?.address?.city
                            ? `${WoData?.WorkOrderDetails?.Customer?.address?.city} `
                            : ''}
                        </Text>
                        <Text style={Workorderstyles.addresstext}>
                          {WoData.WorkOrderDetails.Customer?.address?.state
                            ? `${WoData.WorkOrderDetails.Customer.address.state}, `
                            : ''}
                          {WoData.WorkOrderDetails.Customer?.address?.zip
                            ? `${WoData.WorkOrderDetails.Customer.address.zip}`
                            : ''}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ) : (
                    <View>
                      <Text style={Workorderstyles.noaddresstext}>
                        {WoData?.WorkOrderDetails?.Customer?.address?.street_1
                          ? `${WoData?.WorkOrderDetails?.Customer?.address?.street_1}, `
                          : ''}
                        {WoData?.WorkOrderDetails?.Customer?.address?.city
                          ? `${WoData?.WorkOrderDetails?.Customer?.address?.city} `
                          : ''}
                      </Text>
                      <Text style={Workorderstyles.noaddresstext}>
                        {WoData?.WorkOrderDetails?.Customer?.address?.state
                          ? `${WoData?.WorkOrderDetails?.Customer?.address?.state}, `
                          : ''}
                        {WoData?.WorkOrderDetails?.Customer?.address?.zip
                          ? `${WoData?.WorkOrderDetails?.Customer?.address?.zip}`
                          : ''}
                      </Text>
                    </View>
                  )}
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
                          : it.name || EMPTY}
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
              <View style={WoDetailsStyles.techsView}>
                <View style={WoDetailsStyles.techsborderView}>
                  <Image
                    source={require('../../assets/Images/customerImg.png')}
                    style={WoDetailsStyles.techImageView}
                  />
                  <Text numberOfLines={1} style={WoDetailsStyles.WOtypeTxttech}>
                    {workOrderTechnician?.name}
                  </Text>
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
                    <Image
                      source={require('../../assets/Images/Vector.png')}
                      style={WoDetailsStyles.newVectorEqptIcon}
                    />
                    <View>
                      <Text style={WoDetailsStyles.headerTextStyle}>
                        {Strings.EQUIPMENTS} ({workOrderList?.length})
                      </Text>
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
                              sono: route.params.sono,
                              jobStatus: route.params.jobStatus,
                              custNo: route.params.custNo,
                              customerName: route.params.customerName,
                              equipmentName: 'Ac Unit',
                              equipmentId: '',
                              id: id,
                              isCameraIconNotRequiard: true,
                              route: newRoute,
                            },
                            navigation: navigation,
                          });
                        }}>
                        {workOrderList?.length > 0 ? (
                          <Text style={WoDetailsStyles.OpenPageStyle}>
                            {Strings.OPENPAGE}
                          </Text>
                        ) : (
                          ''
                        )}
                      </TouchableOpacity>
                    </View>
                    <Icon
                      name={
                        !EquipmentsExpanded
                          ? Strings.ARROWUP
                          : Strings.CHEVRONDOWNOUTLINE
                      }
                      size={IconSizes.VERYSMALL}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconsView}
                    />
                  </View>

                  <View style={WoDetailsStyles.eqptViewlatest}>
                    <TouchableOpacity
                      onPress={() =>
                        SubNavigation({
                          to: CREATEEQUIPMENT,
                          navigation: navigation,
                          params: {
                            sono: route.params.sono,
                            jobStatus: route.params.jobStatus,
                            custNo: route.params.custNo,
                            customerName: route.params.customerName,
                            work_order_workflow_id: 0,
                            workorder_step_id: 0,
                            refreshnewEquipment: refreshnewEquipment,
                          },
                        })
                      }>
                      <Icon
                        name={Strings.ADDPLUS}
                        size={IconSizes.LARGE}
                        color={Colors.shadow}
                        style={WoDetailsStyles.iconStyle}
                      />
                    </TouchableOpacity>
                    {/* <TouchableOpacity
                      onPress={() => {
                        const newRoute = {...route};
                        delete newRoute?.params?.attachment;
                        delete newRoute?.params?.cookies;
                        SubNavigation({
                          to: EQUIPMENT,
                          params: {
                            woId: sono,
                            custId: custNo,
                            sono: route.params.sono,
                            jobStatus: route.params.jobStatus,
                            custNo: route.params.custNo,
                            customerName: route.params.customerName,
                            equipmentName: 'Ac Unit',
                            equipmentId: '',
                            id: id,
                            isCameraIconNotRequiard: true,
                            route: newRoute,
                          },
                          navigation: navigation,
                        });
                      }}>
                      <Image
                        source={require('../../assets/Images/ForwardArrow.png')}
                        style={WoDetailsStyles.forwardArrowView}
                      />
                    </TouchableOpacity> */}
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={WoDetailsStyles.searchTop}>
                <Search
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
                />
              </View>
              {WoData &&
              WoData?.WorkOrderDetails &&
              workOrderList?.length > 0 ? (
                <View>
                  {workOrderList
                    ?.sort(
                      (a, b) =>
                        new Date(b.created_date) - new Date(a.created_date),
                    )
                    .slice(0, 3)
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
                        route={route}
                      />
                    ))}
                </View>
              ) : (
                <Text style={WoDetailsStyles.noeqptTxt}>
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
                            },
                            navigation: navigation,
                          });
                        }}>
                        <Image
                          source={require('../../assets/Images/EditIcon.png')}
                          style={WoDetailsStyles.newPencilIcon}
                        />
                      </TouchableOpacity>
                      <View>
                        <Text style={WoDetailsStyles.collapseNotes}>
                          {Strings.NOTES} ({serviceOrderNotes?.length})
                        </Text>
                        {/* <TouchableOpacity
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
                          {serviceOrderNotes?.length > 0 ? (
                            <Text style={WoDetailsStyles.OpenPageStyle}>
                              {Strings.OPENPAGE}
                            </Text>
                          ) : (
                            ''
                          )}
                        </TouchableOpacity> */}
                      </View>
                      <Icon
                        name={
                          !NotesExpanded
                            ? Strings.ARROWUP
                            : Strings.CHEVRONDOWNOUTLINE
                        }
                        size={IconSizes.VERYSMALL}
                        color={Colors.shadow}
                        style={WoDetailsStyles.iconsView}
                      />
                    </View>
                    <View>
                      <View style={WoDetailsStyles.communicationadd}>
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
                                isDetailsNotes: true,
                                handleDetailsSelectedNoteId:
                                  handleDetailsSelectedNoteId,
                              },
                              navigation: navigation,
                            });
                          }}>
                          <Icon
                            name={Strings.ADDPLUS}
                            size={IconSizes.LARGE}
                            color={Colors.shadow}
                            style={WoDetailsStyles.iconStyle}
                          />
                        </TouchableOpacity>
                        {/* <TouchableOpacity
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
                            style={WoDetailsStyles.forwardArrowView}
                          />
                        </TouchableOpacity> */}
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
                    isDetailsNotes={true}
                    handleDetailsSelectedNoteId={handleDetailsSelectedNoteId}
                    numberOfLinesTwo={true}
                  />
                )}
              />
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
                    <Image
                      source={require('../../assets/Images/ChatsImg.png')}
                      style={WoDetailsStyles.chatImg}
                    />
                    <View>
                      <Text style={WoDetailsStyles.headerTextStyle}>
                        {Strings.COMMUNICATION}
                      </Text>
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
                        <Text style={WoDetailsStyles.OpenPageStyle}>
                          {Strings.OPENPAGE}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <Icon
                      name={
                        !CommunicationsExpanded
                          ? Strings.ARROWUP
                          : Strings.CHEVRONDOWNOUTLINE
                      }
                      size={IconSizes.VERYSMALL}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconsViewchat}
                    />
                  </View>
                  <View style={WoDetailsStyles.communicationadd}>
                    <TouchableOpacity
                      onPress={() => setSelComTypeModal(!selComTypeModal)}>
                      <Icon
                        name={Strings.ADDPLUS}
                        size={IconSizes.LARGE}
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

          {/* //commented code may be required for future use */}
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

const styles = StyleSheet.create({
  locationDetailsIconFigma: {
    width: 24,
    height: 24,
    flex: 0,
    flexGrow: 0,
    right: '25.88%',
  },
});
