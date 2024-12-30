// import React, {useCallback, useEffect, useState} from 'react';
// import {Image, SafeAreaView, View} from 'react-native';
// import Header from '../../../components/molecules/Header';
// import {FontsValues, IconSizes, SearchDimensions} from '../../../utils/Values';
// import Strings from '../../../utils/Strings';
// import {SupportChatsStyles} from './SupportChatsStyles';
// import Colors from '../../../utils/Colors';
// import Search from '../../workorder/search/Search';
// import Loader from '../../../utils/Loader';
// import DateTimePickerModal from 'react-native-modal-datetime-picker';
// import CommunicationFilters from '../../communication/filters/CommunicationFilters';
// import CommunicationTypeModal from '../../communication/modals/CommunicationTypeModal/CommunicationTypeModal';
// import CommunicationStatusModal from '../../communication/modals/CommunicationStatusModal/CommunicationStatusModal';
// import CommunicationList from '../../communication/CommunicationList/CommunicationList';
// import {Client} from '@twilio/conversations';
// import {getUserFromStorageAsync} from '../../../services/LocalStorage';
// import moment from 'moment';
// import CustomText from '../../../components/atoms/CustomText';
// import {
//   EMAIL,
//   PASSWORD,
//   FilterDate,
//   CHATS,
//   CALLS,
//   TWILIO_TOKEN,
//   NO_CONVERSATIONS,
//   FilterDate2,
//   COVFILTERDATE,
//   TODAY,
//   YESTERDAY,
//   EMAILS,
//   ADDEMAIL,
//   ADDCALL,
//   ADDTECHNICIAN,
// } from '../../../utils/constants';
// import {readMailsFromCust} from '../../../services/AuthService';
// import ActionButton from 'react-native-action-button';
// import {SubNavigation} from '../../../navigation/SubNavigation';
// import {useFontSize} from '../../../components/FontSizeContext';

// const CHAT_ICON = require('../../../assets/Images/FocussedChat.png');
// const EMAIL_ICON = require('../../../assets/Images/EmailIcon.png');
// const CALL_ICON = require('../../../assets/Images/Call_FAB.png');
// const FAB_OPEN_ICON = require('../../../assets/Images/AddMain.png');

// const SupportChats = ({route, navigation}) => {
//   const {fontSize, iconSize} = useFontSize();
//   const [search] = useState('');
//   const [token, setToken] = useState('');
//   const [loading, setLoading] = useState(false);
//   const [cTypeModal, setCTypeModal] = React.useState(false);
//   const [cStatusModal, setCStatusModal] = React.useState(false);
//   const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
//   const [communicationList, setCommunicationList] = useState([]);
//   const [filteredConv, setFilteredConv] = useState([]);
//   const [noCoverstaions, setnoCoverstaions] = useState(false);

//   const sortByDateList = list => {
//     setLoading(true);
//     const Today = new Date();
//     const Yesterday = new Date().setDate(Today.getDate() - 1);
//     if (list.length > 0) {
//       const DATA = Object.values(
//         list.reduce((acc, item) => {
//           const itemDate = item.date ? item.date : item.dateCreated;
//           const dateCreated = moment(new Date(itemDate)).format(FilterDate);
//           if (!acc[dateCreated]) {
//             acc[dateCreated] = {
//               title: dateCreated,
//               data: [],
//             };
//           }
//           if (
//             moment(dateCreated).format(FilterDate2) ===
//             moment(Today).format(FilterDate2)
//           ) {
//             acc[dateCreated].title = TODAY;
//             acc[dateCreated].data.push(item);
//           } else if (
//             moment(dateCreated).format(FilterDate2) ===
//             moment(Yesterday).format(FilterDate2)
//           ) {
//             acc[dateCreated].title = YESTERDAY;
//             acc[dateCreated].data.push(item);
//           } else {
//             acc[dateCreated].title = moment(dateCreated).format(COVFILTERDATE);
//             acc[dateCreated].data.push(item);
//           }
//           return acc;
//         }, {}),
//       );
//       setFilteredConv(DATA);
//       setCommunicationList(DATA);
//       setLoading(false);
//     } else {
//       setnoCoverstaions(true);
//       setLoading(false);
//     }
//   };

//   const getConverstaionList = useCallback(async () => {
//     setLoading(true);
//     const Ttoken = await getUserFromStorageAsync(TWILIO_TOKEN);
//     setToken(Ttoken);
//     const client = TwilioClient(Ttoken);
//     const conversationList = (await client.getSubscribedConversations()).items;
//     let inpObj = {
//       user: EMAIL,
//       password: PASSWORD,
//     };
//     const res = await readMailsFromCust(inpObj);
//     const emailArr = res?.data.emails.sort((a, b) => new Date(b.date - a.date));
//     const conversationArr = conversationList.sort(
//       (a, b) => new Date(b.dateCreated - a.dateCreated),
//     );
//     const dataArr = [...conversationArr, ...emailArr];
//     sortByDateList(dataArr);
//   }, []);

//   const TwilioClient = Ttoken => {
//     return new Client(Ttoken);
//   };

//   useEffect(() => {
//     getConverstaionList();
//   }, [getConverstaionList]);

//   const hideDatePicker = () => {
//     setDatePickerVisibility(!isDatePickerVisible);
//   };

//   const handleConfirm = date => {
//     setLoading(true);

//     const sortComByDate = [...communicationList].filter(
//       item => item.title === moment(date).format(COVFILTERDATE) && item,
//     );
//     setFilteredConv(sortComByDate);
//     hideDatePicker();
//     setLoading(false);
//   };

//   const handleCTypeFilter = () => {
//     setCTypeModal(true);
//   };

//   const handleCDatefilter = () => {
//     setDatePickerVisibility(true);
//   };

