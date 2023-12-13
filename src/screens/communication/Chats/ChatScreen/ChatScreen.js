import {FlatList, View, Alert} from 'react-native';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ChatScreenStyle} from './ChatScreenStyle';
import {Client} from '@twilio/conversations';
import {getUserFromStorageAsync} from '../../../../services/LocalStorage';
import {
  CHANNEL_SOUND,
  CHATSCREEN,
  EMP_NAME,
  INPUT_EMPTY,
  MSG_ADDED,
  TWILIO_TOKEN,
} from '../../../../utils/constants';
import Loader from '../../../../utils/Loader';
import CustomTextInput from '../../../../components/molecules/CustomTextInput';
import CustomButton from '../../../../components/atoms/CustomButton';
import MessageBox from './MessageBox/MessageBox';
import ChatScreenHeader from './ChatScreenHeader';
import {SafeAreaView} from 'react-native-safe-area-context';
import DocumentPicker from 'react-native-document-picker';
import Search from '../../../workorder/search/Search';
import Strings from '../../../../utils/Strings';
import {FontsFamily, SearchDimensions} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import {
  getContactsAsync,
  getDeviceDetailsList,
  pushnotifcationasync,
} from '../../../../services/AuthService';
import {Importance} from 'react-native-push-notification';

const ChatScreen = ({route, navigation}) => {
  const FlatListRef = useRef(null);
  const [messagesArr, setMessagesArr] = useState([]);
  const [dupMsgArr, setDupMsgArr] = useState([]);
  const [participantsDeviceIds, setParticipantsDeviceIds] = useState([]);
  const [conversationId, setConversationId] = useState({});
  const [userId, setUserId] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const getMessages = useCallback(async () => {
    const {chatId} = route.params;
    setLoading(true);
    const user = await getUserFromStorageAsync(EMP_NAME);
    setUserId(user);
    const res = await getContactsAsync();
    const deviceDetailsList = await getDeviceDetailsList();

    const technicianList = res.filter(
      item => item.name !== user && item.id !== 'EswarT',
    );
    const lastDeviceDetailsByTechnician = {};
    deviceDetailsList.forEach(device => {
      const matchingTechnician = technicianList.find(
        tech => JSON.parse(tech.id) === device.technician_id,
      );
      if (matchingTechnician) {
        const deviceWithTechnician = {
          ...device,
          avatar: matchingTechnician.avatar,
          name: matchingTechnician.name,
          email: matchingTechnician.email,
        };
        lastDeviceDetailsByTechnician[device.technician_id] =
          deviceWithTechnician;
      }
    });
    const Ttoken = await getUserFromStorageAsync(TWILIO_TOKEN);
    const client = TwilioClient(Ttoken);
    const conversation = await client.getConversationBySid(chatId);
    let participantsList = await conversation.getParticipants();
    participantsList = participantsList.filter(
      participant => participant.identity !== user,
    );
    const filteredDeviceIds = Object.values(lastDeviceDetailsByTechnician)
      .filter(device =>
        participantsList.some(
          participant => participant.identity === device.name,
        ),
      )
      .map(device => device.device_id);
    setParticipantsDeviceIds(filteredDeviceIds);
    setConversationId(conversation);
    const messagesCount = await conversation.getMessagesCount();
    if (messagesCount === 0) {
      setLoading(false);
      setMessagesArr([]);
    } else {
      const messagesList = await conversation.getMessages(messagesCount);
      setMessagesArr(messagesList.items);
      setDupMsgArr(messagesList.items);
      setLoading(false);
    }
  }, [route.params]);

  const TwilioClient = Ttoken => {
    return new Client(Ttoken);
  };

  const messageAdded = useCallback(msg => {
    setMessagesArr(messages => [...messages, msg]);
    setDupMsgArr(messages => [...messages, msg]);
  }, []);

  const onSend = async () => {
    if (message === '') {
      Alert.alert(INPUT_EMPTY);
    } else {
      const body = {
        registration_ids: participantsDeviceIds,
        notification: {
          title: userId,
          body: message,
          sound: CHANNEL_SOUND,
          priority: Importance.HIGH,
          show_in_foreground: true,
          content_available: true,
        },
        data: {
          type: CHATSCREEN,
          sender: userId,
          conversationId: conversationId.sid,
        },
      };
      try {
        const res = await pushnotifcationasync(body);

        if (res.success >= 0) {
          conversationId.sendMessage(message);
          setMessage('');
        }
      } catch (err) {
        conversationId.sendMessage(message);
        setMessage('');
      }
    }
  };
  const updateCoversation = useCallback(async () => {
    const Ttoken = await getUserFromStorageAsync(TWILIO_TOKEN);
    const client = TwilioClient(Ttoken);
    client.on(MSG_ADDED, msg => messageAdded(msg));
  }, [messageAdded]);

  const attachmentFun = async () => {
    const formData = new FormData();

    try {
      const pickerResult = await DocumentPicker.pickSingle({
        presentationStyle: 'fullScreen',
        copyTo: 'cachesDirectory',
      });

      if (pickerResult.didCancel) {
        Alert.alert('User cancelled camera picker');
        return;
      } else if (pickerResult.errorCode === 'camera_unavailable') {
        Alert.alert('Camera not available on device');
        return;
      } else if (pickerResult.errorCode === 'permission') {
        Alert.alert('Permission not satisfied');
        return;
      } else if (pickerResult.errorCode === 'others') {
        Alert.alert(pickerResult.errorMessage);
        return;
      } else {
        if (
          pickerResult.type === 'image/jpeg' ||
          pickerResult.type === 'image/png' ||
          pickerResult.type === 'image/jpg'
        ) {
          formData.append('file', pickerResult);
          conversationId.sendMessage(formData);
        }
        if (
          pickerResult.type === 'application/pdf' ||
          pickerResult.type === 'video/mp4'
        ) {
          formData.append('file', pickerResult);
          conversationId.sendMessage(formData);
        }
      }
    } catch (err) {
      Alert.alert(err.message);
    }
  };

  const searchFilterFunction = text => {
    if (text) {
      const searchArr = [...dupMsgArr];
      const searchResults = searchArr.filter(item => {
        return item?.body
          ?.toString()
          .toLowerCase()
          .includes(text?.toLowerCase());
      });
      setMessagesArr(text.length > 0 ? searchResults : messagesArr);
    }
    setSearch(text);
  };

  useEffect(() => {
    getMessages();
  }, [getMessages]);

  useEffect(() => {
    updateCoversation();
  }, [updateCoversation]);

  return (
    <SafeAreaView style={ChatScreenStyle.container}>
      <ChatScreenHeader
        userId={userId}
        conversation={conversationId}
        navigation={navigation}
      />
      <Search
        onChangeText={text => searchFilterFunction(text)}
        placeholder={Strings.SEARCH}
        value={search}
        width={SearchDimensions.WIDTH}
        height={SearchDimensions.HEIGHT}
        backgroundColor={Colors.searchbgColor}
        inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
        borderBottomWidth={2}
        borderBottomColor={Colors.shadowColor}
      />
      <View style={ChatScreenStyle.BorderLine} />
      {!loading ? (
        <View style={ChatScreenStyle.flatListView}>
          <FlatList
            ref={FlatListRef}
            data={messagesArr}
            onContentSizeChange={() =>
              messagesArr.length > 0 && FlatListRef.current.scrollToEnd()
            }
            onLayout={() =>
              messagesArr.length > 0 && FlatListRef.current.scrollToEnd()
            }
            keyExtractor={item => item.sid}
            renderItem={({item}) => <MessageBox item={item} userId={userId} />}
          />
        </View>
      ) : (
        <Loader />
      )}
      <View style={ChatScreenStyle.footerView}>
        <CustomButton
          btnStyle={ChatScreenStyle.attachButtonView}
          imageUrl={require('../../../../assets/Images/Attach.png')}
          imageStyle={ChatScreenStyle.attachImage}
          onClick={attachmentFun}
        />
        <CustomTextInput
          placeholder={'Type a message'}
          style={ChatScreenStyle.textInputView}
          inputStyle={ChatScreenStyle.textInput}
          value={message}
          onChangeText={text => setMessage(text)}
        />
        <CustomButton
          btnStyle={ChatScreenStyle.sendButtonView}
          imageUrl={require('../../../../assets/Images/Send_main.png')}
          imageStyle={ChatScreenStyle.sendImage}
          onClick={onSend}
        />
      </View>
    </SafeAreaView>
  );
};

export default ChatScreen;
