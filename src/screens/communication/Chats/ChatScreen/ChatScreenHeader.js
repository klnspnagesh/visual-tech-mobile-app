import {View, Text, Image, Linking, Pressable} from 'react-native';
import React, {useEffect, useCallback, useState} from 'react';
import {ChatScreenHeaderStyle} from './ChatScreenHeaderStyle';
import Strings from '../../../../utils/Strings';
import {getContactsAsync} from '../../../../services/AuthService';
import {Telephone_Link, WO} from '../../../../utils/constants';
import {useFontSize} from '../../../../components/FontSizeContext';
import { communication_test_ids } from '../../../../utils/AutomationTestId';
import {useWalkthroughTarget} from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import {CHAT_TOUR_ID} from './ChatScreenWalkthrough';

const BACK_ARROW = require('../../../../assets/Images/Backimg.png');
const CALL_ICON = require('../../../../assets/Images/Call.png');
const ELLIPSE = require('../../../../assets/Images/Ellipse.png');

const ChatScreenHeader = ({userId, conversation, navigation, wono}) => {
  const {fontSize, iconSize} = useFontSize();
  const [participantList, setParticipantList] = useState([]);
  const headerTourRef = useWalkthroughTarget(CHAT_TOUR_ID, 'header');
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
      <View
        style={{flexDirection: 'row', paddingHorizontal: 10, flexShrink: 1}}>
        <Pressable
        testID={communication_test_ids.chat_header_back}
        accessible={true}
        accessibilityLabel={communication_test_ids.chat_header_back}
          onPress={() => {
            navigation.goBack();
          }}
          style={ChatScreenHeaderStyle.backImg}>
          <Image
            source={BACK_ARROW}
            style={ChatScreenHeaderStyle.backImageStyle(iconSize)}
          />
        </Pressable>
        <View
          ref={headerTourRef}
          collapsable={false}
          style={ChatScreenHeaderStyle.middleView}>
          <Text
            style={ChatScreenHeaderStyle.headerTxt(fontSize)}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}>
            {Strings.SUPPORT_CHAT}
          </Text>
          <Text style={ChatScreenHeaderStyle.secondaryTxt(fontSize)}>
            {WO}
            {wono} • {userId}
          </Text>
        </View>
      </View>
      <View style={{flexDirection: 'row'}}>
        <Pressable
        testID={communication_test_ids.chat_header_call}
        accessible={true}
        accessibilityLabel={communication_test_ids.chat_header_call}
          onPress={() => {
            Linking.openURL(Telephone_Link);
          }}>
          <View style={ChatScreenHeaderStyle.callView}>
            <Image
              source={CALL_ICON}
              style={ChatScreenHeaderStyle.callImageStyle(iconSize)}
            />
          </View>
        </Pressable>
        <Pressable
          testID={communication_test_ids.chat_header_options}
          accessible={true}
          accessibilityLabel={communication_test_ids.chat_header_options}
          style={ChatScreenHeaderStyle.ellipseView}>
          <Image
            source={ELLIPSE}
            style={ChatScreenHeaderStyle.ellipseImageStyle(iconSize)}
          />
        </Pressable>
      </View>
    </View>
  );
};

export default ChatScreenHeader;
