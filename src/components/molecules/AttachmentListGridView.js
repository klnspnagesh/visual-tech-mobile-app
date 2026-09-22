import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import {theme} from '../../theme';
import { getFileCategory } from '../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import { resolveImageSource, buildEditedImageSource, AttachmentImage } from './AttachmentUtils';
import AttachmentDownloadBadge from './AttachmentDownloadBadge';
import { PICK_MEDIA } from '../../utils/constants';

const formatAttachmentDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const month = d.toLocaleString('en-US', { month: 'short' });
  const day = d.getDate();
  const hours = d.getHours();
  const mins = d.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const h = hours % 12 || 12;
  return `${month} ${day} ${h}:${mins} ${ampm}`;
};

export const AttachmentListItem = ({ item, thumbSize, onPress, onLongPress, logTag, testID }) => {
  if (!item) return null;
  // A freshly live-synced attachment (socket echo, arrives mid-session while this
  // screen is open) can land here before its file_type is populated/recognized.
  // Returning null for that row still leaves its FlashList-reserved height in
  // place (overrideItemLayout sizes every row the same regardless of content),
  // which is what showed up as a blank white gap. Falling back to IMAGE keeps
  // the row rendering — resolveImageSource's IMAGE branch already tries every
  // available thumbnail/local-path field, so this degrades gracefully instead
  // of vanishing.
  const fileType = getFileCategory(item?.file_type) || PICK_MEDIA.IMAGE;

  const imageSource = resolveImageSource(item, fileType, logTag);
  const isSignature = item?.file_type?.toLowerCase() === 'signature';
  // Bust the cache for recently edited attachments (remote only — a file:// URI
  // with the `cache` prop renders blank on iOS).
  const source = buildEditedImageSource(imageSource, item?.editTime);

  return (
    <>
      <Pressable
        testID={testID}
        accessibilityLabel={testID}
        onPress={onPress}
        onLongPress={onLongPress}
        style={styles.listRow}>
          <View style={[{ height: thumbSize, width: thumbSize }, fileType === PICK_MEDIA.IMAGE && styles.imageShadow]}>
            <AttachmentImage
              source={source}
              resizeMode={isSignature ? 'contain' : 'cover'}
              style={[styles.listThumb, { height: thumbSize, width: thumbSize }]}
            />
            {/* Background download progress; renders nothing when idle. */}
            <AttachmentDownloadBadge attachmentId={item?.id ?? item?.attachment_id} />
          </View>
          <View style={styles.listInfo}>
            <Text style={styles.listFileName} numberOfLines={2}>
              {item?.attachment_name || item?.file_name}
            </Text>
            <Text style={styles.listDate}>
              {formatAttachmentDate(item?.created_date)}
            </Text>
          </View>
      </Pressable>
      <View style={styles.listSeparator} />
    </>
  );
};

export const AttachmentGridThumb = ({
  item,
  itemSize,
  showFileName = false,
  onPress,
  onLongPress,
  wrapperStyle,
  logTag,
  delayLongPress,
  testID,
}) => {
  if (!item) return null;
  // See AttachmentListItem above for why this falls back to IMAGE instead of
  // bailing out — an unrecognized/missing file_type must never make the row
  // disappear while its grid cell space stays reserved.
  const fileType = getFileCategory(item?.file_type) || PICK_MEDIA.IMAGE;

  const imageSource = resolveImageSource(item, fileType, logTag);
  const isSignature = item?.file_type?.toLowerCase() === 'signature';
  // Bust the cache for recently edited attachments (remote only — a file:// URI
  // with the `cache` prop renders blank on iOS).
  const source = buildEditedImageSource(imageSource, item?.editTime);

  return (
    <Pressable
      testID={testID}
      accessibilityLabel={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={delayLongPress}
      style={wrapperStyle}
    >
      <View style={showFileName ? styles.gridItemWithLabel : styles.gridItem}>
        <View style={[{ height: itemSize, width: itemSize }, fileType === PICK_MEDIA.IMAGE && styles.imageShadow]}>
          <AttachmentImage
            source={source}
            resizeMode={isSignature ? 'contain' : 'cover'}
            style={[styles.thumb, { height: itemSize, width: itemSize }]}
          />
          {/* Background download progress; renders nothing when idle. */}
          <AttachmentDownloadBadge attachmentId={item?.id ?? item?.attachment_id} />
        </View>
        {showFileName && (
          <Text numberOfLines={1} style={[styles.fileName, { width: itemSize }]}>
            {item.attachment_name || item.file_name}
          </Text>
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fff',
  },
  listThumb: {
    borderRadius: 6,
    backgroundColor: '#f0f0f0',
  },
  listInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  listFileName: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.px13,
    color: '#222',
    marginBottom: 4,
  },
  listDate: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.px11,
    color: '#888',
  },
  listSeparator: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginLeft: 12,
  },
  gridItem: {
    alignItems: 'center',
    padding: 4,
  },
  gridItemWithLabel: {
    alignItems: 'center',
    padding: 4,
  },
  thumb: {
    borderRadius: 6,
    backgroundColor: '#f0f0f0',
  },
  fileName: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xxs,
    color: '#444',
    marginTop: 3,
    textAlign: 'center',
  },
  // White/near-white images are invisible against the white background
  // without a shadow.
  imageShadow: {
    backgroundColor: '#fff',
    borderRadius: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 2,
    elevation: 4,
  },
});
