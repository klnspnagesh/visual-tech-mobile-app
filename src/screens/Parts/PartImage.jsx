import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { SvgUri } from 'react-native-svg';

// RN <Image> can't decode SVG, so those URLs are rendered with SvgUri instead.
export const isSvgUrl = (url) =>
  typeof url === 'string' &&
  (/\.svg(?:[?#]|$)/i.test(url) || /^data:image\/svg\+xml/i.test(url));

// Tracks whether a part's image_url loaded. On failure (broken URL, or a
// format neither Image nor SvgUri can decode, like an Android XML drawable)
// callers fall back to the company parts logo.
export const usePartImage = (url) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  const showRemote = !!url && !failed;
  return {
    url,
    showRemote,
    isSvg: showRemote && isSvgUrl(url),
    onError: () => setFailed(true),
  };
};

const PartImage = ({ image, fallbackSource, style }) => {
  if (image.isSvg) {
    return (
      <View style={style}>
        <SvgUri uri={image.url} width="100%" height="100%" onError={image.onError} />
      </View>
    );
  }
  return (
    <Image
      source={image.showRemote ? { uri: image.url } : fallbackSource}
      style={style}
      resizeMode="contain"
      onError={image.showRemote ? image.onError : undefined}
    />
  );
};

export default PartImage;
