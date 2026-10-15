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

const DEFAULT_PARTS_LOGO = require('../../assets/Images/nlogo.png');

// For callers with no part image_url that only show the company logo.
export const NO_PART_IMAGE = Object.freeze({ url: null, showRemote: false, isSvg: false });

const PartImage = ({ image, fallbackSource, style }) => {
  // The company logo is a local file; if it's missing (not loaded yet, or a
  // stale path) or fails to decode, show the bundled logo instead of a blank box.
  const [fallbackFailed, setFallbackFailed] = useState(false);
  useEffect(() => setFallbackFailed(false), [fallbackSource]);
  const fallback = fallbackSource && !fallbackFailed ? fallbackSource : DEFAULT_PARTS_LOGO;
  const fallbackIsSvg = isSvgUrl(fallback?.uri);

  if (image.isSvg) {
    return (
      <View style={style}>
        <SvgUri uri={image.url} width="100%" height="100%" onError={image.onError} />
      </View>
    );
  }
  if (!image.showRemote && fallbackIsSvg) {
    return (
      <View style={style}>
        <SvgUri uri={fallback.uri} width="100%" height="100%" onError={() => setFallbackFailed(true)} />
      </View>
    );
  }
  return (
    <Image
      source={image.showRemote ? { uri: image.url } : fallback}
      style={style}
      resizeMode="contain"
      onError={image.showRemote ? image.onError : () => setFallbackFailed(true)}
    />
  );
};

export default PartImage;
