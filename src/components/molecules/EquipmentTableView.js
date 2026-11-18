import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  useWindowDimensions,
} from 'react-native';
// (unused since the Add Tag pill moved to AddTagFace) import Icon from 'react-native-vector-icons/Ionicons';
import {theme} from '../../theme';
import {
  scaleIconBox,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {scale, isTablet} from '../../utils/Responsive';
// (unused since the Add Tag pill moved to AddTagFace) import Strings from '../../utils/Strings';
import {notesTagsTypes} from '../../utils/constants';
import {Uuid} from '../../services/Uuid';
import {getEquiptagDetails} from '../../sqlDatabase/LocalDbComponents/DbTags';
import {findByEquipmentRcentViewExists} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import {getAttachmentByWoId} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import db from '../../sqlDatabase/SqliteMainDb';
import {MathTruncHandler} from '../MathTruncHandler';
import {getFileCategory} from '../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import AttachmentThumbnail from './AttachmentThumbnail';
import DynamicTagRow from '../DynamicTagRow';
import Workorderstyles from '../../screens/workorder/workorder/WorkorderStyles';
import ColorModal from '../../screens/workorderdetails/ColorModal';
import DeleteTagModal from '../../screens/workorder/modals/tagdeletemodal/DeleteTagModal';
import AddMemoryBoardNote from '../../screens/memoryBoard/AddMemoryBoardNote';
import MemoryBoardModalPreview from '../../screens/memoryBoard/MemoryBoardModalPreview';
import EquipInfoModal from '../../screens/equipment/modals/EquipInfoModal';
import EquipinfoIcon from '../../assets/Images/EqptInfo.svg';
import EmptyListView from './EmptyListView';
import MemoryBoardIcon from '../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../assets/Images/BlueMemoryBoard.svg';
import {equipment_test_ids} from '../../utils/AutomationTestId';
import {AddTagFace} from './AddTagChip';

const TYPE_WIDTH_PORTRAIT = scale(150);
const TYPE_WIDTH_LANDSCAPE = scale(220);
const TYPE_WIDTH_TABLET = 260;
const MODEL_WIDTH = isTablet() ? 130 : scale(95);
const SERIAL_WIDTH = isTablet() ? 170 : scale(130);
const TAGS_WIDTH = isTablet() ? 240 : scale(170);
const ACTIONS_WIDTH = isTablet() ? 100 : scale(80);
const HEADER_HEIGHT = 40;
// Fixed-width table chrome: column titles shrink to stay on one line at a
// large text size instead of wrapping.
const HEADER_CELL_TEXT_PROPS = {
  numberOfLines: 1,
  adjustsFontSizeToFit: true,
  minimumFontScale: 0.5,
};
const ROW_HEIGHT = isTablet() ? 36 : 32;
const CELL_GAP = 20;
const getTableWidth = typeWidth =>
  typeWidth +
  MODEL_WIDTH +
  SERIAL_WIDTH +
  TAGS_WIDTH +
  ACTIONS_WIDTH +
  CELL_GAP * 4 +
  20;

const mapTagRow = raw => ({
  color: raw?.color,
  equipment_id: raw?.equipment_id,
  id: raw?.tag_id,
  name: raw?.tag_data,
  work_order_id: raw?.work_order_id,
  workflow_id: raw?.workflow_id,
  workorder_workflow: raw?.workorder_workflow_id || 0,
});

const defaultGetRowKey = (item, index) => item?.equipment_id ?? index;

const mapAttachmentRow = raw => {
  const isLocalPath = raw?.path_url && !raw.path_url.startsWith('http');
  return {
    local_file_path: isLocalPath ? raw.path_url : null,
    original_file_path: raw?.original_path_url,
    attachment_name: raw?.file_name,
    file_type: raw?.file_type,
    thumbnail_url: raw?.thumbnail_url || raw?.original_path_url || raw?.path_url,
    attachment_id: raw?.id,
    reference_type: raw?.reference_type,
    reference_id: raw?.reference_id,
  };
};

const getEquipmentAttachments = equipId =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        getAttachmentByWoId,
        [MathTruncHandler(equipId), notesTagsTypes.equipment],
        (_, results) => {
          const attachments = [];
          for (let i = 0; i < results.rows.length; i++) {
            attachments.push(mapAttachmentRow(results.rows.item(i)));
          }
          resolve(attachments);
        },
        () => resolve([]),
      );
    });
  });

