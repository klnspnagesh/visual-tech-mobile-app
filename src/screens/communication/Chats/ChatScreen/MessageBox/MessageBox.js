import {View, Text, Image} from 'react-native';
import React from 'react';
import {MessageBoxStyle} from './MessageBoxStyle';
import moment from 'moment';
import AttachmentView from '../AttachmentView/AttachmentView';
import Strings from '../../../../../utils/Strings';

const UserIcon = require('../../../../../assets/Images/UserCircle.png');

const MessageBox = ({item, userId}) => {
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
              {item.body}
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
