import React, {useCallback, useEffect, useState} from 'react';
import CustomText from '../../../components/atoms/CustomText';
import TopTabs from './TopTabs/TopTabs';
import {AddTechnicianStyles} from './AddTechnicianStyles';
import {SafeAreaView} from 'react-native-safe-area-context';
import Search from '../../workorder/search/Search';
import {SearchDimensions} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import {Alert, View} from 'react-native';
import BottomButtons from './BottomButtons/BottomButtons';
import {
  addParticipant,
  createConversationAsync,
  getContactsAsync,
} from '../../../services/AuthService';
import {CHATSCREEN, EMP_NAME} from '../../../utils/constants';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import TechnicianList from './TechnicianList/TechnicianList';
import Loader from '../../../utils/Loader';
import {SubNavigation} from '../../../navigation/SubNavigation';
import Colors from '../../../utils/Colors';

const AddTechnician = ({navigation, route}) => {
  const {type} = route.params;
  const [search, setSearch] = useState('');
  const [chatId, setChatId] = useState('');
  const [techList, setTechList] = useState([]);
  const [tempTechList, setTempTechList] = useState([]);
  const [addMemembers, setAddMemembers] = useState(false);
  const [recentCalls, setRecentCalls] = useState(true);
  const [cantacts, setCantacts] = useState(true);
  const [groups, setGroups] = useState(false);
  const [loading, setLoading] = useState(false);

  const getTechnician = useCallback(async () => {
    setLoading(true);
    const res = await getContactsAsync();
    const user = await getUserFromStorageAsync(EMP_NAME);
    const technicianList = res.filter(item => item.name !== user);
    setTechList(technicianList);
    setTempTechList(technicianList);
    setLoading(false);
  }, []);

  useEffect(() => {
    getTechnician();
  }, [getTechnician]);

  const handleSearchTechNameFun = text => {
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
  };
  const addTechnicianFun = async item => {
    setLoading(true);
    const name = item.name;
    if (chatId.length === 0) {
      const user = await getUserFromStorageAsync(EMP_NAME);
      const res = await createConversationAsync(name);
      if (res.sucess) {
        setChatId(res.token);
        const addSender = await addParticipant(res.token, user);
        if (addSender.sucess) {
          addParticipantFun(res.token, name);
        }
      }
    } else {
      addParticipantFun(chatId, name);
    }
  };

  const addParticipantFun = async (Chattoken, name) => {
    const addReceiver = await addParticipant(Chattoken, name);
    if (addReceiver.sucess) {
      Alert.alert(addReceiver.sucess);
      setLoading(false);
    }
  };
  const cancelButtonFun = () => {
    navigation.goBack();
  };

  const beeginChatFun = () => {
    if (type === Strings.CALL) {
      Alert.alert('Call Functionality need to be done');
    } else if (type === Strings.CHAT) {
      SubNavigation({
        to: CHATSCREEN,
        params: {chatId: chatId},
        navigation: navigation,
      });
      setChatId('');
    } else {
      Alert.alert('Email Functionality need to be done');
    }
  };

  return (
    <SafeAreaView style={AddTechnicianStyles.container}>
      <TopTabs
        addMemembers={addMemembers}
        recentCalls={recentCalls}
        onClickRecentCalls={() => {
          setRecentCalls(!recentCalls);
          setAddMemembers(!addMemembers);
        }}
        onClickAddMembers={() => {
          setRecentCalls(!recentCalls);
          setAddMemembers(!addMemembers);
        }}
      />
      <View style={AddTechnicianStyles.customTextView}>
        <CustomText
          text={'OTHER MEMBERS OF YOUR ORGANIZATION'}
          txtStyle={AddTechnicianStyles.customTextStyle}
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
            />
          ) : (
            <Loader />
          )}
        </>
      ) : (
        <View style={AddTechnicianStyles.recentCallsStyle} />
      )}
      <BottomButtons
        cancelButtonFun={cancelButtonFun}
        beginChatFun={beeginChatFun}
        addMemembers={addMemembers}
        typeOfCommunication={type}
      />
    </SafeAreaView>
  );
};

export default AddTechnician;
