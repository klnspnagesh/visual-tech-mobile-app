import React, {useState} from 'react';
import {View, Text, ScrollView, TouchableOpacity, Image} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {WoDetailsStyles} from './CustInfoStyles';
import moment from 'moment';
import {Client} from '@twilio/conversations';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {getWorkorderDetailsasync} from '../../../services/WorkOrderService';
import Loader from '../../../utils/Loader';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {IconSizes, SearchDimensions, FontsFamily} from '../../../utils/Values';
import Search from '../../workorder/search/Search';
import {
  BOTTOM_TAB_NAVIGATION,
  WINDOWWIDTH,
  EMAIL,
  PASSWORD,
  FilterDate,
  FilterDate2,
  COVFILTERDATE,
  TODAY,
  YESTERDAY,
  NO_CONVERSATIONS,
  TWILIO_TOKEN,
} from '../../../utils/constants';
import {searchEquipmentFilter} from '../../../utils/SearchUtils';
import {useIsFocused} from '@react-navigation/native';
import WorkorderList from '../../workorder/workorder/WorkorderList';
import {readMailsFromCust} from '../../../services/AuthService';
import CommunicationList from '../../communication/CommunicationList/CommunicationList';
import CustomText from '../../../components/atoms/CustomText';
import {getCustomerInfoAsync} from '../../../services/WorkOrderService';

