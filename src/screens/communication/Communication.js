import React, {useCallback, useEffect, useState} from 'react';
import {View} from 'react-native';
import Header from '../../components/molecules/Header';
import {theme} from '../../theme';
import {
  SearchDimensions,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import EmptyListView from '../../components/molecules/EmptyListView';
import {CommunicationsStyles} from './CommunicationStyles';
import Colors from '../../utils/Colors';
import Search from '../workorder/search/Search';
import Loader from '../../utils/Loader';
import DateTimePicker from '@react-native-community/datetimepicker';
import CommunicationTypeModal from './modals/CommunicationTypeModal/CommunicationTypeModal';
import CommunicationStatusModal from './modals/CommunicationStatusModal/CommunicationStatusModal';
import CommunicationList from './CommunicationList/CommunicationList';
import {Client} from '@twilio/conversations';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import moment from 'moment';
import {openComposer} from 'react-native-email-link';
import {
  EMAIL,
  PASSWORD,
  FilterDate,
  TWILIO_TOKEN,
  FilterDate2,
  COVFILTERDATE,
  TODAY,
  YESTERDAY,
  ADDTECHNICIAN,
  CALL_TYPE,
  ComType,
  NBPRESSED,
  SET,
  DAYS,
  DIPRESSED,
  CHANNEL_SOUND,
  Communications_Values,
} from '../../utils/constants';
import {readMailsFromCust} from '../../services/AuthService';
import {SubNavigation} from '../../navigation/SubNavigation';
import CallConfirmationModal from './modals/CallConfirmationModal/CallConfirmationModal';
import {useIsFocused} from '@react-navigation/native';
// import Walkthrough from '../../components/organisms/walkthrough/Walkthrough';
import {useWalkthroughTarget} from '../../components/organisms/walkthrough/walkthroughRegistry';
import {
  COMMUNICATION_TOUR_ID,
  COMMUNICATION_WALKTHROUGH_STEPS,
} from './CommunicationWalkthrough';
import ProfileMenuWalkthrough from '../../components/organisms/walkthrough/ProfileMenuWalkthrough';

const Communication = ({route, navigation}) => {
  const [search, setSearch] = useState('');
  const [token, setToken] = useState('');
  const [sono, setSono] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [callConfirmation, setCallConfirmation] = useState(false);
  const [cTypeModal, setCTypeModal] = React.useState(false);
  const [cStatusModal, setCStatusModal] = React.useState(false);
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [communicationList, setCommunicationList] = useState([]);
  const [filteredConv, setFilteredConv] = useState([]);
  const [noCoverstaions, setnoCoverstaions] = useState(false);
  const [tempSearchArr, setTempSearchArr] = useState([]);
  const [emailListArr, setEmailListArr] = useState([]);
  const [converListArr, setConverListArr] = useState([]);
  const isFocused = useIsFocused();
  const searchTourRef = useWalkthroughTarget(COMMUNICATION_TOUR_ID, 'search');

  const sortByDateList = list => {
    setLoading(true);
    try {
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
              acc[dateCreated].title =
                moment(dateCreated).format(COVFILTERDATE);
              acc[dateCreated].data.push(item);
            }
            return acc;
          }, {}),
        );
        setFilteredConv(DATA);
        setCommunicationList(DATA);
        setLoading(false);
      } else {
        setnoCoverstaions(true);
        setLoading(false);
      }
    } catch (error) {
      setnoCoverstaions(true);
      setLoading(false);
    }
  };
  const shareContent = () => {
    const emailOptions = {
      to: 'recipient@example.com',
      subject: 'Subject of the email',
      body: 'Content of the email',
    };

    openComposer(emailOptions);
  };
  const getConverstaionList = useCallback(async () => {
    setLoading(true);
    try {
      if (route?.params?.sono?.length > 0) {
        const {ConArr} = route?.params;
        sortByDateList(ConArr);
        if (route?.params?.sono) {
          setSono(route.params.sono);
          route.params.sono = '';
        }
      } else {
        const Ttoken = await getUserFromStorageAsync(TWILIO_TOKEN);
        setToken(Ttoken);
        const client = TwilioClient(Ttoken);
        const conversationList = (await client.getSubscribedConversations())
          .items;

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
        setEmailListArr(emailArr);
        setConverListArr(conversationArr);
        const dataArr = [...conversationArr, ...emailArr];
        setTempSearchArr(dataArr);
        sortByDateList(dataArr);
      }
    } catch (err) {
      setLoading(false);
      setnoCoverstaions(true);
    }
  }, [route]);

  const TwilioClient = Ttoken => {
    return new Client(Ttoken);
  };

  useEffect(() => {
    getConverstaionList();
  }, [getConverstaionList]);

  const handleConfirm = (event, date) => {
    if (event.type === NBPRESSED) {
      setDatePickerVisibility(false);
      setSelectedDate(new Date());
      const comFilterList = [...communicationList];
      setFilteredConv(comFilterList);
    }
    if (event.type === SET) {
      setDatePickerVisibility(false);
      setLoading(true);
      setSelectedDate(date);
      const sortComByDate = [...communicationList].filter(item => {
        const formattedDate = moment(date).format(COVFILTERDATE);
        const itemTitle = item.title;
        if (itemTitle === TODAY || itemTitle === YESTERDAY) {
          // Filter by 'Today' and 'Yesterday'
          return (
            (itemTitle === TODAY &&
              formattedDate === moment().format(COVFILTERDATE)) ||
            (itemTitle === YESTERDAY &&
              formattedDate ===
                moment().subtract(1, DAYS).format(COVFILTERDATE))
          );
        } else {
          // Filter by other formatted dates
          return itemTitle === formattedDate;
        }
      });
      setFilteredConv(sortComByDate);

      setLoading(false);
    }
    if (event.type === DIPRESSED) {
      setDatePickerVisibility(false);
    }
  };

  const handleCTypeFilter = () => {
    setCTypeModal(true);
  };

  const handleCDatefilter = () => {
    setDatePickerVisibility(true);
  };

  const handleCStatusFilter = () => {
    setCStatusModal(true);
  };

  const callConfirmationFun = () => {
    setCallConfirmation(!callConfirmation);
  };
  const handleCommListByType = types => {
    setFilteredConv([]);
    setnoCoverstaions(false);
    setLoading(true);
    let combinedArray = [];
    if (types.length === 0) {
      combinedArray = [...converListArr, ...emailListArr];
    } else {
      if (types.includes(ComType.CHATS)) {
        combinedArray = combinedArray.concat(converListArr);
      }
      if (types.includes(ComType.CALLS)) {
      }
      if (types.includes(ComType.EMAIL)) {
        combinedArray = combinedArray.concat(emailListArr);
      }
    }
    sortByDateList(combinedArray);
    setLoading(false);
    setCTypeModal(false);
  };

  const searchFilterFunction = async text => {
    setLoading(true);
    setnoCoverstaions(false);
    const lowercaseText = text.toLowerCase();
    setSearch(text);
    const searchResults =
      text.length > 0
        ? text.length > 2 &&
          tempSearchArr.filter(it =>
            it?.sid
              ? it?.friendlyName
                  ?.toString()
                  .toLowerCase()
                  .includes(lowercaseText)
              : it?.from?.toString().toLowerCase().includes(lowercaseText),
          )
        : tempSearchArr;
    sortByDateList(searchResults);
  };

  const handleWOListByStatus = () => {
    /* Need to do R&D on this Functionality */
  };

  const navToAddTechnicianCall = () => {
    SubNavigation({
      to: ADDTECHNICIAN,
      params: {type: CALL_TYPE, sono: sono},
      navigation: navigation,
    });
    callConfirmationFun();
  };
  return (
    <View style={CommunicationsStyles.mainView}>
      <Header
        IconWidth={theme.iconSize.px23}
        IconHeight={theme.iconSize.px23}
        headerText={Strings.COMMUNICATION}
        pageKey="communication"
        headerStyle={CommunicationsStyles.headerStyle}
        textColor={Colors.shadow}
        textSize={theme.fontSize.xl}
        navigation={navigation}
        cummunication={true}
        backArrowButton={route?.params?.backArrowButton}
        isFocused={isFocused}
        walkthroughTourId={COMMUNICATION_TOUR_ID}
      />
      <View ref={searchTourRef} collapsable={false} style={{marginTop:5}}>
      <Search
        value={search}
        placeholder={Strings.SEARCH}
        width={SearchDimensions.WIDTH}
        height={SearchDimensions.HEIGHT}
        onChangeText={text => searchFilterFunction(text)}
        backgroundColor={Colors.white}
        borderWidth={1}
        elevation={5}
        borderColor={Colors.gray4}
        inputStyle={{fontFamily: theme.fontFamily.medium}}
        borderBottomWidth={4}
        borderBottomColor={Colors.shadowColor}
        isIconVisible={true}
      />
      </View>

      {!loading ? (
        <View style={CommunicationsStyles.listStyle}>
          {noCoverstaions !== true ? (
            <CommunicationList
              params={route.params}
              navigation={navigation}
              conversations={filteredConv}
              token={token}
            />
          ) : (
            <EmptyListView message={Strings.NO_CONVERSATIONS} style={{flex: 1}} />
          )}
        </View>
      ) : (
        <Loader />
      )}
      {isDatePickerVisible && (
        <DateTimePicker
          value={selectedDate}
          mode={Strings.DATE}
          display={CHANNEL_SOUND}
          onChange={handleConfirm}
          neutralButton={{
            label: Communications_Values.neutralButton_label,
            textColor: '#008577',
          }}
        />
      )}
      <CommunicationTypeModal
        Visible={cTypeModal}
        closeModal={() => setCTypeModal(false)}
        handleCommType={handleCommListByType}
      />
      <CommunicationStatusModal
        Visible={cStatusModal}
        closeModal={() => setCStatusModal(false)}
        handleWOListByStatus={handleWOListByStatus}
      />
      <CallConfirmationModal
        closeModal={callConfirmationFun}
        Visible={callConfirmation}
        addTechnicianCallFun={navToAddTechnicianCall}
      />
      {/* ProfileMenuWalkthrough: "Your menu" lists this user's settings drawer. */}
      <ProfileMenuWalkthrough
        tourId={COMMUNICATION_TOUR_ID}
        steps={COMMUNICATION_WALKTHROUGH_STEPS}
        ready={!loading}
      />
    </View>
  );
};
export default Communication;
