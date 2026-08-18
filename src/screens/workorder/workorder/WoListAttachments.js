import React from 'react';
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
  ActivityIndicator,
} from 'react-native';
import FileViewer from 'react-native-file-viewer';
import { IconSizes, increaseIconSize } from '../../../utils/Values';
import Workorderstyles from './WorkorderStyles';
import { notesTagsTypes, PDFCOMVIEW, PICK_MEDIA, tableName, Varaitions } from '../../../utils/constants';
import { useFontSize } from '../../../components/FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  getWoAttachmentsWithLinks,
  insertAttachmentLinks,
  originalWoDownLoadAttachments,
} from '../../../services/AttachmentServices';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import db from '../../../sqlDatabase/SqliteMainDb';
import AttachmentDeleteModal from '../modals/wolistimagemodal/AttachmentDeleteModal';
import useIsConnected from '../../../components/atoms/useIsConnected';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { getFileCategory, isImage, isPdf, isVideo } from './workOrderUtils/WorkOrderUtils';
import { isTablet } from 'react-native-device-info';
import insertOrReplaceBulkObjects from '../../../sqlDatabase/DownloadWoData';
import { getAttachmentByWoId } from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { fileTypeMapping, getThumbnailSource, resolveImageSource } from '../../../components/molecules/AttachmentUtils';
import { getAttachmentSasUrlByPathUrl } from '../../../services/AttachmentServices';
import { useAssignmentTechnicians } from '../../workorderdetails/WorkorderContainer/AssignSectionData/useAssignSplitData';
import { useWorkOrderListStore } from '../Store/WorkOrderListStore';
import { useLoginDetailsStore } from '../../../store/globalStore';
import { work_order_test_ids } from '../../../utils/AutomationTestId';