const EquipmentTableView = ({
  data = [],
  fontSize,
  iconSize,
  onPress,
  emptyText,
  getTestId,
  getRowKey = defaultGetRowKey,
  navigation,
  route,
  woId,
  pageName,
  mBoardProps,
  canCreateTag = true,
  canDeleteTag = true,
}) => {
  const headerScrollRef = React.useRef(null);
  const contentScrollRef = React.useRef(null);
  const iconSizeValue = 24;
  const [viewportWidth, setViewportWidth] = useState(0);
  const {width: windowWidth, height: windowHeight} = useWindowDimensions();
  const isLandscape = windowWidth > windowHeight;
  const typeWidth = isTablet()
    ? TYPE_WIDTH_TABLET
    : isLandscape
    ? TYPE_WIDTH_LANDSCAPE
    : TYPE_WIDTH_PORTRAIT;
  const tableWidth = getTableWidth(typeWidth);
  const tagsWidth =
    viewportWidth > tableWidth ? TAGS_WIDTH + (viewportWidth - tableWidth) : TAGS_WIDTH;
  const contentWidth = tableWidth - TAGS_WIDTH + tagsWidth;

  const [tagsByEquip, setTagsByEquip] = useState({});
  const [attachmentsByEquip, setAttachmentsByEquip] = useState({});
  const [memoryFlags, setMemoryFlags] = useState({});
  const [infoItem, setInfoItem] = useState(null);
  const [colorModalItem, setColorModalItem] = useState(null);
  const [deleteTagState, setDeleteTagState] = useState(null);
  const [memoryAddItem, setMemoryAddItem] = useState(null);
  const [memoryPreviewItem, setMemoryPreviewItem] = useState(null);
  const [expandedTags, setExpandedTags] = useState({});
  const tagUuid = Uuid();

  const sono = woId || route?.params?.sono;

  const refreshTagsForEquip = React.useCallback(
    async equipId => {
      const tagsRaw = await getEquiptagDetails(sono, equipId, pageName);
      setTagsByEquip(prev => ({...prev, [equipId]: (tagsRaw || []).map(mapTagRow)}));
    },
    [sono, pageName],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(
        data.map(async item => {
          const equipId = item?.equipment_id;
          const [tagsRaw, inMemory, attachments] = await Promise.all([
            getEquiptagDetails(sono, equipId, pageName),
            findByEquipmentRcentViewExists(10, equipId, notesTagsTypes.equipment),
            getEquipmentAttachments(equipId),
          ]);
          return {equipId, tags: (tagsRaw || []).map(mapTagRow), inMemory, attachments};
        }),
      );
      if (cancelled) return;
      const nextTags = {};
      const nextFlags = {};
      const nextAttachments = {};
      entries.forEach(({equipId, tags, inMemory, attachments}) => {
        nextTags[equipId] = tags;
        nextFlags[equipId] = inMemory;
        nextAttachments[equipId] = attachments;
      });
      setTagsByEquip(nextTags);
      setMemoryFlags(nextFlags);
      setAttachmentsByEquip(nextAttachments);
    })();
    return () => {
      cancelled = true;
    };
  }, [data, sono, pageName]);

  const handleContentScroll = React.useCallback(event => {
    headerScrollRef.current?.scrollTo({
      x: event.nativeEvent.contentOffset.x,
      animated: false,
    });
  }, []);

  const handleTagLongPress = (item, tag) => {
    if (!canDeleteTag) return;
    setDeleteTagState({item, tag});
  };

  const handleTagDeleted = value => {
    if (!deleteTagState) return;
    const equipId = deleteTagState.item.equipment_id;
    setTagsByEquip(prev => ({
      ...prev,
      [equipId]: (prev[equipId] || []).filter(tag => tag.id !== value.id),
    }));
  };

  const handleMemoryIconPress = item => {
    if (memoryFlags[item.equipment_id]) {
      setMemoryPreviewItem(item);
    } else {
      setMemoryAddItem(item);
    }
  };

  return (
    <View
      style={styles.container}
      onLayout={event => setViewportWidth(event.nativeEvent.layout.width)}>
      <View style={styles.stickyHeaderRow}>
        <ScrollView
          horizontal
          ref={headerScrollRef}
          scrollEnabled={false}
          showsHorizontalScrollIndicator={false}>
          <View style={[styles.headerRowInner, {width: contentWidth, minHeight: HEADER_HEIGHT}]}>
            <Text {...HEADER_CELL_TEXT_PROPS} style={[styles.headerCell, {width: typeWidth}]}>Type</Text>
            <Text {...HEADER_CELL_TEXT_PROPS} style={[styles.headerCell, styles.cellSpaced, {width: MODEL_WIDTH}]}>
              Model
            </Text>
            <Text {...HEADER_CELL_TEXT_PROPS} style={[styles.headerCell, styles.cellSpaced, {width: SERIAL_WIDTH}]}>
              Serial No
            </Text>
            <Text
              {...HEADER_CELL_TEXT_PROPS}
              style={[styles.headerCell, styles.centerText, styles.cellSpaced, {width: ACTIONS_WIDTH}]}>
              Info
            </Text>
            <Text {...HEADER_CELL_TEXT_PROPS} style={[styles.headerCell, styles.cellSpaced, {width: tagsWidth}]}>
              Tags
            </Text>
          </View>
        </ScrollView>
      </View>

      <ScrollView style={styles.verticalScroll} showsVerticalScrollIndicator={false}>
        {data.length === 0 ? (
          <EmptyListView message={emptyText} />
        ) : (
          <ScrollView
            horizontal
            ref={contentScrollRef}
            onScroll={handleContentScroll}
            scrollEventThrottle={16}
            showsHorizontalScrollIndicator={false}
            nestedScrollEnabled>
            <View style={{width: contentWidth}}>
              {data.map((item, index) => {
                const isLast = index === data.length - 1;
                const testID = getTestId?.(item);
                const equipId = item?.equipment_id;
                const isInMemoryBoard = !!memoryFlags[equipId];
                const tags = tagsByEquip[equipId] || [];
                const attachments = attachmentsByEquip[equipId] || [];
                return (
                  <Pressable
                    key={getRowKey(item, index)}
                    testID={testID}
                    accessible={true}
                    accessibilityLabel={testID}
                    onPress={() => onPress(item)}
                    style={[styles.row, isLast && styles.lastRow]}>
                    <View style={styles.rowMain}>
                      <Text style={[styles.cell, styles.cellBold, {width: typeWidth}]}>
                        {(item.note || item.instructions)
                          ? `${item.equipment_type || '-'} - ${item.note || item.instructions}`
                          : item.equipment_type || '-'}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.cell, styles.cellSpaced, {width: MODEL_WIDTH}]}>
                        {item.model_number || '-'}
                      </Text>
                      <Text
                        style={[styles.cell, styles.cellSpaced, {width: SERIAL_WIDTH}]}>
                        {item.serial_number || '-'}
                      </Text>
                      <View style={[styles.actionsCellWrap, styles.cellSpaced, {width: ACTIONS_WIDTH}]}>
                        <Pressable
                          testID={equipment_test_ids.equipment_info_icon}
                          accessible={true}
                          accessibilityLabel={equipment_test_ids.equipment_info_icon}
                          onPress={() => setInfoItem(item)}
                          style={styles.actionIconBtn}>
                          <EquipinfoIcon width={iconSizeValue} height={iconSizeValue} />
                        </Pressable>
                        <Pressable
                          testID={
                            isInMemoryBoard
                              ? equipment_test_ids.equipment_add_to_memory_board_blue
                              : equipment_test_ids.equipment_add_to_memory_board
                          }
                          accessible={true}
                          accessibilityLabel={
                            isInMemoryBoard
                              ? equipment_test_ids.equipment_add_to_memory_board_blue
                              : equipment_test_ids.equipment_add_to_memory_board
                          }
                          onPress={() => handleMemoryIconPress(item)}
                          style={styles.actionIconBtn}>
                          {isInMemoryBoard ? (
                            <BlueMemoryBoardIcon width={iconSizeValue} height={iconSizeValue} />
                          ) : (
                            <MemoryBoardIcon width={iconSizeValue} height={iconSizeValue} />
                          )}
                        </Pressable>
                      </View>
                      <View style={[styles.tagsCellWrap, styles.cellSpaced, {width: tagsWidth}]}>
                        <DynamicTagRow
                          tags={tags}
                          expanded={!!expandedTags[equipId]}
                          setExpanded={val =>
                            setExpandedTags(prev => ({...prev, [equipId]: val}))
                          }
                          iconStyle={Workorderstyles.iconHorizontal}
                          onLongPressTag={tag => handleTagLongPress(item, tag)}
                          leadingComponent={
                            canCreateTag ? (
                              <Pressable
                                testID={equipment_test_ids.equipment_add_tag}
                                accessible={true}
                                accessibilityLabel={equipment_test_ids.equipment_add_tag}
                                onPress={() => setColorModalItem(item)}>
                                <AddTagFace style={styles.addTagView} textStyle={styles.tagText(fontSize)} />
                                {/* <View style={styles.addTagView}> */}
                                {/* <Text style={styles.tagText(fontSize)}>Add Tag</Text> */}
                                {/* <Icon */}
                                {/* name={Strings.ADDPLUS} */}
                                {/* size={theme.iconSize.sm} */}
                                {/* color={'black'} */}
                                {/* /> */}
                                {/* </View> */}
                              </Pressable>
                            ) : null
                          }
                          instanceId={String(equipId)}
                        />
                      </View>
                    </View>
                    {attachments.length > 0 && (
                      <View style={styles.imagesRow}>
                        {attachments.map((attachment, attIndex) => {
                          if (!attachment) return null;
                          // getFileCategory returns the raw (possibly empty) file_type
                          // when it doesn't recognize it — still render with the
                          // generic file icon rather than hiding the attachment entirely.
                          const fileType = getFileCategory(attachment?.file_type);
                          return (
                            <AttachmentThumbnail
                              key={attachment.attachment_id ?? attIndex}
                              item={attachment}
                              fileType={fileType}
                              style={styles.thumbnailImage(iconSize)}
                              resizeMode="cover"
                              shadowStyle={styles.imageShadow}
                            />
                          );
                        })}
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        )}
      </ScrollView>

      {colorModalItem && (
        <ColorModal
          handlecolorModal={() => setColorModalItem(null)}
          handleCloseModal={!!colorModalItem}
          navigation={navigation}
          serviceId={sono}
          equipmentId={colorModalItem.equipment_id}
          workflowId={0}
          onNewTagPush={() => refreshTagsForEquip(colorModalItem.equipment_id)}
          handleClearAction={() => {}}
          uuid={tagUuid}
          equipmentTag={true}
          referenceType={notesTagsTypes.equipment}
          pageName={route?.params?.pageName}
        />
      )}

      {deleteTagState && (
        <DeleteTagModal
          handleDeleteTagModal={() => setDeleteTagState(null)}
          handleDeleteTagCloseModal={!!deleteTagState}
          tagname={deleteTagState.tag}
          tagupdate={handleTagDeleted}
        />
      )}

      {memoryAddItem && (
        <AddMemoryBoardNote
          ModalVisible={() => setMemoryAddItem(null)}
          handleModal={!!memoryAddItem}
          navigation={navigation}
          mBoardProps={{sono}}
          equipment={true}
          EQUIPMENTINFO={true}
          EQUIPMENTID={memoryAddItem.equipment_id}
          setIsInMemoryBoardState={() =>
            setMemoryFlags(prev => ({...prev, [memoryAddItem.equipment_id]: true}))
          }
        />
      )}

      {memoryPreviewItem && (
        <MemoryBoardModalPreview
          ModalVisible={() => setMemoryPreviewItem(null)}
          handleModal={!!memoryPreviewItem}
          navigation={navigation}
          preview={{...memoryPreviewItem, type: 'EQUIPMENT'}}
          pageName={pageName}
          route={route}
          removeItem={() =>
            setMemoryFlags(prev => ({...prev, [memoryPreviewItem.equipment_id]: false}))
          }
          mBoardProps={{
            sono: mBoardProps?.sono || sono,
            custNo: mBoardProps?.custNo,
            customerName: mBoardProps?.customerName,
            customerDesc: mBoardProps?.customerDesc,
            WoData: mBoardProps?.WoData,
            interfacenumber: mBoardProps?.interfacenumber,
          }}
          setIsInMemoryBoardState={() =>
            setMemoryFlags(prev => ({...prev, [memoryPreviewItem.equipment_id]: false}))
          }
        />
      )}

      {infoItem && (
        <EquipInfoModal
          ModalVisible={() => setInfoItem(null)}
          handleModal={!!infoItem}
          handlecloseModal={() => setInfoItem(null)}
          navigation={navigation}
          equipmentData={infoItem}
          handleEquipNav={() => {
            const item = infoItem;
            setInfoItem(null);
            onPress(item);
          }}
        />
      )}
    </View>
  );
};

export default React.memo(EquipmentTableView);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginVertical: scale(8),
    marginHorizontal: scale(2),
    borderWidth: 1,
    borderRadius: 8,
    borderColor: '#ccc',
    overflow: 'hidden',
  },
  stickyHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    backgroundColor: '#f2f2f2',
  },
  headerRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  headerCell: {
    fontWeight: '600',
    fontSize: theme.fontSize.sm,
  },
  centerText: {
    textAlign: 'center',
  },
  verticalScroll: {
    flex: 1,
  },
  row: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  rowMain: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: ROW_HEIGHT,
  },
  lastRow: {
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  cell: {
    fontSize: theme.fontSize.sm,
    color: '#333',
    paddingRight: 6,
  },
  cellBold: {
    fontWeight: '700',
  },
  cellSpaced: {
    marginRight: CELL_GAP,
  },
  imagesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scale(4),
    marginTop: scale(4),
  },
  thumbnailImage: iconSize => ({
    height: scaleIconBox(theme.iconSize.px44),
    width: scaleIconBox(theme.iconSize.px44),
    borderRadius: 2,
  }),
  // White/near-white images are invisible against the white background
  // without a shadow.
  imageShadow: {
    backgroundColor: '#fff',
    borderRadius: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 2,
    elevation: 4,
  },
  addTagView: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: scale(20),
    backgroundColor: Colors.TXTINPT,
    padding: scale(2),
    margin: scale(2),
  },
  tagText: fontSize => ({
    color: 'black',
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    textAlign: 'center',
    marginLeft: 4,
  }),
  tagsCellWrap: {
    justifyContent: 'center',
  },
  actionsCellWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
  actionIconBtn: {
    paddingHorizontal: scale(2),
    alignItems: 'center',
    justifyContent: 'center',
  },
});
