import React from 'react';
import {View, Text, Image, Linking} from 'react-native';
import moment from 'moment';
import {MessageBoxStyle} from './MessageBoxStyle';
import AttachmentView from '../AttachmentView/AttachmentView';
import Strings from '../../../../../utils/Strings';
import {useFontSize} from '../../../../../components/FontSizeContext';
import {communication_test_ids} from '../../../../../utils/AutomationTestId';

const UserIcon = require('../../../../../assets/Images/UserCircle.png');

const MessageBox = ({item, userId}) => {
  const {fontSize, iconSize} = useFontSize();

  const renderMessageBody = () => {
    // Regular expression to match URLs
    const urlRegex = /(https?:\/\/(?:www\.)?[^\s]+)/g;

    // Split the message body into parts, separating URLs
    return item.body.split(urlRegex).map((part, index) => {
      if (urlRegex.test(part)) {
        return (
          <Text
            key={index}
            testID={communication_test_ids.message_box_url_link(item?.sid, index)}
            accessible={true}
            accessibilityLabel={communication_test_ids.message_box_url_link(item?.sid, index)}
            style={{color: 'blue'}} // Change color to blue
            onPress={() => handleURLPress(part)}>
            {part}
          </Text>
        );
      } else {
        return <Text key={index}>{part}</Text>;
      }
    });
  };

  const handleURLPress = url => {
    Linking.openURL(url).catch();
  };

  return (
    <View style={MessageBoxStyle.container}>
      <View style={MessageBoxStyle.messageContainer(userId, item)}>
        {item.author === userId && (
          <Image
            source={UserIcon}
            style={MessageBoxStyle.userIconImage(iconSize)}
          />
        )}
        <View style={MessageBoxStyle.messageBoxView(userId, item)}>
          <View style={MessageBoxStyle.userNameandDate}>
            <Text style={MessageBoxStyle.userAvatar(userId, item, fontSize)}>
              {item.author}
            </Text>
            <Text style={MessageBoxStyle.msgTime(userId, item, fontSize)}>
              {moment(item.dateCreated).format('h:mma')}
            </Text>
          </View>
          {item.type === Strings.MSG_TEXT && (
            <Text style={MessageBoxStyle.MsgText(userId, item, fontSize)}>
              {renderMessageBody()}
            </Text>
          )}
          {item.type === Strings.MSG_MEDIA && <AttachmentView item={item} />}
        </View>
        {item.author !== userId && (
          <Image
            source={require('../../../../../assets/Images/UserCircle.png')}
            style={MessageBoxStyle.userIconImage(iconSize)}
          />
        )}
      </View>
    </View>
  );
};

export default MessageBox;
