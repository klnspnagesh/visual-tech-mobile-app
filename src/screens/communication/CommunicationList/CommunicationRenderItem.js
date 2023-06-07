import {Text, TouchableOpacity, View, Image} from 'react-native';
import React from 'react';
import moment from 'moment/moment';
import {CommunicationRenderItemStyle} from './CommunicationRenderItemStyle';

const USER_ICON = require('../../../assets/Images/UserCircle.png');
const CHAT_ICON = require('../../../assets/Images/focussed_Chat.png');
const EMAIL_ICON = require('../../../assets/Images/EmailIcon.png');

const CommunicationRenderItem = ({token, navigation, item}) => {
  const [author, setAuthor] = React.useState('');
  const [lastMsg, setLastMsg] = React.useState('');

  const getlastMessageOfConv = React.useCallback(messages => {
    let lastmessage = messages.items[0];
    if (messages.items.length > 0) {
      if (lastmessage.type === 'text') {
        let msgBody = lastmessage.body;
        setLastMsg(msgBody);
      } else {
        if (lastmessage.media.contentType === 'image/jpeg') {
          let msgBody = 'Image file';
          setLastMsg(msgBody);
        } else if (lastmessage.media.contentType === 'video/mp4') {
          let msgBody = 'Video file';
          setLastMsg(msgBody);
        } else {
          let msgBody = 'Document file';
          setLastMsg(msgBody);
        }
      }
    } else {
      let msgBody = '';
      setLastMsg(msgBody);
    }
  }, []);

  const getCovMessages = React.useCallback(async () => {
    const itemSplit =
      item?.friendlyName && item.friendlyName.includes('with')
        ? item.friendlyName.split('with')
        : item.friendlyName.split('With');
    const ChatUser = itemSplit[1].replace(/ /g, '');
    setAuthor(ChatUser);
    let messages = await item.getMessages(1);
    getlastMessageOfConv(messages);
  }, [getlastMessageOfConv, item]);

  React.useEffect(() => {
    getCovMessages();
  }, [getCovMessages]);

  return (
    <View>
      {item?.from !== undefined ? (
        <TouchableOpacity
          style={CommunicationRenderItemStyle.coversationCardView}>
          <View style={CommunicationRenderItemStyle.conversationMainView}>
            <View style={CommunicationRenderItemStyle.conversationInnerView}>
              <View style={CommunicationRenderItemStyle.converstaionAlignVIew}>
                <Image
                  source={USER_ICON}
                  style={CommunicationRenderItemStyle.userIconStyle}
                  resizeMode="contain"
                />
              </View>
              <View style={CommunicationRenderItemStyle.covJustCon}>
                <View style={CommunicationRenderItemStyle.rowViewWithSpace}>
                  <View style={CommunicationRenderItemStyle.rowAlign}>
                    <Text
                      style={CommunicationRenderItemStyle.conversationName}
                      numberOfLines={1}>
                      {item.from}
                    </Text>
                  </View>
                  <View style={CommunicationRenderItemStyle.secRowAlign}>
                    <Image
                      source={EMAIL_ICON}
                      style={CommunicationRenderItemStyle.smallIconStyle}
                      resizeMode="contain"
                    />
                    <Text
                      style={
                        CommunicationRenderItemStyle.authorText
                      }>{`${item.subject}`}</Text>
                  </View>
                </View>
                <View style={CommunicationRenderItemStyle.openChatButton}>
                  <View>
                    <Text style={CommunicationRenderItemStyle.convDateText}>
                      {moment(item.date).utc().format('H:mm A')}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={CommunicationRenderItemStyle.coversationCardView}>
          <View style={CommunicationRenderItemStyle.conversationMainView}>
            <View style={CommunicationRenderItemStyle.conversationInnerView}>
              <View style={CommunicationRenderItemStyle.converstaionAlignVIew}>
                <Image
                  source={USER_ICON}
                  style={CommunicationRenderItemStyle.userIconStyle}
                  resizeMode="contain"
                />
              </View>
              <View style={CommunicationRenderItemStyle.covJustCon}>
                <View style={CommunicationRenderItemStyle.rowViewWithSpace}>
                  <View style={CommunicationRenderItemStyle.rowAlign}>
                    <Text
                      style={CommunicationRenderItemStyle.conversationName}
                      numberOfLines={1}>
                      {author}
                    </Text>
                  </View>
                  <View style={CommunicationRenderItemStyle.secRowAlign}>
                    <Image
                      source={CHAT_ICON}
                      style={CommunicationRenderItemStyle.smallIconStyle}
                      resizeMode="contain"
                    />
                    <Text
                      style={
                        CommunicationRenderItemStyle.authorText
                      }>{`${lastMsg}`}</Text>
                  </View>
                </View>
                <View style={CommunicationRenderItemStyle.openChatButton}>
                  <Text style={CommunicationRenderItemStyle.convDateText}>
                    {item.lastMessage === undefined
                      ? moment(item.dateCreated).utc().format('H:mm A')
                      : moment(item.lastMessage.dateCreated)
                          .utc()
                          .format('H:mm A')}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default CommunicationRenderItem;