const WoListAttachments = ({assignId, woId, attachmentList, HandleAttachCount, navigation }) => {
  const { iconSize } = useFontSize();
  const isConnected = useIsConnected();
  // Get the real work_order_id — woId prop may be assignment_id in some callers
  const storedWoId = useWorkOrderListStore(state => state.assignments[assignId]?.woId);
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const [wolistImages, setwolistImages] = React.useState([]);
  const [showAll, setShowAll] = React.useState(false);
  const [galleryAttachments, setGalleryAttachments] = React.useState([]);
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});
  const [isItLongPress, setisItLongPress] = React.useState(false);
  const TechData = useAssignmentTechnicians(assignId);
      

  const hadAttachmentsFromParams = React.useRef(false);

  const attachDeleteFlag = useWorkOrderListStore(
    state => state.woStatRenderFlagsById[storedWoId || Number(woId)]?.attachment
  );
 
 
  const filterOutSignatures = (attachments) => {
    return (attachments || []).filter(item => item?.file_type?.toLowerCase?.() !== 'signature');
  };

  const getAttachemetnsList = React.useCallback(async() => {
    if (attachDeleteFlag) {
      const workOrderId = storedWoId || Number(woId);
      if (workOrderId) {
        const freshList = await getAttachementsFromLocalDB(workOrderId);
        const list = filterOutSignatures(freshList || []);
        setwolistImages({ success: true, data: list, reason: '' });
        HandleAttachCount(list.length);
      }
      return;
    }
    if (attachmentList.length > 0) {
      hadAttachmentsFromParams.current = true;
      const filtered = filterOutSignatures(attachmentList);
      setwolistImages({ success: true, data: filtered, reason: '' });
    } else if (!isConnected) {
      // Offline
      const workOrderId = storedWoId || Number(woId);
      if (workOrderId && workOrderId !== 0) {
        const localAttachments = await getAttachementsFromLocalDB(workOrderId);
        const filtered = filterOutSignatures(localAttachments);
        setwolistImages({ success: true, data: filtered, reason: '' });
      }
    } else if (hadAttachmentsFromParams.current) {
      // Previously loaded from params but list is now empty — preserve existing state
    } else {
      const workOrderId = storedWoId || Number(woId);
      if (workOrderId && workOrderId !== 0) {
        InteractionManager.runAfterInteractions(() => {
          fetchImagesapi(workOrderId);
        });
      }
    }
  }, [attachmentList, assignId, isConnected, TechData, attachDeleteFlag, storedWoId, woId]);
 

  React.useEffect(() => {
    getAttachemetnsList();
  }, [attachmentList, getAttachemetnsList]);

  const fetchImagesapi = async woId => {
    try {
      const result = await getWoAttachmentsWithLinks(woId, notesTagsTypes.work_order, sponsor_id);
      const resultArr = Array.isArray(result) ? result : [];
      const attachments = (resultArr.find(t => t.tableName === 'attachment')?.objects ?? [])
        .map(a => ({ ...a, work_order_id: Number(woId) }));
      const links = resultArr.find(t => t.tableName === 'attachment_link')?.objects ?? [];

      const filteredAttachments = filterOutSignatures(attachments);
      HandleAttachCount(filteredAttachments.length);

      // Show attachment icons immediately — file_type is enough to render thumbnails
      const initialList = filteredAttachments.map(a => ({
        ...a,
        _loading: isVideo(a.file_type),
      }));
      setwolistImages({ success: true, data: initialList, reason: '' });

      await insertAttachmentLinks(links).catch(e => console.error(e, 'insertAttachmentLink error'));

      // Each item clears its own spinner as soon as it finishes downloading
      const resolveItem = item => {
        // Filter out signature attachments
        if (item?.file_type?.toLowerCase?.() === 'signature') return;

        const itemId = item.attachment_id ?? item.id;
        setwolistImages(prev => ({
          ...prev,
          data: prev.data?.map(a =>
            (a.attachment_id ?? a.id) === itemId ? { ...item, _loading: false } : a
          ),
        }));
      };

      originalWoDownLoadAttachments(filteredAttachments, woId, resolveItem)
        .then(downloaded => {
          const cached = (downloaded?.length ? downloaded : filteredAttachments).map(a => ({
            ...a,
            _loading: false,
          }));
          setGalleryAttachments(cached);
        })
        .catch(() => {
          setwolistImages(prev => ({
            ...prev,
            data: prev.data?.map(a => ({ ...a, _loading: false })),
          }));
        });
    } catch (error) {
      console.error('[fetchImagesapi] error:', error);
    }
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

            // // Step 1: collect rows + prepare promises
            for (let i = 0; i < results.rows.length; i++) {
              const row = results.rows.item(i);
              rows.push(row);

              if (isVideo(row.file_type)) {
               promises.push(Promise.resolve(null));
              } else {
                promises.push(Promise.resolve(null));
              }
            }

            // // Step 2: resolve all in parallel
            // const sasUrls = await Promise.all(promises);

            // Step 3: build final attachments
            const attachments = rows.map((row, index) => {
              // const sasUrl = sasUrls[index];
              // const isVideoFile = isVideo(row.file_type);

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
                original_file_path: row.original_path_url,
                thumbnail_url: row.thumbnail_url,
                workorder_id: row.work_order_id,
                workorder_step_id: row.workorder_step_id,
                workorder_workflow_id: row.workorder_workflow_id,
                created_date: row.created_date,
              };
            });

            // ❗ Filter out signatures and invalid videos
            const validAttachments = attachments.filter(item => {
              // Exclude signatures completely
              if (item?.file_type?.toLowerCase?.() === 'signature') {
                return false;
              }
              // For videos, ensure they have a valid path
              if (isVideo(item.file_type)) {
                return !!item.original_file_path;
              }
              return true;
            });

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
      const timer = setTimeout(() => {
        console.warn('⏱️ DB fetch took too long — falling back');
        resolve([]);
      }, timeout);

      getAttachementsFromLocalDB(workOrderId)
        .then(attachments => {
          clearTimeout(timer);
          resolve(attachments || []);
        })
        .catch(() => {
          clearTimeout(timer);
          resolve([]);
        });
    });
  };

  React.useEffect(() => {
  if (wolistImages?.data?.length > 0) {
    setGalleryAttachments(wolistImages.data);
  }
}, [wolistImages]);

