import React from 'react';
import {Image, View} from 'react-native';
import {AvatarOverlayStyle} from './AvatarOverlayStyle';
import {useFontSize} from '../../../../../components/FontSizeContext';

const AvatarOverlay = ({avatars}) => {
  const {fontSize, iconSize} = useFontSize();
  return (
    <View style={AvatarOverlayStyle.avatarOverlay}>
      {avatars.map((avatar, index) => (
        <Image
          key={index}
          source={{uri: avatar.imageUrl}}
          style={AvatarOverlayStyle.avatarImage(iconSize)}
        />
      ))}
    </View>
  );
};

export default AvatarOverlay;
