import React from 'react';
import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import {theme} from '../../theme';
import { getFileCategory } from '../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import { resolveImageSource } from './AttachmentUtils';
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
  // getFileCategory returns the raw (possibly empty) file_type when it doesn't
  // recognize it — still render the row with the generic file icon rather than
  // hiding the attachment entirely.
  const fileType = getFileCategory(item?.file_type);

  const imageSource = resolveImageSource(item, fileType, logTag);
  const isSignature = item?.file_type?.toLowerCase() === 'signature';

  return (
    <>
      <Pressable
        testID={testID}
        accessibilityLabel={testID}
        onPress={onPress}
        onLongPress={onLongPress}
        style={styles.listRow}>
          <View style={[{ height: thumbSize, width: thumbSize }, fileType === PICK_MEDIA.IMAGE && styles.imageShadow]}>
            <Image
              source={imageSource}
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
  const fileType = getFileCategory(item?.file_type);

  const imageSource = resolveImageSource(item, fileType, logTag);
  const isSignature = item?.file_type?.toLowerCase() === 'signature';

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
          <Image
            source={imageSource}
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
    paddingVertical: 4,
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
    padding: 2,
  },
  gridItemWithLabel: {
    alignItems: 'center',
    padding: 2,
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
