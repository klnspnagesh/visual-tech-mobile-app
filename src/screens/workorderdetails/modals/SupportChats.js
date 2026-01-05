import React, {useCallback, useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import Header from '../../../components/molecules/Header';
import {FontsValues, IconSizes, SearchDimensions} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import {SupportChatsStyles} from './SupportChatsStyles';
import Colors from '../../../utils/Colors';
import Search from '../../workorder/search/Search';
import Loader from '../../../utils/Loader';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import CommunicationFilters from '../../communication/filters/CommunicationFilters';
import CommunicationTypeModal from '../../communication/modals/CommunicationTypeModal/CommunicationTypeModal';
import CommunicationStatusModal from '../../communication/modals/CommunicationStatusModal/CommunicationStatusModal';
import CommunicationList from '../../communication/CommunicationList/CommunicationList';
import {Client} from '@twilio/conversations';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import moment from 'moment';
import CustomText from '../../../components/atoms/CustomText';
import {
  EMAIL,
  PASSWORD,
  FilterDate,
  CHATS,
  CALLS,
  TWILIO_TOKEN,
  NO_CONVERSATIONS,
  FilterDate2,
  COVFILTERDATE,
  TODAY,
  YESTERDAY,
  EMAILS,
  Varaitions,
} from '../../../utils/constants';
import {readMailsFromCust} from '../../../services/AuthService';
import {useFontSize} from '../../../components/FontSizeContext';
import { HandleModeChange } from '../../../utils/OrientationChange';

const SupportChats = ({route, navigation}) => {
  const {fontSize} = useFontSize();
  const [search] = useState('');
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [cTypeModal, setCTypeModal] = React.useState(false);
  const [cStatusModal, setCStatusModal] = React.useState(false);
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [communicationList, setCommunicationList] = useState([]);
  const [filteredConv, setFilteredConv] = useState([]);
  const [noCoverstaions, setnoCoverstaions] = useState(false);
const orientation = HandleModeChange();

  const sortByDateList = list => {
    setLoading(true);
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
      setFilteredConv(DATA);
      setCommunicationList(DATA);
      setLoading(false);
    } else {
      setnoCoverstaions(true);
      setLoading(false);
    }
  };

  const getConverstaionList = useCallback(async () => {
    setLoading(true);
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
    setLoading(true);

    const sortComByDate = [...communicationList].filter(
      item => item.title === moment(date).format(COVFILTERDATE) && item,
    );
    setFilteredConv(sortComByDate);
    hideDatePicker();
    setLoading(false);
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

  const sortChatsByDate = async () => {
    setLoading(true);
    const client = TwilioClient(token);
    const conversationList = await client.getSubscribedConversations();
    const conversationArr = conversationList.items.sort(
      (a, b) => new Date(b.dateCreated - a.dateCreated),
    );
    sortByDateList(conversationArr);
  };

  const sortEmailByDate = async () => {
    setLoading(true);
    let inpObj = {
      user: EMAIL,
      password: PASSWORD,
    };
    const res = await readMailsFromCust(inpObj);
    const emailArr = res?.data.emails.sort((a, b) => new Date(b.date - a.date));
    sortByDateList(emailArr);
  };

  const handleCommListByType = type => {
    setFilteredConv([]);
    if (type === CHATS) {
      sortChatsByDate();
      setCTypeModal(false);
    } else if (type === CALLS) {
      setFilteredConv([]);
      setCTypeModal(false);
    } else if (type === EMAILS) {
      sortEmailByDate();
      setCTypeModal(false);
    } else {
      getConverstaionList();
      setCTypeModal(false);
    }
  };
  const searchFilterFunction = () => {};

  return (
    <View style={SupportChatsStyles.mainView}>
      <View style={SupportChatsStyles.mrgTop} />
      <Header
        IconWidth={IconSizes.SMALL}
        IconHeight={IconSizes.SMALL}
        headerText={Strings.COMMUNICATION}
        headerStyle={SupportChatsStyles.headerStyle}
        textColor={Colors.shadow}
        textSize={FontsValues.SEMILARGE}
        navigation={navigation}
        hideSettings={true}
      />
      <CommunicationFilters
        handleCTypefilter={handleCTypeFilter}
        handleCDatefilter={handleCDatefilter}
        handleCStatusFilter={handleCStatusFilter}
      />
      <Search
        value={search}
        placeholder={Strings.SEARCH}
        width={SearchDimensions.WIDTH}
        height={SearchDimensions.HEIGHT}
        onChangeText={text => searchFilterFunction(text)}
        borderWidth={1}
        borderColor={Colors.DEFAULTGREY}
        borderBottomColor={Colors.DEFAULTNONE}
        borderBottomWidth={1}
      />
      {!loading ? (
        <View style={SupportChatsStyles.listStyle}>
          {noCoverstaions !== true ? (
            <CommunicationList
              params={route.params}
              navigation={navigation}
              conversations={filteredConv}
              token={token}
            />
          ) : (
            <CustomText
              txtStyle={SupportChatsStyles.noCovStyle(fontSize)}
              text={NO_CONVERSATIONS}
            />
          )}
        </View>
      ) : (
        <Loader />
      )}
      <DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode={Strings.DATE}
        modalPropsIOS={styles.modalPropsIOS}
         backdropStyleIOS={styles.backdropStyleIOS}
                                         pickerStyleIOS={styles.pickerStyleIOS}
                   pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
                  pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
        onCancel={hideDatePicker}
        onConfirm={handleConfirm}
        display="inline"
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
    </View>
  );
};
export default SupportChats;

const styles = StyleSheet.create({
  pickerComponentStyleIOS:(orientation)=> ({height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',  }),
  pickerContainerStyleIOS: (orientation)=> ({flexDirection:
                      orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
                         justifyContent: 'center',marginTop:Platform.OS === 'ios' && orientation === Varaitions.LANDSCAPE  &&'10%'  }),
  pickerStyleIOS: {alignSelf: 'center',
                         alignItems: 'center',
                         justifyContent: 'center',  },
  backdropStyleIOS: {width:'auto',  },
  modalPropsIOS: {supportedOrientations: ['portrait',
     'landscape'] ,  },
})