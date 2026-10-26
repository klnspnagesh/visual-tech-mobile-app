import React from 'react';
import {PixelRatio, StyleSheet} from 'react-native';
import {Avatar as PaperAvatar} from 'react-native-paper';
import {selectIconScale, useAppScaleStore} from '../../theme/scaleStore';

/**
 * react-native-paper's Avatar.Text, sized like an icon.
 *
 * The circle grows with the icon scale - the in-app icon setting times the
 * device font size, capped (src/theme/scaleConfig.js) - so it keeps its
 * proportion to the name beside it, and the initials grow with the circle so
 * they always fit it. Numeric width / height / borderRadius a caller sets in
 * `style` scale the same way.
 *
 * The label opts out of the device font size itself (maxFontSizeMultiplier 1):
 * it is already sized from the scaled circle, and growing it again overflowed
 * the circle - paper then ellipsized the initials to "...". Paper also sets the
 * label's lineHeight to size / fontScale, which assumes React Native's own font
 * scaling (off in this app); it goes back to the circle's size. The caller's
 * labelStyle still wins.
 *
 * Avatar.Image (a photo in place of the initials) scales the same way, so a
 * technician with a picture gets the same-sized circle as one without.
 *
 * Use it exactly like paper's:  import Avatar from '.../atoms/Avatar';
 *                               <Avatar.Text size={30} label="ED" />
 *                               <Avatar.Image size={30} source={{uri}} />
 */
const PAPER_DEFAULT_SIZE = 64;

const SCALED_KEYS = ['width', 'height', 'borderRadius'];

const round = value => PixelRatio.roundToNearestPixel(value);

// Numeric width / height / borderRadius in `style`, scaled like the circle.
const scaleBox = (style, iconScale) => {
  const flat = StyleSheet.flatten(style) || {};
  const scaledBox = {};
  SCALED_KEYS.forEach(key => {
    if (typeof flat[key] === 'number') {
      scaledBox[key] = round(flat[key] * iconScale);
    }
  });
  return scaledBox;
};

const AvatarText = ({
  size = PAPER_DEFAULT_SIZE,
  style,
  labelStyle,
  ...rest
}) => {
  const iconScale = useAppScaleStore(selectIconScale);
  const scaledSize = round(size * iconScale);
  const scaledBox = scaleBox(style, iconScale);

  return (
    <PaperAvatar.Text
      size={scaledSize}
      style={[style, scaledBox]}
      maxFontSizeMultiplier={1}
      labelStyle={[{lineHeight: scaledSize}, labelStyle]}
      {...rest}
    />
  );
};

AvatarText.displayName = 'Avatar.Text';

const AvatarImage = ({size = PAPER_DEFAULT_SIZE, style, ...rest}) => {
  const iconScale = useAppScaleStore(selectIconScale);
  return (
    <PaperAvatar.Image
      size={round(size * iconScale)}
      style={[style, scaleBox(style, iconScale)]}
      {...rest}
    />
  );
};

AvatarImage.displayName = 'Avatar.Image';

const Avatar = {Text: AvatarText, Image: AvatarImage};

export default Avatar;
