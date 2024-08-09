import React, {useCallback, useEffect, useState} from 'react';
import CustomText from '../../../components/atoms/CustomText';
import TopTabs from './TopTabs/TopTabs';
import {AddTechnicianStyles} from './AddTechnicianStyles';
import {SafeAreaView} from 'react-native-safe-area-context';
import Search from '../../workorder/search/Search';
import {SearchDimensions} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import {ToastAndroid, View} from 'react-native';
import BottomButtons from './BottomButtons/BottomButtons';
import {
  addParticipant,
  deleteCoversation,
  generateVideoToken,
  getContactsAsync,
  getDeviceDetailsList,
  pushnotifcationasync,
  removeParticipants,
} from '../../../services/AuthService';
import {
  CALL_TYPE,
  CHATSCREEN,
  EMP_NAME,
  VIDEOROOM,
  CHAT_TYPE,
  CHANNEL_SOUND,
  PN_BODY,
  ROOM_NAME,
  BEGINCHATERROR,
  TWILIO_TOKEN,
  AddTechnician_Values,
  SUPPORT_CHAT_WITH,
} from '../../../utils/constants';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import TechnicianList from './TechnicianList/TechnicianList';
import Loader from '../../../utils/Loader';
import {SubNavigation} from '../../../navigation/SubNavigation';
import CheckPermissions from '../../../components/organisms/CheckPermissions';
import Colors from '../../../utils/Colors';
import {Importance} from 'react-native-push-notification';
import SelectedTechList from './TechnicianList/SelectedTechList';
import {Client} from '@twilio/conversations';
import {useFontSize} from '../../../components/FontSizeContext';

