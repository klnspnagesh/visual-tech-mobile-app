import {
  FlatList,
  View,
  ToastAndroid,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ChatScreenStyle} from './ChatScreenStyle';
import {Client} from '@twilio/conversations';
import {getUserFromStorageAsync} from '../../../../services/LocalStorage';
import {
  CAMERANOTAVAILABLE,
  CAMERAPERMISSIONERROR,
  CAMERAPERMISSIONS,
  CAMERAUNAVAIL,
  CHATSCREEN,
  COPYTO,
  ChatScreen_Values,
  FORMDATAFILE,
  INPUT_EMPTY,
  MSG_ADDED,
  OTHERS,
  PICK_MEDIA,
  PRESENTATIONSTYLE,
  TWILIO_TOKEN,
  USERCANCELCAMERA,
} from '../../../../utils/constants';
import Loader from '../../../../utils/Loader';
import CustomTextInput from '../../../../components/molecules/CustomTextInput';
import CustomButton from '../../../../components/atoms/CustomButton';
import MessageBox from './MessageBox/MessageBox';
import ChatScreenHeader from './ChatScreenHeader';
import { pick, keepLocalCopy } from '@react-native-documents/picker';
import Search from '../../../workorder/search/Search';
import Strings from '../../../../utils/Strings';
import {theme} from '../../../../theme';
import {SearchDimensions} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import {communication_test_ids} from '../../../../utils/AutomationTestId';
import {
  getContactsAsync,
  getDeviceDetailsList,
  pushnotifcationasync,
} from '../../../../services/AuthService';
import AttachLoader from './AttachLoader';
import MessageLoader from './MessageLoader';
import { useLoginDetailsStore } from '../../../../store/globalStore';
import Walkthrough from '../../../../components/organisms/walkthrough/Walkthrough';
import {useWalkthroughTarget} from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import {CHAT_TOUR_ID, CHAT_WALKTHROUGH_STEPS} from './ChatScreenWalkthrough';