const getIndexFromMaster = (attachment) => {
  return galleryAttachments.findIndex(a => 
    a?.id?.toString() === attachment?.id?.toString() ||
    a?.attachment_id?.toString() === attachment?.attachment_id?.toString()
  );
};


const showPdfFun = async (attachObj, realIndex) => {
  try {
    let idx = realIndex ?? getIndexFromMaster(attachObj);
    if (idx < 0) idx = 0;

    // Use attachObj directly — re-fetching from DB causes index mismatch
    // because DB row order differs from the displayed list order
    let currentItem = attachObj;

    const hasValidUri = !!(currentItem?.original_file_path || currentItem?.original_path_url);
    if (!hasValidUri) {
      const pathUrl = currentItem?.path_url || currentItem?.file_path;
      const attachId = currentItem?.attachment_id || currentItem?.id;
      if (pathUrl) {
        const sasUrl = await getAttachmentSasUrlByPathUrl(pathUrl, attachId);
        if (sasUrl) {
          currentItem = { ...currentItem, original_file_path: sasUrl, original_path_url: sasUrl, file_path: sasUrl };
        }
      }
    }

    const fileType = currentItem?.file_type || currentItem?.attachment_type || '';

    const isMedia =
      isImage(fileType) ||
      fileType.startsWith('video/') ||
      fileType.startsWith('audio/');

    const isPdfFile = isPdf(fileType);

    if (isMedia) {
      navigation.navigate('WoListImageScreen', {
        activeObject: currentItem,
        workOrderAttachments: galleryAttachments,
        Index: idx,
        handleImageIndex,
        deleteAttachment: removeAttachment,
        TotalAttachmentsFilter: name =>
          removeAttachment(name, { updateIndex: false }),
        screenName: 'WorkOrderList',
        specificStepItem: attachmentItem?.reference_id,
        assignId: assignId,
      });
      return;
    }

    if (isPdfFile) {
      SubNavigation({
        to: PDFCOMVIEW,
        navigation,
        params: {
          fileName: currentItem?.attachment_name || currentItem?.filename || currentItem?.file_name || '',
          filePath: currentItem?.original_file_path || currentItem?.original_path_url || currentItem?.path_url,
          action: 'view',
        },
      });
      return;
    }

    const fileToOpen = currentItem?.original_file_path || currentItem?.path_url;
    if (fileToOpen?.startsWith('http')) {
      SubNavigation({
        to: PDFCOMVIEW,
        navigation,
        params: {
          fileName: currentItem?.attachment_name || currentItem?.filename || '',
          filePath: fileToOpen,
          action: 'view',
        },
      });
      return;
    }
    await FileViewer.open(fileToOpen);
  } catch (err) {
    console.error('showPdfFun error:', err);
  }
};


 const handleImageIndex = activeIndex => {
  const nextValidIndex = galleryAttachments.findIndex((item, index) =>
    index >= activeIndex &&
    (item.file_type?.startsWith('image/') ||
     item.file_type?.startsWith('video/') ||
     item.file_type?.startsWith('audio/'))
  );
  
};



  const HandleAttachmentDeleteModal = (item,value) => {
    setisItLongPress(value)
    setDeleteModal(true);
    setAttachmentItem(item);
  };

  const AttachmentCloseModal = () => setDeleteModal(false);

