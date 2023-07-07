import React from 'react';
import {Image, View} from 'react-native';
import {AvatarOverlayStyle} from './AvatarOverlayStyle';

const AvatarOverlay = ({avatars}) => {
  return (
    <View style={AvatarOverlayStyle.avatarOverlay}>
      {avatars.map((avatar, index) => (
        <Image
          key={index}
          source={{uri: avatar.imageUrl}}
          style={AvatarOverlayStyle.avatarImage}
        />
      ))}
    </View>
  );
};

export default AvatarOverlay;
