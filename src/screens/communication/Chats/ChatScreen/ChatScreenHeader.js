import {View, Text, TouchableOpacity, Image, Linking} from 'react-native';
import React, {useEffect, useCallback, useState} from 'react';
import {ChatScreenHeaderStyle} from './ChatScreenHeaderStyle';
import Strings from '../../../../utils/Strings';
import AvatarOverlay from './AvatarOverlay/AvatarOverlay';
import {getContactsAsync} from '../../../../services/AuthService';
import {Telephone_Link, WO} from '../../../../utils/constants';

const BACK_ARROW = require('../../../../assets/Images/ChatBackIcon.png');
const CALL_ICON = require('../../../../assets/Images/Call.png');
const VIDEO_CAM = require('../../../../assets/Images/videocam.png');
const ELLIPSE = require('../../../../assets/Images/Ellipse.png');

const ChatScreenHeader = ({userId, conversation, navigation, wono}) => {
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
      <TouchableOpacity
        onPress={() => {
          navigation.goBack();
        }}
        style={ChatScreenHeaderStyle.backImg}>
        <Image
          source={BACK_ARROW}
          style={ChatScreenHeaderStyle.backImageStyle}
        />
      </TouchableOpacity>
      <View style={ChatScreenHeaderStyle.middleView}>
        <Text style={ChatScreenHeaderStyle.headerTxt}>
          {Strings.SUPPORT_CHAT}
        </Text>
        <Text style={ChatScreenHeaderStyle.secondaryTxt}>
          {WO}
          {wono} • {userId}
        </Text>
      </View>
      <View style={ChatScreenHeaderStyle.rightView}>
        <TouchableOpacity>
          <AvatarOverlay avatars={participantList} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            Linking.openURL(Telephone_Link);
          }}>
          <View style={ChatScreenHeaderStyle.callView}>
            <Image
              source={CALL_ICON}
              style={ChatScreenHeaderStyle.callImageStyle}
            />
          </View>
        </TouchableOpacity>
        <TouchableOpacity>
          <View style={ChatScreenHeaderStyle.videocamView}>
            <Image
              source={VIDEO_CAM}
              style={ChatScreenHeaderStyle.videocamImageStyle}
            />
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={ChatScreenHeaderStyle.ellipseView}>
          <Image
            source={ELLIPSE}
            style={ChatScreenHeaderStyle.ellipseImageStyle}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ChatScreenHeader;
