import {Image, Pressable, Text} from 'react-native';
import {theme} from '../../theme';
import React from 'react';

const CustomButton = ({
  btnStyle,
  textStyle,
  onClick,
  imageUrl,
  imageStyle,
  preffix,
  IconUrl,
  iconStyle,
  SvgIcon,
  testID,
  ...props
}) => {
  const Icon = SvgIcon;
  return (
    <Pressable
      testID={testID}
      accessibilityLabel={testID}
      accessible={true}
      style={btnStyle}
      onPress={onClick}>
      {props.text && <Text style={textStyle}>{props.text}</Text>}
      {Icon && <Icon width={theme.iconSize.sm} height={theme.iconSize.sm} style={iconStyle} />}
      {IconUrl && <Image source={IconUrl} style={iconStyle} />}
      {!preffix && imageUrl && <Image source={imageUrl} style={imageStyle} />}
    </Pressable>
  );
};

export default React.memo(CustomButton);
