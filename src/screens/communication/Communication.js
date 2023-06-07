import React, {useCallback, useEffect, useState} from 'react';
import {SafeAreaView, View} from 'react-native';
import Header from '../../components/molecules/Header';
import {FontsValues, IconSizes, SearchDimensions} from '../../utils/Values';
import Strings from '../../utils/Strings';
import {CommunicationsStyles} from './CommunicationStyles';
import Colors from '../../utils/Colors';
import Search from '../workorder/search/Search';
import Loader from '../../utils/Loader';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import CommunicationFilters from './filters/CommunicationFilters';
import CommunicationTypeModal from './modals/CommunicationTypeModal/CommunicationTypeModal';
import CommunicationStatusModal from './modals/CommunicationStatusModal/CommunicationStatusModal';
import CommunicationList from './CommunicationList/CommunicationList';
import {Client} from '@twilio/conversations';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import moment from 'moment';
import CustomText from '../../components/atoms/CustomText';
import {EMAIL, PASSWORD} from '../../utils/constants';
import {readMailsFromCust} from '../../services/AuthService';

const Communication = ({route, navigation}) => {
  const [search] = useState('');
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [cTypeModal, setCTypeModal] = React.useState(false);
  const [cStatusModal, setCStatusModal] = React.useState(false);
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [filteredConv, setFilteredConv] = useState([]);
  const [noCoverstaions, setnoCoverstaions] = useState(false);

  const sortByDateList = list => {
    setLoading(true);
    const Today = new Date();
    const Yesterday = new Date().setDate(Today.getDate() - 1);
    if (list.length > 0) {
      const DATA = Object.values(
        list.reduce((acc, item) => {
          const itemDate = item.date ? item.date : item.dateCreated;
          const dateCreated = moment(itemDate).format('YYYY-MM-DD');
          if (!acc[dateCreated]) {
            acc[dateCreated] = {
              title: dateCreated,
              data: [],
            };
          }
          if (
            moment(dateCreated).format('YYYY MM DD') ===
            moment(Today).format('YYYY MM DD')
          ) {
            acc[dateCreated].title = 'Today';
            acc[dateCreated].data.push(item);
          } else if (
            moment(dateCreated).format('YYYY MM DD') ===
            moment(Yesterday).format('YYYY MM DD')
          ) {
            acc[dateCreated].title = 'Yesterday';
            acc[dateCreated].data.push(item);
          } else {
            acc[dateCreated].title =
              moment(dateCreated).format('MMMM DD, YYYY');
            acc[dateCreated].data.push(item);
          }
          return acc;
        }, {}),
      );
      DATA.sort((a, b) => new Date(b.title) - new Date(a.title));
      setFilteredConv(DATA);
      setLoading(false);
    } else {
      setnoCoverstaions(true);
      setLoading(false);
    }
  };

  const getConverstaionList = useCallback(async () => {
    setLoading(true);
    const Ttoken = await getUserFromStorageAsync('Ttoken');
    setToken(Ttoken);
    const client = TwilioClient(Ttoken);
    const conversationList = await client.getSubscribedConversations();
    let inpObj = {
      user: EMAIL,
      password: PASSWORD,
    };
    const res = await readMailsFromCust(inpObj);
    const emailArr = res?.data.emails;
    const conversationArr = conversationList.items;
    const dataArr = [...conversationArr, ...emailArr];
    sortByDateList(dataArr);
  }, []);

  const TwilioClient = Ttoken => {
    return new Client(Ttoken);
  };

  useEffect(() => {
    getConverstaionList();
  }, [getConverstaionList]);

  const hideDatePicker = () => {
    setDatePickerVisibility(!isDatePickerVisible);
  };

  const handleConfirm = date => {
    hideDatePicker();
  };

  const handleCTypeFilter = () => {
    setCTypeModal(true);
  };

  const handleCDatefilter = () => {};

  const handleCStatusFilter = () => {
    setCStatusModal(true);
  };

  const sortChatsByDate = async () => {
    setLoading(true);
    const client = TwilioClient(token);
    const conversationList = await client.getSubscribedConversations();
    const conversationArr = conversationList.items;
    sortByDateList(conversationArr);
  };

  const sortEmailByDate = async () => {
    setLoading(true);
    let inpObj = {
      user: EMAIL,
      password: PASSWORD,
    };
    const res = await readMailsFromCust(inpObj);
    const emailArr = res?.data.emails;
    sortByDateList(emailArr);
  };

  const handleCommListByType = type => {
    setFilteredConv([]);
    if (type === 'chats') {
      sortChatsByDate();
      setCTypeModal(false);
    } else if (type === 'calls') {
      setFilteredConv([]);
      setCTypeModal(false);
    } else if (type === 'email') {
      sortEmailByDate();
      setCTypeModal(false);
    } else {
      getConverstaionList();
      setCTypeModal(false);
    }
  };
  const searchFilterFunction = () => {};

  return (
    <SafeAreaView style={CommunicationsStyles.mainView}>
      <Header
        IconWidth={IconSizes.SMALL}
        IconHeight={IconSizes.SMALL}
        headerText={Strings.COMMUNICATION}
        headerStyle={CommunicationsStyles.headerStyle}
        textColor={Colors.shadow}
        textSize={FontsValues.SEMILARGE}
      />
      <CommunicationFilters
        handleCTypefilter={handleCTypeFilter}
        handleCDatefilter={handleCDatefilter}
        handleCStatusFilter={handleCStatusFilter}
      />
      <Search
        value={search}
        width={SearchDimensions.WIDTH}
        height={SearchDimensions.HEIGHT}
        onChangeText={text => searchFilterFunction(text)}
      />
      {loading === false ? (
        <View style={CommunicationsStyles.listStyle}>
          {noCoverstaions !== true ? (
            <CommunicationList
              params={route.params}
              navigation={navigation}
              conversations={filteredConv}
              token={token}
            />
          ) : (
            <CustomText
              txtStyle={CommunicationsStyles.noCovStyle}
              text={'No conversation yet'}
            />
          )}
        </View>
      ) : (
        <Loader />
      )}
      <DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode={Strings.DATE}
        onCancel={hideDatePicker}
        onConfirm={handleConfirm}
      />
      <CommunicationTypeModal
        Visible={cTypeModal}
        closeModal={() => setCTypeModal(false)}
        handleCommType={handleCommListByType}
      />
      <CommunicationStatusModal
        Visible={cStatusModal}
        closeModal={() => setCStatusModal(false)}
      />
    </SafeAreaView>
  );
};
export default Communication;
