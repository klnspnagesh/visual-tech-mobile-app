import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Image,
  StyleSheet,
  Text,
  useWindowDimensions,
  Platform,
  Pressable,
  PixelRatio,
  InteractionManager,
} from 'react-native';
import FileViewer from 'react-native-file-viewer';
import { IconSizes, increaseIconSize } from '../../../utils/Values';
import Workorderstyles from './WorkorderStyles';
import { notesTagsTypes, PDFCOMVIEW, Varaitions } from '../../../utils/constants';
import { useFontSize } from '../../../components/FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  getMediaOriginalImg,
  getWoAttachmentLinks,
  getWoOriginalImages,
  getWoThumbnails,
  originalWoDownLoadAttachments,
} from '../../../services/AuthService';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import db from '../../../sqlDatabase/SqliteMainDb';
import AttachmentDeleteModal from '../modals/wolistimagemodal/AttachmentDeleteModal';
import useIsConnected from '../../../components/atoms/useIsConnected';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { getFileCategory, isImage, isPdf, isVideo } from './workOrderUtils/WorkOrderUtils';
import { isTablet } from 'react-native-device-info';
import { getAttachmentByWoId, insertAttachmentLink } from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { resolveImageSource } from '../../../components/molecules/AttachmentUtils';
import { getAttachmentSasUrlByPathUrl } from '../../../services/AttachServices';
import { useAssignmentTechnicians } from '../../workorderdetails/WorkorderContainer/AssignSectionData/useAssignSplitData';