const removeAttachment = (attachName, { updateIndex = false } = {}) => {
  if (!attachName) return;
  const normalizedId = attachName.toString();
  const currentIndex = wolistImages?.data?.findIndex(
    item =>
      String(item?.attachment_name ?? item?.file_name ?? item?.filename) === normalizedId
  );
  const filteredAttachments = (wolistImages?.data || []).filter(
    item =>
      !(
        String(item?.attachment_name ?? item?.file_name ?? item?.filename) === normalizedId
      )
  );

  // Ensure signatures are still filtered out after removal
  const finalFiltered = filterOutSignatures(filteredAttachments);
  setGalleryAttachments(finalFiltered);
  HandleAttachCount(finalFiltered.length);
  setwolistImages({ ...wolistImages, data: finalFiltered });

  if (filteredAttachments.length === 0) {
    // navigation.goBack();
    setShowAll(false);
    return;
  }

  const newIndex = currentIndex > 0 ? currentIndex - 1 : 0;

if(!isItLongPress){
  navigation.navigate("WoListImageScreen", {
    activeObject: filteredAttachments[newIndex],
    workOrderAttachments: [...filteredAttachments],
    Index: newIndex,
    handleImageIndex,
    // HandleAttachmentDeleteModal,
    // AttachmentCloseModal,
    deleteAttachment: removeAttachment,
    // deleteModal: false,
    // attachmentItem: {},
    TotalAttachmentsFilter: name =>
      removeAttachment(name, { updateIndex: false }),
    screenName: "WorkOrderList",
    refreshKey: Date.now() ,
    assignId: assignId,
  })};
};
 const round = v => PixelRatio.roundToNearestPixel(v);

const orientation = HandleModeChange();
const { width, height } = useWindowDimensions();
const isLandscape = orientation === Varaitions.LANDSCAPE;
const isIphone = Platform.OS === 'ios' && !isTablet();

const IPHONE_LANDSCAPE_SAFE_AREA = 44 * 2;

const rawWidth = isLandscape
  ? Math.max(width, height)
  : Math.min(width, height);

const screenWidth =
  isIphone && isLandscape
    ? rawWidth - IPHONE_LANDSCAPE_SAFE_AREA
    : rawWidth;

const ANDROID_SAFE_MARGIN = Platform.OS === 'android' ? 6 : 0;

const containerPadding = 8;

// The attachment grid sits inside the work-order card, so the usable width is
// the window width minus every bit of horizontal chrome around the grid — not
// just an arbitrary padding. Ignoring this made rows overflow the card border,
// which only became visible on wider (tablet) screens.
//   listPageMainView: marginHorizontal 12 (both sides) + borderWidth 1.5 (both sides)
//   woView:           paddingRight 5
const CARD_MARGIN_HORIZONTAL = 12;
const CARD_BORDER_WIDTH = 1.5;
const WO_VIEW_PADDING_RIGHT = 5;

// Rows are indented from the card's left edge (see rowFirst / rowWrap marginLeft).
const rowMarginLeft = isLandscape ? 2 : containerPadding;

const cardHorizontalInset =
  CARD_MARGIN_HORIZONTAL * 2 +
  CARD_BORDER_WIDTH * 2 +
  WO_VIEW_PADDING_RIGHT +
  rowMarginLeft;

const totalAvailableWidth = round(
  screenWidth - cardHorizontalInset - ANDROID_SAFE_MARGIN
);

const baseIconWidth = round(
  increaseIconSize(IconSizes.SIZE48, iconSize)
);

const totalAttachments = wolistImages?.data?.length || 0;

const MIN_GAP = 6;

// Spread the leftover width as EVEN gaps *between* the icons (space-between)
// so a full row spans edge-to-edge — the last icon sits against the right
// border instead of leaving a big trailing gap. Dividing by (count - 1) counts
// only the real between-icon gaps; the old (count + 1) reserved phantom
// leading/trailing gaps we never render, so ~2 gaps of slack pooled at the end
// of every row (very visible on phones, where a row has few columns).
const gapForCount = count =>
  count > 1 ? (totalAvailableWidth - count * baseIconWidth) / (count - 1) : 0;

let maxFit = Math.max(1, Math.floor(totalAvailableWidth / baseIconWidth));
let dynamicGap = gapForCount(maxFit);

// If the icons pack so tightly that the even gap would fall below the minimum,
// drop one column so the remaining icons keep a comfortable gap.
if (maxFit > 1 && dynamicGap < MIN_GAP) {
  maxFit = Math.max(1, maxFit - 1);
  dynamicGap = gapForCount(maxFit);
}

dynamicGap = Math.floor(dynamicGap);

const imagesPerRow = maxFit;
const ellipsisNeeded = !showAll && totalAttachments > maxFit;

const firstRowCount = showAll
  ? Math.min(totalAttachments, imagesPerRow)
  : ellipsisNeeded
    ? imagesPerRow - 1
    : Math.min(totalAttachments, imagesPerRow);