const AddTechnician = ({navigation, route}) => {
  const {fontSize, iconSize} = useFontSize();
  const [search, setSearch] = useState('');
  const [chatId, setChatId] = useState('');
  const [techList, setTechList] = useState([]);
  const [tempTechList, setTempTechList] = useState([]);
  const [selectedPaticipantList, setSelectedPaticipantList] = useState([]);
  const [selectedCallList, setSelectedCallList] = useState([]);
  const [addMemembers, setAddMemembers] = useState(false);
  const [recentCalls, setRecentCalls] = useState(true);
  const [cantacts, setCantacts] = useState(true);
  const [groups, setGroups] = useState(false);
  const [loading, setLoading] = useState(false);

  const getTechnician = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getContactsAsync();
      console.log(res, 'line74');
      const user = await getUserFromStorageAsync(EMP_NAME);
      console.log(user, 'liner');
      const deviceDetailsList = await getDeviceDetailsList();
      console.log(deviceDetailsList, 'line65');
      const technicianList = res.filter(
        item =>
          item.name !== user &&
          item.id !== AddTechnician_Values.Tech_Filter_Name,
      );

      const lastDeviceDetailsByTechnician = {};
      console.log(technicianList, 'line77');
      console.log(deviceDetailsList, 'device');
      deviceDetailsList.forEach(device => {
        const matchingTechnician = technicianList.find(
          // tech => JSON.parse(tech.id) === device.technician_id,
          tech => tech.id === device.technician_code,
        );
        console.log(matchingTechnician, 'linematchingTechnician');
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

      const lastDeviceDetailsList = Object.values(
        lastDeviceDetailsByTechnician,
      );
      console.log(lastDeviceDetailsList, 'line838');
      setTechList(lastDeviceDetailsList);
      setTempTechList(lastDeviceDetailsList);
      setLoading(false);
    } catch (err) {
      console.log(err, 'line100');
    }
  }, []);
  const TwilioClient = Ttoken => {
    return new Client(Ttoken);
  };
  useEffect(() => {
    getTechnician();
  }, [getTechnician]);

  const handleSearchTechNameFun = text => {
    setLoading(true);
    const lowercaseText = text.toLowerCase();
    const tempTechArr = [...techList];
    const searchResults =
      text.length > 0
        ? tempTechArr.filter(item =>
            item?.name?.toString().toLowerCase().includes(lowercaseText),
          )
        : tempTechList;

    setTechList(searchResults);
    setSearch(text);
    setLoading(false);
  };

  const addTechnicianFun = async item => {
    setLoading(true);
    const name = item.name;
    if (route.params.type === CALL_TYPE) {
      const selectedTech = techList.find(
        tech => tech.technician_code === item.technician_code,
      );
      setSelectedCallList(Techlist => [...Techlist, selectedTech.device_id]);
      const filteredTechList = techList.filter(
        device => device.technician_code !== selectedTech.technician_code,
      );
      setTechList(filteredTechList);
      setLoading(false);
    } else {
      if (chatId.length === 0) {
        const user = await getUserFromStorageAsync(EMP_NAME);
        const Ttoken = await getUserFromStorageAsync(TWILIO_TOKEN);
        const client = TwilioClient(Ttoken);
        const wono = route?.params?.sono ? Number(route?.params?.sono) : '';
        const res = await client.createConversation({
          attributes: {wono: wono},
          friendlyName: SUPPORT_CHAT_WITH(name),
        });
        if (res?.sid) {
          setChatId(res.sid);
          const addSender = await addParticipant(res.sid, user);
          if (addSender.sucess) {
            addParticipantFun(res.sid, name, item);
          }
        }
      } else {
        addParticipantFun(chatId, name, item);
      }
    }
  };

  const addParticipantFun = async (Chattoken, name, item) => {
    const addReceiver = await addParticipant(Chattoken, name);
    if (addReceiver.sucess) {
      ToastAndroid.showWithGravity(
        addReceiver.sucess,
        ToastAndroid.SHORT,
        ToastAndroid.CENTER,
      );
      const selectedTech = techList.find(
        tech => tech.technician_code === item.technician_code,
      );
      setSelectedPaticipantList(Plist => [...Plist, selectedTech]);
      setSelectedCallList(Techlist => [...Techlist, selectedTech.device_id]);
      const filteredTechList = techList.filter(
        device => device.technician_code !== selectedTech.technician_code,
      );
      setTechList(filteredTechList);
      setLoading(false);
    }
  };
  const cancelButtonFun = () => {
    navigation.goBack();
  };

  const beeginChatFun = async () => {
    if (selectedCallList.length > 0) {
      if (route.params.type === CALL_TYPE) {
        const roomName = ROOM_NAME;
        const userId = await getUserFromStorageAsync(EMP_NAME);
        const body = {
          registration_ids: selectedCallList,
          notification: {
            title: userId,
            body: userId + PN_BODY,
            sound: CHANNEL_SOUND,
            priority: Importance.HIGH,
            show_in_foreground: true,
            content_available: true,
          },
          data: {
            roomname: roomName,
            type: VIDEOROOM,
            sender: userId,
          },
        };
        try {
          const res = await pushnotifcationasync(body);
          if (res.success) {
            CheckPermissions(async () => {
              const data = await generateVideoToken(userId, roomName);
              if (data.token) {
                const token = data.token;
                navigation.navigate(VIDEOROOM, {
                  roomName,
                  token,
                });
              }
            });
          }
        } catch (err) {}
      } else if (route.params.type === CHAT_TYPE) {
        const wono = route?.params?.sono ? Number(route?.params?.sono) : '';
        SubNavigation({
          to: CHATSCREEN,
          params: {chatId: chatId, wono: wono},
          navigation: navigation,
        });
        setChatId('');
      } else {
        ToastAndroid.showWithGravity(
          AddTechnician_Values.Email_Fun,
          ToastAndroid.SHORT,
          ToastAndroid.CENTER,
        );
      }
    } else {
      ToastAndroid.showWithGravity(
        BEGINCHATERROR,
        ToastAndroid.SHORT,
        ToastAndroid.CENTER,
      );
    }
  };

  const onClickRecentCalls = () => {
    setRecentCalls(!recentCalls);
    setAddMemembers(!addMemembers);
  };

  const onClickAddMembers = () => {
    setRecentCalls(!recentCalls);
    setAddMemembers(!addMemembers);
  };

  const removeParticipant = async item => {
    setLoading(true);
    if (
      !techList.some(
        techItem => techItem.technician_code === item.technician_code,
      )
    ) {
      const Ttoken = await getUserFromStorageAsync(TWILIO_TOKEN);
      const client = TwilioClient(Ttoken);
      const conversation = await client.getConversationBySid(chatId);
      const participant = await conversation.getParticipantByIdentity(
        item.name,
      );
      if (conversation._participants.size > 2) {
        const res = await removeParticipants(conversation.sid, participant.sid);
        if (res?.sucess) {
          const filteredTechList = selectedPaticipantList.filter(
            device => device.technician_code !== item.technician_code,
          );
          setSelectedPaticipantList(filteredTechList);
          setTechList(Plist => [...Plist, item]);
          setLoading(false);
        }
      } else {
        const res = await deleteCoversation(conversation.sid);
        if (res?.sucess) {
          const filteredTechList = selectedPaticipantList.filter(
            device => device.technician_code !== item.technician_code,
          );
          setSelectedPaticipantList(filteredTechList);
          setTechList(Plist => [...Plist, item]);
          setLoading(false);
        }
      }
    }
  };
  return (
    <SafeAreaView style={AddTechnicianStyles.container}>
      <TopTabs
        addMemembers={addMemembers}
        recentCalls={recentCalls}
        typeOfCommunication={route.params.type}
        onClickRecentCalls={onClickRecentCalls}
        onClickAddMembers={onClickAddMembers}
      />
      <View style={AddTechnicianStyles.customTextView}>
        <CustomText
          text={AddTechnician_Values.Other_Mem_Organization}
          txtStyle={AddTechnicianStyles.customTextStyle(fontSize)}
        />
      </View>
      <Search
        value={search}
        placeholder={Strings.ADD_MEM_SEARCH}
        width={SearchDimensions.WIDTH}
        height={SearchDimensions.HEIGHT}
        backgroundColor={Colors.searchbgColor}
        isIconVisible={true}
        onChangeText={text => handleSearchTechNameFun(text)}
      />
      {addMemembers ? (
        <>
          {!loading ? (
            <TechnicianList
              cantacts={cantacts}
              groups={groups}
              techList={techList}
              addTechnicianFun={item => addTechnicianFun(item)}
              onClickCantacts={() => {
                setCantacts(!cantacts);
                setGroups(!groups);
              }}
              onClickGroups={() => {
                setCantacts(!cantacts);
                setGroups(!groups);
              }}
              Participant_Count={selectedCallList}
            />
          ) : (
            <Loader />
          )}
        </>
      ) : (
        <SelectedTechList
          techList={selectedPaticipantList}
          removeParticipant={item => removeParticipant(item)}
        />
      )}
      <BottomButtons
        cancelButtonFun={cancelButtonFun}
        beginChatFun={beeginChatFun}
        addMemembers={addMemembers}
        typeOfCommunication={route.params.type}
        Participant_Count={selectedCallList.length}
      />
    </SafeAreaView>
  );
};

export default AddTechnician;
