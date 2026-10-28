import React from 'react';
import { View, StyleSheet } from 'react-native';
import AttachmentSectionHeader from './AttachmentSectionHeader';
import ViewToggle from './ViewToggle';
import { AttachmentListItem, AttachmentGridThumb } from './AttachmentListGridView';
import { reusable_component_test_ids } from '../../utils/AutomationTestId';
import { normalizeAttachmentId } from '../../utils/attachmentIdentity';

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
  gridColumns,
  thumbSize,
  onPress,
  onLongPress,
  logTag,
  headerContainerStyle,
}) => {
  if (item.type === 'header') {
    const isGallery = item.key === 'media_header';
    const section = isGallery ? 'gallery' : 'doc';
    const sectionViewMode = isGallery ? galleryViewMode : docsViewMode;
    const setSectionViewMode = isGallery ? setGalleryViewMode : setDocsViewMode;
    return (
      <AttachmentSectionHeader
        testID={reusable_component_test_ids.attachment_section_header(logTag, section)}
        onPress={isGallery ? onGalleryHeaderPress : onDocsHeaderPress}
        renderIcon={isGallery ? renderGalleryIcon : renderDocsIcon}
        title={item.title}
        count={item.count}
        containerStyle={[styles.stickyHeader, headerContainerStyle]}
        rightContent={
          item.count > 0
            ? (
              <ViewToggle
                viewMode={sectionViewMode}
                onChangeMode={setSectionViewMode}
                listTestID={reusable_component_test_ids.attachment_view_toggle_list(logTag, section)}
                gridTestID={reusable_component_test_ids.attachment_view_toggle_grid(logTag, section)}
              />
            )
            : undefined
        }
      />
    );
  }

  if (item.type === 'row') {
    // Items and spacers share one fixed width, so space-between yields the same
    // gap on every row — full rows fill the width, partial (last) rows stay
    // left-aligned under the columns above instead of stretching.
    const cellWidth = gridItemWidth + 8;
    const padCount = Math.max(0, (gridColumns ?? item.items?.length ?? 0) - (item.items?.length ?? 0));
    return (
      <View style={styles.gridRow}>
        {item.items?.map((rowItem) => (
          <AttachmentGridThumb
            key={rowItem.key}
            item={rowItem.item}
            itemSize={gridItemWidth}
            showFileName
            wrapperStyle={{ width: cellWidth }}
            onPress={() => onPress(rowItem.item, rowItem.index, rowItem.type)}
            onLongPress={() => onLongPress(rowItem.item)}
            logTag={`${logTag}#${rowItem?.item?.id ?? rowItem?.item?.attachment_id}`}
            testID={reusable_component_test_ids.attachment_item(logTag, normalizeAttachmentId(rowItem?.item?.id ?? rowItem?.item?.attachment_id))}
          />
        ))}
        {Array.from({ length: padCount }).map((_, i) => (
          <View key={`spacer_${i}`} style={{ width: cellWidth }} />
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
      testID={reusable_component_test_ids.attachment_item(logTag, normalizeAttachmentId(item?.item?.id ?? item?.item?.attachment_id))}
    />
  );
};

const styles = StyleSheet.create({
  stickyHeader: {
    backgroundColor: '#fff',
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
});

export default React.memo(AttachmentRenderItem);
