import {FlatList, View, ToastAndroid, Alert, KeyboardAvoidingView} from 'react-native';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ChatScreenStyle} from './ChatScreenStyle';
import {Client} from '@twilio/conversations';
import {getUserFromStorageAsync} from '../../../../services/LocalStorage';
import {
  CAMERANOTAVAILABLE,
  CAMERAPERMISSIONERROR,
  CAMERAPERMISSIONS,
  CAMERAUNAVAIL,
  CHANNEL_SOUND,
  CHATSCREEN,
  COPYTO,
  ChatScreen_Values,
  EMP_NAME,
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
import AttachLoader from './AttachLoader';
import MessageLoader from './MessageLoader';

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

  const getMessages = useCallback(async () => {
    try {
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
    console.info(lastDeviceDetailsByTechnician,'kfksdjflksjdklf')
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
      console.log(error, 'errroororo');
    }

    } catch (error) {
      setLoading(false)
      console.log(error,'errroororo')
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
    console.log(filteredDeviceIds, 'filteredDeviceIds');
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
    } 
    else {
      try {
      setMsgLoading(true);
      const body = {
        "message":{
          token:participantsDeviceIds[0],
        notification: {
          title: userId,
          body: message,
          // sound: CHANNEL_SOUND,
          // priority: Importance.HIGH,
          // show_in_foreground: true,
          // content_available: true,
        },
        data: {
          type: CHATSCREEN,
          sender: userId,
          conversationId: conversationId.sid,
        },
      }};
        const res = await pushnotifcationasync(body);
        if (res?.error) {
          // conversationId.sendMessage(message);
          Alert.alert(res?.error?.message)
          setMessage('');
          setMsgLoading(false);
        }
        else{
          {
            conversationId.sendMessage(message);
            setMessage('');
            setMsgLoading(false);
          }
        }
      } catch (err) {
        console.log(err, 'ajsfkljsdf');
        // conversationId.sendMessage(message);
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
      const pickerResult = await DocumentPicker.pickSingle({
        presentationStyle: PRESENTATIONSTYLE,
        copyTo: COPYTO,
      });

      if (pickerResult.didCancel) {
        ToastAndroid.showWithGravity(
          USERCANCELCAMERA,
          ToastAndroid.SHORT,
          ToastAndroid.CENTER,
        );
        return;
      } else if (pickerResult.errorCode === CAMERAUNAVAIL) {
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
      } else {
        if (
          pickerResult.type === PICK_MEDIA.JPEG ||
          pickerResult.type === PICK_MEDIA.PNG ||
          pickerResult.type === PICK_MEDIA.JPG
        ) {
          formData.append(FORMDATAFILE, pickerResult);
          await conversationId.sendMessage(formData);
          setAttachLoading(false);
        }
        if (
          pickerResult.type === PICK_MEDIA.PDF ||
          pickerResult.type === PICK_MEDIA.MP4
        ) {
          formData.append(FORMDATAFILE, pickerResult);
          await conversationId.sendMessage(formData);
          setAttachLoading(false);
        }
      }
    } catch (err) {
      error = err.message;
    } finally {
      error.length > 0 &&
        ToastAndroid.showWithGravity(
          error,
          ToastAndroid.SHORT,
          ToastAndroid.CENTER,
        );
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
    <SafeAreaView style={ChatScreenStyle.container}>
      <ChatScreenHeader
        userId={userId}
        conversation={conversationId}
        navigation={navigation}
        wono={route?.params?.wono}
      />
      <Search
        onChangeText={text => searchFilterFunction(text)}
        placeholder={Strings.NAME}
        value={search}
        width={SearchDimensions.WIDTH}
        height={SearchDimensions.HEIGHT}
        backgroundColor={Colors.searchbgColor}
        inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
        borderBottomWidth={2}
        borderBottomColor={Colors.shadowColor}
      />
      <View style={ChatScreenStyle.BorderLine} />
      <KeyboardAvoidingView style={{flex:1,justifyContent:'center'}} behavior= {(Platform.OS === 'ios')? "padding" : null}>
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
        {!attachLoading ? (
          <CustomButton
            btnStyle={ChatScreenStyle.attachButtonView}
            imageUrl={require('../../../../assets/Images/Attach.png')}
            imageStyle={ChatScreenStyle.attachImage}
            onClick={attachmentFun}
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
        />
        {!msgLoading ? (
          <CustomButton
            btnStyle={ChatScreenStyle.sendButtonView}
            imageUrl={require('../../../../assets/Images/Send_main.png')}
            imageStyle={ChatScreenStyle.sendImage}
            onClick={onSend}
            msgLoading={msgLoading}
          />
        ) : (
          <MessageLoader />
        )}
      </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ChatScreen;