const WoListAttachments = ({ assignId, attachmentList, HandleAttachCount, navigation }) => {
  const { iconSize } = useFontSize();
  const isConnected = useIsConnected();
  const [wolistImages, setwolistImages] = useState([]);
  const [showAll, setShowAll] = useState(false);
  const [galleryAttachments, setGalleryAttachments] = useState([]);
  const [deleteModal, setDeleteModal] = useState(false);
  const [attachmentItem, setAttachmentItem] = useState({});
  const [isItLongPress, setisItLongPress] = useState(false);
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const TechData = useAssignmentTechnicians(assignId);
  const hadAttachmentsFromParams = useRef(false);

  const handleLayout = useCallback(e => setMeasuredWidth(e.nativeEvent.layout.width), []);

  const getAttachemetnsList = useCallback(async () => {
    if (attachmentList.length > 0) {
      hadAttachmentsFromParams.current = true;
      setwolistImages({ success: true, data: attachmentList, reason: '' });
    } else if (!isConnected || hadAttachmentsFromParams.current) {
      setwolistImages({ success: true, data: attachmentList, reason: '' });
    } else {
      if (TechData[0]?.work_order_id !== 0 && TechData[0]?.reference_type !== notesTagsTypes.unapplied_time) {
        InteractionManager.runAfterInteractions(() => {
          fetchImagesapi(TechData[0]?.work_order_id);
        });
      }
    }
  }, [attachmentList, assignId, isConnected]);

  useEffect(() => {
    getAttachemetnsList();
  }, [attachmentList, getAttachemetnsList]);

  const fetchImagesapi = async woId => {
    try {
      const Woattachments = await getWoThumbnails(woId);
      const originalImagesOfWo = await getWoOriginalImages(woId);
      const WoAttachmentLinks = await getWoAttachmentLinks(woId);

      let updatedAttachments;
      if (galleryAttachments?.length > 0) {
        updatedAttachments = galleryAttachments.data.map(attachment => {
          const originalImage = originalImagesOfWo.data.find(
            img => img.attachment_id === attachment.attachment_id,
          );
          return originalImage
            ? { ...attachment, content: originalImage.content, work_order_id: Number(woId) }
            : attachment;
        });
      } else {
        updatedAttachments = Woattachments?.data?.map(attachment => {
          const originalImage = originalImagesOfWo.data.find(
            img => img.attachment_id === attachment.attachment_id,
          );
          HandleAttachCount(Woattachments?.data?.length);
          return originalImage
            ? { ...attachment, content: originalImage.content, work_order_id: Number(woId) }
            : attachment;
        });
      }

      const newUpdatedAttachments = await originalWoDownLoadAttachments(updatedAttachments, woId);

      try {
        if (Array.isArray(WoAttachmentLinks?.data)) {
          for (const attachLink of WoAttachmentLinks.data) {
            await insertAttachmentLink(attachLink);
          }
        }
      } catch (error) {
        console.error(error, 'insertAttachmentLink error');
      }

      setwolistImages({ ...Woattachments, data: newUpdatedAttachments });
      setGalleryAttachments(newUpdatedAttachments);
    } catch (error) {}
  };

  const getAttachementsFromLocalDB = work_order_id => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          getAttachmentByWoId,
          [work_order_id, notesTagsTypes?.work_order],
          async (_, results) => {
            try {
              const rows = [];
              const promises = [];

              for (let i = 0; i < results.rows.length; i++) {
                const row = results.rows.item(i);
                rows.push(row);
                promises.push(
                  isVideo(row.file_type)
                    ? getAttachmentSasUrlByPathUrl(row.path_url, row.id)
                    : Promise.resolve(null)
                );
              }

              const sasUrls = await Promise.all(promises);

              const attachments = rows.map((row, index) => {
                const isVideoFile = isVideo(row.file_type);
                return {
                  attachment_name: row.file_name,
                  attachment_type: row.file_type,
                  company_id: row.sponsor_id,
                  customer_id: row.customer_id,
                  equipment_id: row.equipment_id,
                  file_type: row.file_type,
                  id: row.id,
                  reference_type: row.reference_type,
                  reference_id: row.reference_id,
                  technician_id: row.technician_id,
                  file_path: row.path_url,
                  original_file_path: isVideoFile ? sasUrls[index] : row.original_path_url,
                  workorder_id: row.work_order_id,
                  workorder_step_id: row.workorder_step_id,
                  workorder_workflow_id: row.workorder_workflow_id,
                  created_date: row.created_date,
                };
              });

              const validAttachments = attachments.filter(
                item => !isVideo(item.file_type) || !!item.original_file_path
              );

              setGalleryAttachments(validAttachments);
              resolve(validAttachments);
            } catch (err) {
              console.error('DB parse error:', err);
              resolve([]);
            }
          },
          error => reject(error),
        );
      });
    });
  };

  const getAttachmentsWithTimeout = async (workOrderId, timeout = 300) => {
    return new Promise(resolve => {
      const timer = setTimeout(() => resolve([]), timeout);
      getAttachementsFromLocalDB(workOrderId)
        .then(attachments => { clearTimeout(timer); resolve(attachments || []); })
        .catch(() => { clearTimeout(timer); resolve([]); });
    });
  };

  useEffect(() => {
    if (wolistImages?.data?.length > 0) {
      setGalleryAttachments(wolistImages.data);
    }
  }, [wolistImages]);

  const getIndexFromMaster = attachment => {
    return galleryAttachments.findIndex(a =>
      a?.id?.toString() === attachment?.id?.toString() ||
      a?.attachment_id?.toString() === attachment?.attachment_id?.toString()
    );
  };

  const showPdfFun = async (attachObj, realIndex) => {
    try {
      const workOrderId = attachObj?.work_order_id || attachObj?.workorder_id || '';
      const attachmentsFromDB = await getAttachmentsWithTimeout(workOrderId);
      let idx = realIndex ?? getIndexFromMaster(attachObj);
      if (idx < 0) idx = 0;

      let currentItem = attachmentsFromDB?.[idx] || attachObj;

      if (!attachmentsFromDB?.length) {
        try {
          const res = await getMediaOriginalImg(attachObj?.attachment_id || attachObj?.id);
          const { content, ...rest } = res?.data || {};
          currentItem = { ...rest, thumbnail: content };
        } catch (e) {
          console.error('original fetch failed:', e);
        }
      }

      const fileType = currentItem?.file_type || currentItem?.attachment_type || '';
      const isMedia =
        isImage(fileType) ||
        fileType.startsWith('video/') ||
        fileType.startsWith('audio/');

      if (isMedia) {
        navigation.navigate('WoListImageScreen', {
          activeObject: currentItem,
          workOrderAttachments: galleryAttachments,
          Index: idx,
          handleImageIndex,
          deleteAttachment: removeAttachment,
          TotalAttachmentsFilter: name => removeAttachment(name, { updateIndex: false }),
          screenName: 'WorkOrderList',
          specificStepItem: attachmentItem?.reference_id,
          assignId,
        });
        return;
      }

      if (isPdf(fileType)) {
        SubNavigation({
          to: PDFCOMVIEW,
          navigation,
          params: {
            fileName: attachObj?.attachment_name || attachObj?.filename || attachmentsFromDB?.[idx]?.filename,
            filePath: attachObj?.original_file_path || attachmentsFromDB?.[idx]?.original_file_path || attachObj?.original_path_url,
            action: 'view',
          },
        });
        return;
      }

      await FileViewer.open(currentItem?.original_file_path || currentItem?.path_url);
    } catch (err) {
      console.error('showPdfFun error:', err);
    }
  };

  // Called by WoListImageScreen on swipe to notify current index
  const handleImageIndex = useCallback(() => {}, []);

  const HandleAttachmentDeleteModal = (item, value) => {
    setisItLongPress(value);
    setDeleteModal(true);
    setAttachmentItem(item);
  };

  const AttachmentCloseModal = () => setDeleteModal(false);

  const removeAttachment = (attachName, { updateIndex = false } = {}) => {
    if (!attachName) return;
    const normalizedId = attachName.toString();
    const currentIndex = wolistImages?.data?.findIndex(
      item => String(item?.attachment_name ?? item?.file_name ?? item?.filename) === normalizedId
    );
    const filteredAttachments = (wolistImages?.data || []).filter(
      item => String(item?.attachment_name ?? item?.file_name ?? item?.filename) !== normalizedId
    );

    setGalleryAttachments(filteredAttachments);
    HandleAttachCount(filteredAttachments.length);
    setwolistImages({ ...wolistImages, data: filteredAttachments });

    if (filteredAttachments.length === 0) return;

    const newIndex = currentIndex > 0 ? currentIndex - 1 : 0;

    if (!isItLongPress) {
      navigation.navigate('WoListImageScreen', {
        activeObject: filteredAttachments[newIndex],
        workOrderAttachments: [...filteredAttachments],
        Index: newIndex,
        handleImageIndex,
        deleteAttachment: removeAttachment,
        TotalAttachmentsFilter: name => removeAttachment(name, { updateIndex: false }),
        screenName: 'WorkOrderList',
        refreshKey: Date.now(),
        assignId,
      });
    }
  };

  const round = v => PixelRatio.roundToNearestPixel(v);

  const orientation = HandleModeChange();
  const { width, height } = useWindowDimensions();
  const isLandscape = orientation === Varaitions.LANDSCAPE;
  const isIphone = Platform.OS === 'ios' && !isTablet();
  const IPHONE_LANDSCAPE_SAFE_AREA = 44 * 2;

  const rawWidth = isLandscape ? Math.max(width, height) : Math.min(width, height);
  const screenWidth = isIphone && isLandscape ? rawWidth - IPHONE_LANDSCAPE_SAFE_AREA : rawWidth;

  const ANDROID_SAFE_MARGIN = Platform.OS === 'android' ? 6 : 0;
  const rowMarginLeft = isLandscape ? 2 : 8;

  const totalAvailableWidth = measuredWidth > 0
    ? round(measuredWidth - rowMarginLeft)
    : round(screenWidth - 16 - ANDROID_SAFE_MARGIN);

  const baseIconWidth = round(increaseIconSize(IconSizes.SIZE48, iconSize));
  const totalAttachments = wolistImages?.data?.length || 0;

  const MAX_GAP = 8;
  const MIN_GAP = 4;

  let maxFit = Math.floor((totalAvailableWidth + MIN_GAP) / (baseIconWidth + MIN_GAP));
  maxFit = Math.max(1, maxFit);

  let dynamicGap = maxFit > 1 ? (totalAvailableWidth - maxFit * baseIconWidth) / (maxFit - 1) : 0;

  if (dynamicGap > MAX_GAP) {
    maxFit = Math.floor((totalAvailableWidth + MAX_GAP) / (baseIconWidth + MAX_GAP));
    maxFit = Math.max(1, maxFit);
    dynamicGap = MAX_GAP;
  }

  dynamicGap = Math.round(Math.max(MIN_GAP, dynamicGap));

  const imagesPerRow = maxFit;
  const ellipsisNeeded = !showAll && totalAttachments > maxFit;

  const firstRowCount = showAll
    ? Math.min(totalAttachments, imagesPerRow)
    : ellipsisNeeded
      ? imagesPerRow - 1
      : Math.min(totalAttachments, imagesPerRow);

  const firstRow = wolistImages?.data?.slice(0, firstRowCount);
  const remainingAttachments = wolistImages?.data?.slice(firstRowCount);
  const numRows = Math.ceil((remainingAttachments?.length || 0) / imagesPerRow);

  const renderAttachment = (it, index, globalIndex, rowItems) => {
    const fileType = getFileCategory(it?.file_type);
    if (!fileType) return null;
    const imageSource = resolveImageSource(it, fileType);

    return (
      <Pressable
        key={it?.id || index}
        onPress={() => {
          const realIndex = globalIndex + index;
          setTimeout(async () => { await showPdfFun(it, realIndex); }, 0);
        }}
        onLongPress={() => HandleAttachmentDeleteModal(it, true)}
        delayLongPress={300}
        style={{ width: baseIconWidth, height: baseIconWidth, marginRight: index === rowItems.length - 1 ? 0 : dynamicGap }}>
        <Image
          source={imageSource}
          style={styles.excelandText(iconSize)}
          resizeMode="cover"
        />
      </Pressable>
    );
  };

  return (
    <View onLayout={handleLayout}>
      <View style={[styles.rowFirst, { marginLeft: rowMarginLeft }]}>
        {firstRow?.length > 0 && firstRow.map((it, index) => renderAttachment(it, index, 0, firstRow))}
        {remainingAttachments?.length > 0 && !showAll && (
          <Pressable
            onPress={() => setShowAll(true)}
            style={[Workorderstyles.newdotView, { width: baseIconWidth, height: baseIconWidth, marginLeft: dynamicGap }]}
            hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
            <Text style={styles.ellipsisText}>...</Text>
          </Pressable>
        )}
      </View>

      {showAll && (
        <>
          {Array.from({ length: numRows }).map((_, rowIndex) => {
            const rowItems = remainingAttachments?.slice(
              rowIndex * imagesPerRow,
              rowIndex * imagesPerRow + imagesPerRow,
            );
            const globalIndex = firstRow.length + rowIndex * imagesPerRow;
            const isLastRow = rowIndex === numRows - 1;

            return (
              <View key={rowIndex} style={[styles.rowWrap, { marginLeft: rowMarginLeft }]}>
                {rowItems.map((it, index) => renderAttachment(it, index, globalIndex, rowItems))}
                {isLastRow && rowItems.length < imagesPerRow && (
                  <Pressable
                    onPress={() => setShowAll(false)}
                    style={[Workorderstyles.newView, { width: baseIconWidth, height: baseIconWidth, marginLeft: dynamicGap }]}>
                    <Icon name={Strings.UPARROW} size={20} color={Colors.black2} style={Workorderstyles.imgLstIcon} />
                  </Pressable>
                )}
              </View>
            );
          })}

          {remainingAttachments?.length % imagesPerRow === 0 && (
            <View style={[styles.rowWrap, { marginLeft: rowMarginLeft }]}>
              <Pressable
                onPress={() => setShowAll(false)}
                style={[Workorderstyles.newView, { width: baseIconWidth, height: baseIconWidth }]}>
                <Icon name={Strings.UPARROW} size={20} color={Colors.black2} style={Workorderstyles.imgLstIcon} />
              </Pressable>
            </View>
          )}
        </>
      )}

      {deleteModal && (
        <AttachmentDeleteModal
          key={attachmentItem?.filename || 'modal'}
          AttachmentCloseModal={AttachmentCloseModal}
          deleteModal={deleteModal}
          attachmentItem={attachmentItem}
          TotalAttachmentsFilter={name => removeAttachment(name, { updateIndex: true })}
          specificStepItem={attachmentItem?.reference_id}
        />
      )}
    </View>
  );
};

export default React.memo(WoListAttachments);

const styles = StyleSheet.create({
  rowFirst: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    marginBottom: 3,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    marginBottom: 3,
  },
  excelandText: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE44, iconSize),
    width: increaseIconSize(IconSizes.SIZE44, iconSize),
    borderRadius: 2,
  }),
  ellipsisText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 5,
    color: 'black',
  },
});
