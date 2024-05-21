import {StyleSheet} from 'react-native';
import {IconSizes, increaseIconSize} from '../../../../../utils/Values';

export const AvatarOverlayStyle = StyleSheet.create({
  avatarOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: iconSize => ({
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    height: increaseIconSize(IconSizes.LARGE, iconSize),
    borderRadius: 25 / 2,
    marginLeft: -15,
  }),
});
