import React from 'react';
import {View, Text, Image, Linking} from 'react-native';
import moment from 'moment';
import {MessageBoxStyle} from './MessageBoxStyle';
import AttachmentView from '../AttachmentView/AttachmentView';
import Strings from '../../../../../utils/Strings';

const UserIcon = require('../../../../../assets/Images/UserCircle.png');

const MessageBox = ({item, userId}) => {
  const renderMessageBody = () => {
    // Regular expression to match URLs
    const urlRegex = /(https?:\/\/(?:www\.)?[^\s]+)/g;

    // Split the message body into parts, separating URLs
    return item.body.split(urlRegex).map((part, index) => {
      if (urlRegex.test(part)) {
        return (
          <Text
            key={index}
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
          <Image source={UserIcon} style={MessageBoxStyle.userIconImage} />
        )}
        <View style={MessageBoxStyle.messageBoxView(userId, item)}>
          <View style={MessageBoxStyle.userNameandDate}>
            <Text style={MessageBoxStyle.userAvatar(userId, item)}>
              {item.author}
            </Text>
            <Text style={MessageBoxStyle.msgTime(userId, item)}>
              {moment(item.dateCreated).format('h:mma')}
            </Text>
          </View>
          {item.type === Strings.MSG_TEXT && (
            <Text style={MessageBoxStyle.MsgText(userId, item)}>
              {renderMessageBody()}
            </Text>
          )}
          {item.type === Strings.MSG_MEDIA && <AttachmentView item={item} />}
        </View>
        {item.author !== userId && (
          <Image
            source={require('../../../../../assets/Images/UserCircle.png')}
            style={MessageBoxStyle.userIconImage}
          />
        )}
      </View>
    </View>
  );
};

export default MessageBox;