const firstRow = wolistImages?.data?.slice(0, firstRowCount);
const remainingAttachments = wolistImages?.data?.slice(firstRowCount);

const numRows = Math.ceil(
  (remainingAttachments?.length || 0) / imagesPerRow
);


  const renderAttachment = (it, index, globalIndex, rowItems) => {
    const fileType = getFileCategory(it?.file_type);
    if (!fileType) return null;
    const imageSource = resolveImageSource(it, fileType);
    const isSignature = it?.file_type?.toLowerCase() === 'signature';

    const attachmentKey = it?.id || index;
    return (
      <Pressable
        key={attachmentKey}
        testID={work_order_test_ids.wo_attachment_item(assignId, attachmentKey)}
        accessible={true}
        accessibilityLabel={work_order_test_ids.wo_attachment_item(assignId, attachmentKey)}
        onPress={() => {
          if (it?._loading) return;
          const realIndex = globalIndex + index;
          setTimeout(async () => {
            await showPdfFun(it, realIndex);
          }, 0);
        }}
        onLongPress={() => HandleAttachmentDeleteModal(it, true)}
        delayLongPress={300}
        style={{ width: baseIconWidth, height: baseIconWidth, marginRight: index === rowItems.length - 1 ? 0 : dynamicGap }}>
        <Image
          source={imageSource}
          style={styles.excelandText(iconSize)}
          resizeMode={isSignature ? 'contain' : 'cover'}
          fadeDuration={0}
        />
        {it?._loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="small" color="#ffffff" />
          </View>
        )}
      </Pressable>
    );
  };
 
  return (
    <View>
      <View
        style={[
          styles.rowFirst,
          {marginLeft: rowMarginLeft}
        ]}>
        {firstRow?.length > 0 && firstRow?.map((it, index) => renderAttachment(it, index, 0, firstRow) )}
        {remainingAttachments?.length > 0 && !showAll && (
          <Pressable
            testID={work_order_test_ids.wo_attachment_show_all(assignId)}
            accessible={true}
            accessibilityLabel={work_order_test_ids.wo_attachment_show_all(assignId)}
            onPress={() => setShowAll(true)}
            style={[
              Workorderstyles.newdotView,
              { width: baseIconWidth, height: baseIconWidth, marginLeft: dynamicGap },
            ]}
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
          {rowItems.map((it, index) =>
            renderAttachment(it, index, globalIndex, rowItems)
          )}
 
          {/* Up arrow appended at end of last row, only if space exists */}
          {isLastRow && rowItems.length < imagesPerRow && (
            <Pressable
              testID={work_order_test_ids.wo_attachment_collapse_last_row(assignId)}
              accessible={true}
              accessibilityLabel={work_order_test_ids.wo_attachment_collapse_last_row(assignId)}
              onPress={() => setShowAll(false)}
              style={[
                Workorderstyles.newView,
                {
                  width: baseIconWidth,
                  height: baseIconWidth,
                  marginLeft: dynamicGap,  // same gap as between images
                },
              ]}>
              <Icon name={Strings.UPARROW} size={20} color={Colors.black2} style={Workorderstyles.imgLstIcon} />
            </Pressable>
          )}
        </View>
      );
    })}
 
    {/* Up arrow on new row ONLY if last row is full */}
    {remainingAttachments?.length > 0 && remainingAttachments?.length % imagesPerRow === 0 && (
      <View style={[styles.rowWrap, { marginLeft: rowMarginLeft }]}>
        <Pressable
          testID={work_order_test_ids.wo_attachment_collapse_full_row(assignId)}
          accessible={true}
          accessibilityLabel={work_order_test_ids.wo_attachment_collapse_full_row(assignId)}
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
          TotalAttachmentsFilter={name =>
            removeAttachment(name, { updateIndex: true })
          }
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
  pdfwordIcon: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE48, iconSize),
    width: increaseIconSize(IconSizes.SIZE48, iconSize),
  }),
  ellipsisText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 5,
    color: 'black',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 2,
  },
});

 