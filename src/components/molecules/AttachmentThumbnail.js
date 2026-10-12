import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { theme } from '../../theme';
import Colors from '../../utils/Colors';
import { PICK_MEDIA } from '../../utils/constants';
import { IconNames } from '../../utils/Values';
import { getStaticFileIcon, resolveImageSource } from './AttachmentUtils';

const AttachmentThumbnail = ({
  item,
  fileType,
  style,
  containerStyle,
  shadowStyle,
  children,
  onError,
  ...imageProps
}) => {
  const [failedUri, setFailedUri] = useState(null);

  const source = resolveImageSource(item, fileType);
  const sourceUri = source?.uri ?? null;
  const isServerThumb = fileType !== PICK_MEDIA.IMAGE && !!sourceUri;
  const showFallback = isServerThumb && failedUri === sourceUri;
  const hasPhoto = fileType === PICK_MEDIA.IMAGE || (isServerThumb && !showFallback);

  const handleError = e => {
    if (isServerThumb) setFailedUri(sourceUri);
    onError?.(e);
  };

  const content = renderContent({
    image: (
      <Image
        {...imageProps}
        source={showFallback ? getStaticFileIcon(fileType) : source}
        style={style}
        onError={handleError}
      />
    ),
    fileType,
    style,
    hasOverlay: isServerThumb && !showFallback,
  });

  if (!containerStyle && !shadowStyle && !children) return content;

  return (
    <View style={[containerStyle, hasPhoto && shadowStyle]}>
      {content}
      {children}
    </View>
  );
};

const renderContent = ({ image, fileType, style, hasOverlay }) => {
  if (!hasOverlay) return image;

  const { width } = StyleSheet.flatten(style) || {};
  const tileWidth = typeof width === 'number' ? width : 50;

  if (fileType === PICK_MEDIA.PDF) {
    const badgeFontSize = Math.max(7, Math.round(tileWidth * 0.16));
    return (
      <View>
        {image}
        <View pointerEvents="none" style={styles.pdfBadge}>
          <Text allowFontScaling={false} style={[styles.pdfBadgeText, { fontSize: badgeFontSize }]}>
            PDF
          </Text>
        </View>
      </View>
    );
  }

  if (fileType !== PICK_MEDIA.VIDEO) return image;

  const iconSize = Math.max(10, Math.round(tileWidth * 0.28));
  const circleSize = Math.round(iconSize * 1.7);

  return (
    <View>
      {image}
      <View pointerEvents="none" style={styles.playOverlay}>
        <View
          style={[
            styles.playCircle,
            { width: circleSize, height: circleSize, borderRadius: circleSize / 2 },
          ]}>
          <Icon
            name={IconNames.PLAY}
            size={iconSize}
            color="#fff"
            style={{ marginLeft: Math.round(iconSize * 0.15) }}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircle: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pdfBadge: {
    position: 'absolute',
    left: 3,
    bottom: 3,
    paddingHorizontal: 3,
    paddingVertical: 1,
    borderRadius: 3,
    backgroundColor: Colors.red,
  },
  pdfBadgeText: {
    color: Colors.white,
    fontFamily: theme.fontFamily.bold,
  },
});

export default AttachmentThumbnail;
