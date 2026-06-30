import React from 'react';
import { View, StyleSheet } from 'react-native';
import AttachmentSectionHeader from './AttachmentSectionHeader';
import ViewToggle from './ViewToggle';
import { AttachmentListItem, AttachmentGridThumb } from './AttachmentListGridView';

const AttachmentRenderItem = ({
  item,
  galleryViewMode,
  docsViewMode,
  setGalleryViewMode,
  setDocsViewMode,
  onGalleryHeaderPress,
  onDocsHeaderPress,
  renderGalleryIcon,
  renderDocsIcon,
  gridItemWidth,
  thumbSize,
  onPress,
  onLongPress,
  logTag,
}) => {
  if (item.type === 'header') {
    const isGallery = item.key === 'media_header';
    const sectionViewMode = isGallery ? galleryViewMode : docsViewMode;
    const setSectionViewMode = isGallery ? setGalleryViewMode : setDocsViewMode;
    return (
      <AttachmentSectionHeader
        onPress={isGallery ? onGalleryHeaderPress : onDocsHeaderPress}
        renderIcon={isGallery ? renderGalleryIcon : renderDocsIcon}
        title={item.title}
        count={item.count}
        containerStyle={styles.stickyHeader}
        rightContent={
          <ViewToggle viewMode={sectionViewMode} onChangeMode={setSectionViewMode} />
        }
      />
    );
  }

  if (item.type === 'row') {
    return (
      <View style={styles.gridRow}>
        {item.items?.map((rowItem) => (
          <AttachmentGridThumb
            key={rowItem.key}
            item={rowItem.item}
            itemSize={gridItemWidth}
            showFileName
            onPress={() => onPress(rowItem.item, rowItem.index, rowItem.type)}
            onLongPress={() => onLongPress(rowItem.item)}
            logTag={`${logTag}#${rowItem?.item?.id ?? rowItem?.item?.attachment_id}`}
          />
        ))}
      </View>
    );
  }

  return (
    <AttachmentListItem
      item={item.item}
      thumbSize={thumbSize}
      onPress={() => onPress(item.item, item.index, item.type)}
      onLongPress={() => onLongPress(item.item)}
      logTag={`${logTag}#${item?.item?.id ?? item?.item?.attachment_id}`}
    />
  );
};

const styles = StyleSheet.create({
  stickyHeader: {
    backgroundColor: '#fff',
  },
  gridRow: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
});

export default React.memo(AttachmentRenderItem);