//   const handleCStatusFilter = () => {
//     setCStatusModal(true);
//   };

//   const sortChatsByDate = async () => {
//     setLoading(true);
//     const client = TwilioClient(token);
//     const conversationList = await client.getSubscribedConversations();
//     const conversationArr = conversationList.items.sort(
//       (a, b) => new Date(b.dateCreated - a.dateCreated),
//     );
//     sortByDateList(conversationArr);
//   };

//   const sortEmailByDate = async () => {
//     setLoading(true);
//     let inpObj = {
//       user: EMAIL,
//       password: PASSWORD,
//     };
//     const res = await readMailsFromCust(inpObj);
//     const emailArr = res?.data.emails.sort((a, b) => new Date(b.date - a.date));
//     sortByDateList(emailArr);
//   };

//   const handleCommListByType = type => {
//     setFilteredConv([]);
//     if (type === CHATS) {
//       sortChatsByDate();
//       setCTypeModal(false);
//     } else if (type === CALLS) {
//       setFilteredConv([]);
//       setCTypeModal(false);
//     } else if (type === EMAILS) {
//       sortEmailByDate();
//       setCTypeModal(false);
//     } else {
//       getConverstaionList();
//       setCTypeModal(false);
//     }
//   };
//   const searchFilterFunction = () => {};

//   return (
//     <SafeAreaView style={SupportChatsStyles.mainView}>
//       <View style={SupportChatsStyles.mrgTop} />
//       <Header
//         IconWidth={IconSizes.SMALL}
//         IconHeight={IconSizes.SMALL}
//         headerText={Strings.COMMUNICATION}
//         headerStyle={SupportChatsStyles.headerStyle}
//         textColor={Colors.shadow}
//         textSize={FontsValues.SEMILARGE}
//         navigation={navigation}
//         hideSettings={true}
//       />
//       <CommunicationFilters
//         handleCTypefilter={handleCTypeFilter}
//         handleCDatefilter={handleCDatefilter}
//         handleCStatusFilter={handleCStatusFilter}
//       />
//       <Search
//         value={search}
//         placeholder={Strings.SEARCH}
//         width={SearchDimensions.WIDTH}
//         height={SearchDimensions.HEIGHT}
//         onChangeText={text => searchFilterFunction(text)}
//         borderWidth={1}
//         borderColor={Colors.DEFAULTGREY}
//         borderBottomColor={Colors.DEFAULTNONE}
//         borderBottomWidth={1}
//       />
//       {!loading ? (
//         <View style={SupportChatsStyles.listStyle}>
//           {noCoverstaions !== true ? (
//             <CommunicationList
//               params={route.params}
//               navigation={navigation}
//               conversations={filteredConv}
//               token={token}
//             />
//           ) : (
//             <CustomText
//               txtStyle={SupportChatsStyles.noCovStyle(fontSize)}
//               text={NO_CONVERSATIONS}
//             />
//           )}
//         </View>
//       ) : (
//         <Loader />
//       )}
//       <ActionButton
//         buttonColor={Colors.FAB_BTNCOLOR}
//         useNativeFeedback={true}
//         fixNativeFeedbackRadius={true}
//         size={IconSizes.SIZE40}
//         renderIcon={active =>
//           !active ? (
//             <Image
//               source={FAB_OPEN_ICON}
//               style={SupportChatsStyles.actionButtonIcon(iconSize)}
//             />
//           ) : (
//             <Image
//               source={FAB_OPEN_ICON}
//               style={SupportChatsStyles.actionButtonIcon(iconSize)}
//             />
//           )
//         }>
//         <ActionButton.Item
//           buttonColor={Colors.FAB_BTNCOLOR}
//           onPress={() =>
//             SubNavigation({
//               to: ADDEMAIL,
//               params: '',
//               navigation: navigation,
//             })
//           }
//           size={IconSizes.SIZE30}>
//           <Image
//             source={EMAIL_ICON}
//             style={SupportChatsStyles.actionButtonIcon(iconSize)}
//           />
//         </ActionButton.Item>
//         <ActionButton.Item
//           buttonColor={Colors.FAB_BTNCOLOR}
//           onPress={() =>
//             SubNavigation({
//               to: ADDCALL,
//               params: '',
//               navigation: navigation,
//             })
//           }
//           size={IconSizes.SIZE30}>
//           <Image
//             source={CALL_ICON}
//             style={SupportChatsStyles.actionButtonIcon(iconSize)}
//           />
//         </ActionButton.Item>
//         <ActionButton.Item
//           buttonColor={Colors.FAB_BTNCOLOR}
//           onPress={() =>
//             SubNavigation({
//               to: ADDTECHNICIAN,
//               params: '',
//               navigation: navigation,
//             })
//           }
//           size={IconSizes.SIZE30}>
//           <Image
//             source={CHAT_ICON}
//             style={SupportChatsStyles.actionButtonIcon(iconSize)}
//           />
//         </ActionButton.Item>
//       </ActionButton>
//       <DateTimePickerModal
//         isVisible={isDatePickerVisible}
//         mode={Strings.DATE}
//         onCancel={hideDatePicker}
//         onConfirm={handleConfirm}
//       />
//       <CommunicationTypeModal
//         Visible={cTypeModal}
//         closeModal={() => setCTypeModal(false)}
//         handleCommType={handleCommListByType}
//       />
//       <CommunicationStatusModal
//         Visible={cStatusModal}
//         closeModal={() => setCStatusModal(false)}
//       />
//     </SafeAreaView>
//   );
// };
// export default SupportChats;

import { StyleSheet, Text, View } from 'react-native'
import React from 'react'

const SupportChats = () => {
  return (
    <View>
      <Text>SupportChats</Text>
    </View>
  )
}

export default SupportChats

const styles = StyleSheet.create({})