const CustInfo = ({route, navigation}) => {
  const isFocused = useIsFocused();
  const [WoData, setWoData] = useState(null);
  const [DetailsExpanded, setDetailsExpanded] = React.useState(false);
  const [NotesExpanded, setNotesExpanded] = React.useState(false);
  const [EquipmentsExpanded, setEquipmentsExpanded] = React.useState(false);
  const [CommunicationsExpanded, setCommunicationsExpanded] =
    React.useState(false);
  const [TechniciansExpanded, setTechniciansExpanded] = React.useState(false);
  const [workOrderList, setWorkOrderList] = React.useState([]);
  const [token, setToken] = React.useState('');
  const [woListforFilter, setWoListforFilter] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [workOrderList2, setWorkOrderList2] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [loadingConv, setLoadingConv] = React.useState(false);
  const [noCoverstaions, setnoCoverstaions] = React.useState(false);
  const [communicationList, setCommunicationList] = React.useState([]);
  const [info, setInfo] = React.useState('');
  const [contact, setContact] = React.useState('');
  const [previousWorkordersCust, setPreviousWorkordersCust] =
    React.useState('');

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

  const getWorkOrdersDetails = React.useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(1752, user, 63);
    setWorkOrderList(res?.WorkOrderDetails?.equipments);
    setWoListforFilter(res?.WorkOrderDetails?.equipments);
    setWoData(res);
    setLoading(false);
  }, []);

  const getWorkOrdersList = React.useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getCustomerInfoAsync(route?.params?.custNo, user);
    setInfo(res?.data);
    setContact(res?.data?.contact);
    setPreviousWorkordersCust(res?.data?.previous_workorders_cust);
    setWorkOrderList2(res?.PreviousWorkorders);
    setLoading(false);
  }, [route?.params?.custNo]);

  const getConverstaionList = React.useCallback(async () => {
    setLoadingConv(true);
    const Ttoken = await getUserFromStorageAsync(TWILIO_TOKEN);
    setToken(Ttoken);
    const client = TwilioClient(Ttoken);
    const conversationList = (await client.getSubscribedConversations()).items;
    let inpObj = {
      user: EMAIL,
      password: PASSWORD,
    };
    const res = await readMailsFromCust(inpObj);
    const emailArr = res?.data.emails.sort((a, b) => new Date(b.date - a.date));
    const conversationArr = conversationList.sort(
      (a, b) => new Date(b.dateCreated - a.dateCreated),
    );
    const dataArr = [...conversationArr, ...emailArr];
    sortByDateList(dataArr);
    setLoadingConv(false);
  }, []);

  const TwilioClient = Ttoken => {
    return new Client(Ttoken);
  };

  const sortByDateList = list => {
    const Today = new Date();
    const Yesterday = new Date().setDate(Today.getDate() - 1);
    if (list.length > 0) {
      const DATA = Object.values(
        list.reduce((acc, item) => {
          const itemDate = item.date ? item.date : item.dateCreated;
          const dateCreated = moment(new Date(itemDate)).format(FilterDate);
          if (!acc[dateCreated]) {
            acc[dateCreated] = {
              title: dateCreated,
              data: [],
            };
          }
          if (
            moment(dateCreated).format(FilterDate2) ===
            moment(Today).format(FilterDate2)
          ) {
            acc[dateCreated].title = TODAY;
            acc[dateCreated].data.push(item);
          } else if (
            moment(dateCreated).format(FilterDate2) ===
            moment(Yesterday).format(FilterDate2)
          ) {
            acc[dateCreated].title = YESTERDAY;
            acc[dateCreated].data.push(item);
          } else {
            acc[dateCreated].title = moment(dateCreated).format(COVFILTERDATE);
            acc[dateCreated].data.push(item);
          }
          return acc;
        }, {}),
      );
      setCommunicationList(DATA);
    } else {
      setnoCoverstaions(true);
    }
  };

  React.useEffect(() => {
    setSearch('');
    getConverstaionList();
    getWorkOrdersDetails();
    getWorkOrdersList();
  }, [getWorkOrdersDetails, getWorkOrdersList, getConverstaionList, isFocused]);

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
  console.log('Customer Info: Info >>', info);
  return (
    <ScrollView style={WoDetailsStyles.mainView}>
      {loading ? (
        <View style={WoDetailsStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <View>
          <Collapse
            isExpanded={!DetailsExpanded}
            onToggle={isExpanded => setDetailsExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSDETAILS)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    <Icon
                      name={
                        !DetailsExpanded
                          ? Strings.CHEVRONDOWNOUTLINE
                          : Strings.CHEVRONFORWARDOUTLINE
                      }
                      size={IconSizes.LARGE}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconStyle}
                    />
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      {'Primaries'}
                    </Text>
                  </View>
                </View>
                <Text style={WoDetailsStyles.text5}>
                  {'Primary Contact, Location, and any other'}
                </Text>
                <Text style={WoDetailsStyles.text6}>
                  {'additinal info that may be important. (click here to edit)'}
                </Text>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View>
                <View style={WoDetailsStyles.flexDirRow}>
                  <View style={WoDetailsStyles.flexDirRow1}>
                    <View style={WoDetailsStyles.technicianView}>
                      <Image
                        source={require('../../../assets/Images/customerImg.png')}
                        style={WoDetailsStyles.marginView5}
                      />
                    </View>
                    <View style={{}}>
                      <Text
                        numberOfLines={1}
                        style={WoDetailsStyles.techNameTxt}>
                        {contact?.name}
                      </Text>
                      {contact?.type === 'primary' && (
                        <Text style={[WoDetailsStyles.techdescTxt]}>
                          {'Primary Contact'}
                        </Text>
                      )}
                      {contact?.type === 'secondary' && (
                        <Text style={[WoDetailsStyles.techdescTxt]}>
                          {'Secondary Contact'}
                        </Text>
                      )}
                      {contact?.type === '' && (
                        <Text style={[WoDetailsStyles.techdescTxt]}>
                          {'Primary Contact'}
                        </Text>
                      )}
                    </View>
                  </View>
                  <View style={WoDetailsStyles.marginView6}>
                    <View style={WoDetailsStyles.marginView7}>
                      <View>
                        <TouchableOpacity>
                          <Icon
                            name="call"
                            style={WoDetailsStyles.camIcon}
                            size={20}
                            color={'black'}
                          />
                        </TouchableOpacity>
                      </View>
                      <View>
                        <TouchableOpacity>
                          <Icon
                            name="videocam"
                            style={WoDetailsStyles.camIcon}
                            size={22}
                            color={'black'}
                          />
                        </TouchableOpacity>
                      </View>
                      <View>
                        <TouchableOpacity>
                          <Icon
                            name="mail"
                            style={WoDetailsStyles.camIcon}
                            size={20}
                            color={'black'}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>
                <View style={WoDetailsStyles.techDescView}>
                  <View style={WoDetailsStyles.flexAdd}>
                    <View>
                      <Text
                        style={[
                          WoDetailsStyles.techdescTxt,
                          {fontFamily: FontsFamily.SOFIAPROBOLD},
                        ]}>
                        {'Phone Number :'}
                      </Text>
                    </View>

                    <View>
                      <Text style={[WoDetailsStyles.techdescTxt]}>
                        {contact?.telephone}
                      </Text>
                    </View>
                  </View>
                  <View style={WoDetailsStyles.flexAdd}>
                    <View>
                      <Text
                        style={[
                          WoDetailsStyles.techdescTxt,
                          {fontFamily: FontsFamily.SOFIAPROBOLD},
                        ]}>
                        {'Email Address  :'}
                      </Text>
                    </View>

                    <View style={WoDetailsStyles.text9}>
                      <Text
                        numberOfLines={1}
                        style={[WoDetailsStyles.techdescTxt, {}]}>
                        {contact?.email}
                      </Text>
                    </View>
                  </View>

                  <View style={WoDetailsStyles.flexAdd}>
                    <View>
                      <Text
                        style={[
                          WoDetailsStyles.techdescTxt,
                          {fontFamily: FontsFamily.SOFIAPROBOLD},
                        ]}>
                        {'Service Branch:'}
                      </Text>
                    </View>

                    <View style={WoDetailsStyles.textView9}>
                      <Text
                        numberOfLines={3}
                        style={[WoDetailsStyles.techdescTxt]}>
                        {'Spring Field IL/MI Branch, Hi-tech city Zip-500081'}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={WoDetailsStyles.callchatView} />
              </View>
              <View style={WoDetailsStyles.bottomView} />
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
                    <View style={WoDetailsStyles.iconTxtView}>
                      <Icon
                        name={
                          !NotesExpanded
                            ? Strings.CHEVRONDOWNOUTLINE
                            : Strings.CHEVRONFORWARDOUTLINE
                        }
                        size={IconSizes.LARGE}
                        color={Colors.shadow}
                        style={WoDetailsStyles.iconStyle}
                      />
                      <Text style={WoDetailsStyles.headerTextStyle}>
                        {'Work Order History'} (
                        {previousWorkordersCust?.length ?? 0})
                      </Text>
                    </View>

                    <View style={WoDetailsStyles.eqptView}>
                      <TouchableOpacity>
                        <Image
                          source={require('../../../assets/Images/ForwardArrow.png')}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <Text style={WoDetailsStyles.text7}>
                    {'Previous Work Orders of the some equipment.'}
                  </Text>
                </TouchableOpacity>
              </View>
            </CollapseHeader>
            <CollapseBody>
              {loading === false ? (
                <WorkorderList
                  workorderList={previousWorkordersCust}
                  params={route.params}
                  navigation={navigation}
                />
              ) : (
                <Loader />
              )}
            </CollapseBody>
          </Collapse>

          <Collapse
            isExpanded={!EquipmentsExpanded}
            onToggle={isExpanded => setEquipmentsExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSEQUIPMENTS)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    <Icon
                      name={
                        !EquipmentsExpanded
                          ? Strings.CHEVRONDOWNOUTLINE
                          : Strings.CHEVRONFORWARDOUTLINE
                      }
                      size={IconSizes.LARGE}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconStyle}
                    />
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      {Strings.EQUIPMENTS} ({workOrderList.length})
                    </Text>
                  </View>
                  <View style={WoDetailsStyles.eqptView}>
                    <TouchableOpacity>
                      <Image
                        source={require('../../../assets/Images/ForwardArrow.png')}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View>
                <Search
                  onChangeText={text => searchFilterFunction(text)}
                  value={search}
                  width={(WINDOWWIDTH * 95) / 100}
                  height={SearchDimensions.HEIGHT}
                  borderWidth={1}
                  borderColor={Colors.searchbgColor}
                  placeholder={Strings.SEARCHEQPT}
                  inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
                  borderBottomColor={'none'}
                  borderBottomWidth={1}
                  iconColor={Colors.iconColor}
                  placeholderTextColor={Colors.detailsSearch}
                  isIconVisible={true}
                />
              </View>
              {WoData && WoData.WorkOrderDetails && workOrderList.length > 0 ? (
                <View>
                  {workOrderList.map(item => (
                    <View>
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
                          <TouchableOpacity>
                            <View style={WoDetailsStyles.tagImgView}>
                              <Text style={WoDetailsStyles.tagImgTxt}>
                                {Strings.TAGS}
                              </Text>
                              <Image
                                source={require('../../../assets/Images/addround.png')}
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

                      <View>
                        <View style={WoDetailsStyles.imagesView}>
                          <View style={WoDetailsStyles.apiImage}>
                            {item.attachments.slice(0, 5).map(it => (
                              <View style={WoDetailsStyles.imageLeft}>
                                <TouchableOpacity>
                                  <Image
                                    key={it.ID}
                                    source={{uri: it.thumbnail}}
                                    style={WoDetailsStyles.imageStyle}
                                  />
                                </TouchableOpacity>
                              </View>
                            ))}
                            <View>
                              {item.attachments.length > 5 && (
                                <TouchableOpacity>
                                  <Image
                                    source={require('../../../assets/Images/elipsehorizontal.png')}
                                    style={WoDetailsStyles.imagethreedots}
                                  />
                                </TouchableOpacity>
                              )}
                            </View>
                          </View>
                        </View>
                      </View>
                      {item.attachments.length > 1 && (
                        <View style={WoDetailsStyles.imagetagView}>
                          {chunkArray(item.attachments.slice(6), 6).map(
                            (chunk, rowIndex) => (
                              <View
                                key={rowIndex}
                                style={WoDetailsStyles.expandedView}>
                                {chunk.map((it, index) => (
                                  <View style={WoDetailsStyles.specfImg}>
                                    <TouchableOpacity>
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
                                  <TouchableOpacity>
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
                      <View style={WoDetailsStyles.lineCenterView}>
                        <View style={WoDetailsStyles.notelineView} />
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

          <Collapse
            isExpanded={!CommunicationsExpanded}
            onToggle={isExpanded => setCommunicationsExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSCOMMUNICATIONS)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    <Icon
                      name={
                        !CommunicationsExpanded
                          ? Strings.CHEVRONDOWNOUTLINE
                          : Strings.CHEVRONFORWARDOUTLINE
                      }
                      size={IconSizes.LARGE}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconStyle}
                    />
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      {Strings.COMMUNICATION} (
                      {communicationList.slice(0, 2).length})
                    </Text>
                  </View>
                  <View style={WoDetailsStyles.communicationIcn}>
                    <TouchableOpacity style={WoDetailsStyles.imageIconView}>
                      <Image
                        source={require('../../../assets/Images/AddMain.png')}
                        style={WoDetailsStyles.addNoteIcon}
                      />
                      <TouchableOpacity />

                      <TouchableOpacity
                        onPress={() =>
                          navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                            screen: Strings.COMMUNICATION,
                          })
                        }>
                        <Image
                          source={require('../../../assets/Images/ForwardArrow.png')}
                        />
                      </TouchableOpacity>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={WoDetailsStyles.bottomView} />

              <View style={WoDetailsStyles.listStyle}>
                {!loadingConv ? (
                  <View style={WoDetailsStyles.listStyle}>
                    {noCoverstaions !== true ? (
                      <CommunicationList
                        params={route.params}
                        navigation={navigation}
                        conversations={communicationList.slice(0, 2)}
                        token={token}
                      />
                    ) : (
                      <CustomText
                        txtStyle={WoDetailsStyles.noCovStyle}
                        text={NO_CONVERSATIONS}
                      />
                    )}
                  </View>
                ) : (
                  <Loader />
                )}
              </View>
            </CollapseBody>
          </Collapse>
        </View>
      )}
    </ScrollView>
  );
};

export default CustInfo;
