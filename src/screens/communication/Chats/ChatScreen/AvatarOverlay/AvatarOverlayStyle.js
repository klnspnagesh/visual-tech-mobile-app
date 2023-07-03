import {StyleSheet} from 'react-native';

export const AvatarOverlayStyle = StyleSheet.create({
  avatarOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 25,
    height: 25,
    borderRadius: 25 / 2,
    marginLeft: -15,
  },
});
