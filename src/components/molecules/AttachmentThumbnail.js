import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { theme } from '../../theme';
import Colors from '../../utils/Colors';
import { PICK_MEDIA } from '../../utils/constants';
import { IconNames, scaleIconBox } from '../../utils/Values';
import { useFontSize } from '../FontSizeContext';
import { AttachmentImage, buildEditedImageSource, getStaticFileIcon, resolveImageSource, resolveLocalImageFallback } from './AttachmentUtils';
import { FileBadge, ThumbnailPreview, iconBadgeFor, useThumbnailPreview } from './ThumbnailReaders';
import { reusable_component_test_ids } from '../../utils/AutomationTestId';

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
  // Re-renders on an icon size change so the play circle (scaleIconBox) follows it.
  useFontSize();

  const source = buildEditedImageSource(resolveImageSource(item, fileType), item?.editTime);
  const sourceUri = source?.uri ?? null;
  const isServerThumb = fileType !== PICK_MEDIA.IMAGE && !!sourceUri;
  const showFallback = isServerThumb && failedUri === sourceUri;
  const hasServerPhoto = fileType === PICK_MEDIA.IMAGE || (isServerThumb && !showFallback);

  // A remote photo thumbnail that fails (offline, never cached) switches to the
  // downloaded original. Online, the remote thumbnail loads and this never runs.
  const isRemotePhoto = fileType === PICK_MEDIA.IMAGE && /^https?:\/\//.test(sourceUri ?? '');
  const localPhotoSource = isRemotePhoto && failedUri === sourceUri
    ? buildEditedImageSource(resolveLocalImageFallback(item), item?.editTime)
    : null;

  const handleError = e => {
    if (isServerThumb || isRemotePhoto) setFailedUri(sourceUri);
    onError?.(e);
  };

  // A thumbnail reader's preview (e.g. a text file's first lines) replaces
  // the static file icon once it has been read; until then, or when there is
  // no reader for the type, the icon shows as before.
  const preview = useThumbnailPreview(item, fileType);
  const attachmentId = item?.attachment_id ?? item?.id;
  const readerContent =
    preview && !isServerThumb ? (
      <ThumbnailPreview preview={preview} style={style} attachmentId={attachmentId} />
    ) : null;
  // The static file icon (no photo, no server thumbnail, no reader preview).
  const showsStaticIcon = !readerContent && fileType !== PICK_MEDIA.IMAGE && (!isServerThumb || showFallback);

  // Word, Excel and PowerPoint files have no text preview; their icon gets
  // the format badge so they are told apart at a glance.
  const iconBadge = showsStaticIcon ? iconBadgeFor(item, fileType) : null;
  const iconTileWidth = (StyleSheet.flatten(style) || {}).width;
  const badgedIcon = iconBadge ? (
    <View>
      <Image
        {...imageProps}
        testID={reusable_component_test_ids.attachment_thumbnail_icon(attachmentId ?? 'unknown')}
        source={showFallback ? getStaticFileIcon(fileType) : source}
        style={style}
        onError={handleError}
      />
      <FileBadge
        label={iconBadge.badge}
        color={iconBadge.color}
        tileWidth={typeof iconTileWidth === 'number' ? iconTileWidth : 50}
      />
    </View>
  ) : null;

  const ThumbImage = fileType === PICK_MEDIA.IMAGE && !showsStaticIcon ? AttachmentImage : Image;
  const content = readerContent ?? badgedIcon ?? renderContent({
    image: (
      <ThumbImage
        {...imageProps}
        {...(showsStaticIcon
          ? { testID: reusable_component_test_ids.attachment_thumbnail_icon(attachmentId ?? 'unknown') }
          : {})}
        source={showFallback ? getStaticFileIcon(fileType) : (localPhotoSource ?? source)}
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
    <View style={[containerStyle, (hasServerPhoto || !!readerContent) && shadowStyle]}>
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
  // The glyph grows with the icon setting; the circle around it has to as well.
  const circleSize = scaleIconBox(Math.round(iconSize * 1.7));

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
