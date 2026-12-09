import {Text, View,  Pressable} from 'react-native';
import React from 'react';
import moment from 'moment/moment';
import {CommunicationRenderItemStyle} from './CommunicationRenderItemStyle';
import {
  CHATSCREEN,
  CHATSEP,
  CHATSEPWITHW,
  CONVERSATION_TIME,
  CommunicationRenderItem_Values,
  DOC_FILE,
  IMAGE_FILE,
  LAST_MESSAGE_IS_IMAGE,
  LAST_MESSAGE_IS_TEXT,
  LAST_MESSAGE_IS_VIDEO,
  VIDEO_FILE,
} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {YEARMONTHDATE} from '../../../utils/Values';
import {useFontSize} from '../../../components/FontSizeContext';
import { communication_test_ids } from '../../../utils/AutomationTestId';
import {useWalkthroughTarget} from '../../../components/organisms/walkthrough/walkthroughRegistry';
import {COMMUNICATION_TOUR_ID} from '../CommunicationWalkthrough';


const CommunicationRenderItem = ({navigation, item, page}) => {
  const {fontSize, iconSize} = useFontSize();
  const [author, setAuthor] = React.useState('');
  const [lastMsg, setLastMsg] = React.useState('');
  const conversationTourRef = useWalkthroughTarget(COMMUNICATION_TOUR_ID, 'conversation');
  const getlastMessageOfConv = React.useCallback(messages => {
    let lastmessage = messages.items[0];
    if (messages.items.length > 0) {
      if (lastmessage.type === LAST_MESSAGE_IS_TEXT) {
        let msgBody = lastmessage.body;
        setLastMsg(msgBody);
      } else {
        if (
          lastmessage.media.contentType.startsWith(
            CommunicationRenderItem_Values.Image_value,
          ) ===
          LAST_MESSAGE_IS_IMAGE.startsWith(
            CommunicationRenderItem_Values.Image_value,
          )
        ) {
          let msgBody = IMAGE_FILE;
          setLastMsg(msgBody);
        } else if (
          lastmessage.media.contentType.startsWith(
            CommunicationRenderItem_Values.Video_value,
          ) ===
          LAST_MESSAGE_IS_VIDEO.startsWith(
            CommunicationRenderItem_Values.Video_value,
          )
        ) {
          let msgBody = VIDEO_FILE;
          setLastMsg(msgBody);
        } else {
          let msgBody = DOC_FILE;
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
      item?.friendlyName && item.friendlyName.includes(CHATSEP)
        ? item.friendlyName.split(CHATSEP)
        : item.friendlyName.split(CHATSEPWITHW);
    const ChatUser = itemSplit[1].replace(/ /g, '');
    setAuthor(ChatUser);
    let messages = await item.getMessages(1);
    getlastMessageOfConv(messages);
  }, [getlastMessageOfConv, item]);

  React.useEffect(() => {
    getCovMessages();
  }, [getCovMessages]);

  const navigateToChatScreen = async sid => {
    SubNavigation({
      to: CHATSCREEN,
      params: {
        chatId: sid,
        wono: item?.attributes?.wono ? item?.attributes?.wono : '',
      },
      navigation: navigation,
    });
  };
  return (
    <View ref={conversationTourRef} collapsable={false}>
      {item?.from !== undefined ? (
        <Pressable
        testID={communication_test_ids.communication_list_email_item}
        accessible={true}
        accessibilityLabel={communication_test_ids.communication_list_email_item}
          style={CommunicationRenderItemStyle.coversationCardView(page)}>
          <View style={CommunicationRenderItemStyle.conversationMainView}>
            <View style={CommunicationRenderItemStyle.conversationInnerView}>
              <View style={CommunicationRenderItemStyle.converstaionAlignVIew}>
                {/* <Image
                  source={USER_ICON}
                  style={CommunicationRenderItemStyle.userIconStyle(iconSize)}
                  resizeMode={CommunicationRenderItem_Values.Resize_Mode}
                /> */}
              </View>
              <View style={CommunicationRenderItemStyle.covJustCon}>
                <View style={CommunicationRenderItemStyle.rowViewWithSpace}>
                  <View style={CommunicationRenderItemStyle.rowAlign}>
                    <Text
                      style={CommunicationRenderItemStyle.conversationName(
                        fontSize,
                      )}
                      numberOfLines={1}>
                      {item.from}
                    </Text>
                  </View>
                  <View style={CommunicationRenderItemStyle.secRowAlign}>
                    {/* <Image
                      source={EMAIL_ICON}
                      style={CommunicationRenderItemStyle.smallIconStyle(
                        iconSize,
                      )}
                      resizeMode={CommunicationRenderItem_Values.Resize_Mode}
                    /> */}
                    <Text
                      numberOfLines={1}
                      style={CommunicationRenderItemStyle.authorText(
                        fontSize,
                      )}>{`${item.subject}`}</Text>
                  </View>
                </View>
                <View style={CommunicationRenderItemStyle.openChatButton}>
                  <View>
                    <Text
                      style={CommunicationRenderItemStyle.convDateText(
                        fontSize,
                      )}>
                      {moment(item.date).format(CONVERSATION_TIME)}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </Pressable>
      ) : (
        <Pressable
        testID={communication_test_ids.communication_list_chat_item}
        accessible={true}
        accessibilityLabel={communication_test_ids.communication_list_chat_item}
          style={CommunicationRenderItemStyle.coversationCardView(page)}
          onPress={() => navigateToChatScreen(item.sid)}>
          <View style={CommunicationRenderItemStyle.conversationMainView}>
            <View style={CommunicationRenderItemStyle.conversationInnerView}>
              <View style={CommunicationRenderItemStyle.converstaionAlignVIew}>
                {/* <Image
                  source={USER_ICON}
                  style={CommunicationRenderItemStyle.userIconStyle(iconSize)}
                  resizeMode={CommunicationRenderItem_Values.Resize_Mode}
                /> */}
              </View>
              <View style={CommunicationRenderItemStyle.covJustCon}>
                <View style={CommunicationRenderItemStyle.rowViewWithSpace}>
                  <View style={CommunicationRenderItemStyle.rowAlign}>
                    <Text
                      style={CommunicationRenderItemStyle.conversationName(
                        fontSize,
                      )}
                      numberOfLines={1}>
                      {author}
                    </Text>
                  </View>

                  <View style={CommunicationRenderItemStyle.lastMessageStyle}>
                    <View>
                      {/* <Image
                        source={CHAT_ICON}
                        style={CommunicationRenderItemStyle.smallIconStyle(
                          iconSize,
                        )}
                        resizeMode={CommunicationRenderItem_Values.Resize_Mode}
                      /> */}
                    </View>
                    <View>
                      <Text
                        numberOfLines={1}
                        style={[
                          CommunicationRenderItemStyle.authorText(fontSize),
                          CommunicationRenderItemStyle.authorTextWidth,
                        ]}>
                        {lastMsg.length > 10
                          ? `${lastMsg.slice(0, 25)}...`
                          : lastMsg}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={CommunicationRenderItemStyle.openChatButton}>
                  <Text
                    style={CommunicationRenderItemStyle.authorText(fontSize)}>
                    {item.lastMessage === undefined
                      ? moment(item?.date).format(YEARMONTHDATE.MMDDYYYY) +
                        '-' +
                        moment(item?.date).format(YEARMONTHDATE.HHMMA)
                      : moment(item.lastMessage.dateCreated).format(
                          YEARMONTHDATE.MMDDYYYY,
                        ) +
                        '-' +
                        moment(item.lastMessage.dateCreated).format(
                          YEARMONTHDATE.HHMMA,
                        )}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </Pressable>
      )}
    </View>
  );
};

export default CommunicationRenderItem;