const ChatScreen = ({route, navigation}) => {
  const FlatListRef = useRef(null);
  const [messagesArr, setMessagesArr] = useState([]);
  const [dupMsgArr, setDupMsgArr] = useState([]);
  const [participantsDeviceIds, setParticipantsDeviceIds] = useState([]);
  const [conversationId, setConversationId] = useState({});
  const [userId, setUserId] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [attachLoading, setAttachLoading] = useState(false);

  const [msgLoading, setMsgLoading] = useState(false);
  const [search, setSearch] = useState('');
  const searchTourRef = useWalkthroughTarget(CHAT_TOUR_ID, 'search');
  const messagesTourRef = useWalkthroughTarget(CHAT_TOUR_ID, 'messages');
  const composeTourRef = useWalkthroughTarget(CHAT_TOUR_ID, 'compose');

  const getMessages = useCallback(async () => {
    try {
      const {chatId} = route.params;
      setLoading(true);
      const user = useLoginDetailsStore.getState()?.[Strings.TECH_NAME];
      setUserId(user);
      const res = await getContactsAsync();

      const deviceDetailsList = await getDeviceDetailsList();
      const technicianList = res.filter(
        item => item.name !== user && item.id !== 'EswarT',
      );

      const lastDeviceDetailsByTechnician = {};
      deviceDetailsList.forEach(device => {
        const matchingTechnician = technicianList.find(
          tech => tech.id === device.technician_code,
        );
        if (matchingTechnician) {
          const deviceWithTechnician = {
            ...device,
            avatar: matchingTechnician.avatar,
            name: matchingTechnician.name,
            email: matchingTechnician.email,
          };
          lastDeviceDetailsByTechnician[device.technician_code] =
            deviceWithTechnician;
        }
      });
      const Ttoken = await getUserFromStorageAsync(TWILIO_TOKEN);
      const client = TwilioClient(Ttoken);
      const conversation = await client.getConversationBySid(chatId);
      await getParticipantDeviceIDs(
        conversation,
        lastDeviceDetailsByTechnician,
        user,
      );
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
    } catch (error) {
      setLoading(false);
    }
  }, [route.params]);

  const TwilioClient = Ttoken => {
    return new Client(Ttoken);
  };

  const getParticipantDeviceIDs = async (
    conversation,
    lastDeviceDetailsByTechnician,
    user,
  ) => {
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
  };
  const messageAdded = useCallback(msg => {
    setMessagesArr(messages => [...messages, msg]);
    setDupMsgArr(messages => [...messages, msg]);
  }, []);

  const onSend = async () => {
    if (message === '') {
      ToastAndroid.showWithGravity(
        INPUT_EMPTY,
        ToastAndroid.SHORT,
        ToastAndroid.CENTER,
      );
    } else {
      try {
        setMsgLoading(true);
        const body = {
          message: {
            token: participantsDeviceIds[0],
            notification: {
              title: userId,
              body: message,
            },
            data: {
              type: CHATSCREEN,
              sender: userId,
              conversationId: conversationId.sid,
            },
          },
        };
        const res = await pushnotifcationasync(body);
        if (res?.error) {
          Alert.alert(res?.error?.message);
          setMessage('');
          setMsgLoading(false);
        } else {
          {
            conversationId.sendMessage(message);
            setMessage('');
            setMsgLoading(false);
          }
        }
      } catch (err) {
        setMessage('');
        setMsgLoading(false);
      }
    }
  };
  const updateCoversation = useCallback(async () => {
    const Ttoken = await getUserFromStorageAsync(TWILIO_TOKEN);
    const client = TwilioClient(Ttoken);
    client.on(MSG_ADDED, msg => messageAdded(msg));
  }, [messageAdded]);

  const attachmentFun = async () => {
    setAttachLoading(true);
    const formData = new FormData();
    let error = '';
    try {
      const [pickerResult] = await pick({
        presentationStyle: PRESENTATIONSTYLE,
      });

      if (!pickerResult) {
        ToastAndroid.showWithGravity(
          USERCANCELCAMERA,
          ToastAndroid.SHORT,
          ToastAndroid.CENTER,
        );
        return;
      }

      // Simulate errorCode handling if your app uses custom logic
      if (pickerResult.errorCode === CAMERAUNAVAIL) {
        ToastAndroid.showWithGravity(
          CAMERANOTAVAILABLE,
          ToastAndroid.SHORT,
          ToastAndroid.CENTER,
        );
        return;
      } else if (pickerResult.errorCode === CAMERAPERMISSIONS) {
        ToastAndroid.showWithGravity(
          CAMERAPERMISSIONERROR,
          ToastAndroid.SHORT,
          ToastAndroid.CENTER,
        );
        return;
      } else if (pickerResult.errorCode === OTHERS) {
        ToastAndroid.showWithGravity(
          pickerResult.errorMessage,
          ToastAndroid.SHORT,
          ToastAndroid.CENTER,
        );
        return;
      }

      const [localCopy] = await keepLocalCopy({
        files: [
          {
            uri: pickerResult.uri,
            fileName: pickerResult.name ?? 'fallbackName',
          },
        ],
        destination: COPYTO,
      });

      const fileToSend = {
        ...pickerResult,
        uri: localCopy.uri,
      };

      if (
        pickerResult.type === PICK_MEDIA.JPEG ||
        pickerResult.type === PICK_MEDIA.PNG ||
        pickerResult.type === PICK_MEDIA.JPG ||
        pickerResult.type === PICK_MEDIA.PDF ||
        pickerResult.type === PICK_MEDIA.MP4
      ) {
        formData.append(FORMDATAFILE, fileToSend);
        await conversationId.sendMessage(formData);
        setAttachLoading(false);
      }
    } catch (err) {
      error = err.message;
    } finally {
      if (error.length > 0) {
        ToastAndroid.showWithGravity(
          error,
          ToastAndroid.SHORT,
          ToastAndroid.CENTER,
        );
      }
      setAttachLoading(false);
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
    <View style={ChatScreenStyle.container}>
      <ChatScreenHeader
        userId={userId}
        conversation={conversationId}
        navigation={navigation}
        wono={route?.params?.wono}
      />
      {/* Block wrapper in the screen's column, for the page tour only. */}
      <View ref={searchTourRef} collapsable={false}>
        <Search
          onChangeText={text => searchFilterFunction(text)}
          placeholder={Strings.NAME}
          value={search}
          width={SearchDimensions.WIDTH}
          height={SearchDimensions.HEIGHT}
          backgroundColor={Colors.searchbgColor}
          inputStyle={{fontFamily: theme.fontFamily.medium}}
          borderBottomWidth={2}
          borderBottomColor={Colors.shadowColor}
        />
      </View>
      <View style={ChatScreenStyle.BorderLine} />
      <KeyboardAvoidingView
        style={{flex: 1, justifyContent: 'center'}}
        behavior={Platform.OS === 'ios' ? 'padding' : null}>
        {!loading ? (
          <View ref={messagesTourRef} collapsable={false} style={ChatScreenStyle.flatListView}>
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
              renderItem={({item}) => (
                <MessageBox item={item} userId={userId} />
              )}
            />
          </View>
        ) : (
          <Loader />
        )}
        <View ref={composeTourRef} collapsable={false} style={ChatScreenStyle.footerView}>
          {!attachLoading ? (
            <CustomButton
              btnStyle={ChatScreenStyle.attachButtonView}
              imageUrl={require('../../../../assets/Images/Attach.png')}
              imageStyle={ChatScreenStyle.attachImage}
              onClick={attachmentFun}
              testID={communication_test_ids.chat_attach_button}
            />
          ) : (
            <AttachLoader />
          )}
          <CustomTextInput
            placeholder={ChatScreen_Values.Type_Message}
            style={ChatScreenStyle.textInputView}
            placeholderTextColor={Colors.black}
            inputStyle={ChatScreenStyle.textInput}
            value={message}
            onChangeText={text => setMessage(text)}
            testID={communication_test_ids.chat_message_input}
            accessible={true}
            accessibilityLabel={communication_test_ids.chat_message_input}
          />
          {!msgLoading ? (
            <CustomButton
              btnStyle={ChatScreenStyle.sendButtonView}
              imageUrl={require('../../../../assets/Images/Send_main.png')}
              imageStyle={ChatScreenStyle.sendImage}
              onClick={onSend}
              testID={communication_test_ids.chat_send_button}
              msgLoading={msgLoading}
            />
          ) : (
            <MessageLoader />
          )}
        </View>
      </KeyboardAvoidingView>
      <Walkthrough
        tourId={CHAT_TOUR_ID}
        steps={CHAT_WALKTHROUGH_STEPS}
        ready={!loading}
      />
    </View>
  );
};

export default ChatScreen;
