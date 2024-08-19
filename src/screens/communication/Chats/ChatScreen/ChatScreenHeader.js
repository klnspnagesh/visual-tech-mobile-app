import {View, Text, TouchableOpacity, Image, Linking} from 'react-native';
import React, {useEffect, useCallback, useState} from 'react';
import {ChatScreenHeaderStyle} from './ChatScreenHeaderStyle';
import Strings from '../../../../utils/Strings';
import AvatarOverlay from './AvatarOverlay/AvatarOverlay';
import {getContactsAsync} from '../../../../services/AuthService';
import {Telephone_Link, WO} from '../../../../utils/constants';
import {useFontSize} from '../../../../components/FontSizeContext';

const BACK_ARROW = require('../../../../assets/Images/Backimg.png');
const CALL_ICON = require('../../../../assets/Images/Call.png');
const VIDEO_CAM = require('../../../../assets/Images/videocam.png');
const ELLIPSE = require('../../../../assets/Images/Ellipse.png');

const ChatScreenHeader = ({userId, conversation, navigation, wono}) => {
  console.log(wono, 'linejgdhg');
  const {fontSize, iconSize} = useFontSize();
  const [participantList, setParticipantList] = useState([]);
  const getMembersList = useCallback(async () => {
    const res = await getContactsAsync();
    const technicianList = res.filter(item => item.name !== userId);
    const conversationPartArr = await conversation.getParticipants();
    const membersList = conversationPartArr.map(item => item.identity);
    const chatParticipantsArr = technicianList
      .filter(tech => membersList.includes(tech.name))
      .map(person => ({
        id: person.id,
        name: person.name,
        imageUrl: person.avatar,
      }));
    setParticipantList(chatParticipantsArr);
  }, [conversation, userId]);

  useEffect(() => {
    getMembersList();
  }, [getMembersList]);

  return (
    <View style={ChatScreenHeaderStyle.mainRow}>
      <View style={{flexDirection: 'row', paddingHorizontal: 10}}>
        <TouchableOpacity
          onPress={() => {
            navigation.goBack();
          }}
          style={ChatScreenHeaderStyle.backImg}>
          <Image
            source={BACK_ARROW}
            style={ChatScreenHeaderStyle.backImageStyle(iconSize)}
          />
        </TouchableOpacity>
        <View style={ChatScreenHeaderStyle.middleView}>
          <Text style={ChatScreenHeaderStyle.headerTxt(fontSize)}>
            {Strings.SUPPORT_CHAT}
          </Text>
          <Text style={ChatScreenHeaderStyle.secondaryTxt(fontSize)}>
            {WO}
            {wono} • {userId}
          </Text>
        </View>
      </View>
      <View style={{flexDirection: 'row'}}>
        {/* <TouchableOpacity>
          <AvatarOverlay avatars={participantList} />
        </TouchableOpacity> */}
        <TouchableOpacity
          onPress={() => {
            Linking.openURL(Telephone_Link);
          }}>
          <View style={ChatScreenHeaderStyle.callView}>
            <Image
              source={CALL_ICON}
              style={ChatScreenHeaderStyle.callImageStyle(iconSize)}
            />
          </View>
        </TouchableOpacity>
        {/* <TouchableOpacity>
          <View style={ChatScreenHeaderStyle.videocamView}>
            <Image
              source={VIDEO_CAM}
              style={ChatScreenHeaderStyle.videocamImageStyle(iconSize)}
            />
          </View>
        </TouchableOpacity> */}
        <TouchableOpacity style={ChatScreenHeaderStyle.ellipseView}>
          <Image
            source={ELLIPSE}
            style={ChatScreenHeaderStyle.ellipseImageStyle(iconSize)}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ChatScreenHeader;
