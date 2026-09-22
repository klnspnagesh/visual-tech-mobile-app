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
  AppState,
} from 'react-native';
import FileViewer from 'react-native-file-viewer';
import { EventRegister } from 'react-native-event-listeners';
import {theme} from '../../../theme';
import { scaleIconBox } from '../../../utils/Values';
import Workorderstyles from './WorkorderStyles';
import { notesTagsTypes, PDFCOMVIEW, PICK_MEDIA, tableName, Varaitions } from '../../../utils/constants';
import { useFontSize } from '../../../components/FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  getAttachmentSasUrlByPathUrl,
} from '../../../services/AttachmentServices';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import db from '../../../sqlDatabase/SqliteMainDb';
import AttachmentDeleteModal from '../modals/wolistimagemodal/AttachmentDeleteModal';
import useIsConnected from '../../../components/atoms/useIsConnected';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { getFileCategory, isEmailFile, isImage, isPdf, isVideo, isViewableDocument } from './workOrderUtils/WorkOrderUtils';
import { showGlobalToast } from '../../../utils/GlobalToast';
import { isTablet } from 'react-native-device-info';
import insertOrReplaceBulkObjects from '../../../sqlDatabase/DownloadWoData';
import { getAttachmentByWoId, getAttachmentsByReferenceIdAndType } from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { fileTypeMapping, getThumbnailSource, mergeAttachmentsById, resolveImageSource, buildEditedImageSource, AttachmentImage, getEmailPreviewErrorMessage, openEmailPreview } from '../../../components/molecules/AttachmentUtils';
import { useAssignmentTechnicians } from '../../workorderdetails/WorkorderContainer/AssignSectionData/useAssignSplitData';
import { useWorkOrderListStore } from '../Store/WorkOrderListStore';
import { useLoginDetailsStore } from '../../../store/globalStore';
import { work_order_test_ids } from '../../../utils/AutomationTestId';
import AttachmentDownloadBadge from '../../../components/molecules/AttachmentDownloadBadge';
import { scale } from '../../../utils/Responsive';

const WoListAttachments = ({assignId, woId, attachmentList, HandleAttachCount, navigation }) => {
  const { iconSize } = useFontSize();
  const isConnected = useIsConnected();
  // Get the real work_order_id — woId prop may be assignment_id in some callers
  const storedWoId = useWorkOrderListStore(state => state.assignments[assignId]?.woId);
  // Subscribe to store attachments (auto re-render when store updates)
  const attachmentsById = useWorkOrderListStore(state => state.attachmentsById);
  const [wolistImages, setwolistImages] = React.useState([]);
  const [showAll, setShowAll] = React.useState(false);
  const [galleryAttachments, setGalleryAttachments] = React.useState([]);
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});
  const [isItLongPress, setisItLongPress] = React.useState(false);
  const TechData = useAssignmentTechnicians(assignId);
      

  const hadAttachmentsFromParams = React.useRef(false);
  // Tracks whether DB or store has EVER reported real attachments for this work
  // order. attachmentList (props, from the parent list item's embedded snapshot)
  // is a static bootstrap value meant only to cover the window before DB/store
  // have anything yet — once real data has been seen, DB+store both going back to
  // 0 means everything was genuinely deleted, not "not loaded yet." Without this
  // guard, PRIORITY 3 kept resurrecting a deleted attachment from that stale prop
  // snapshot forever, since nothing ever invalidates it after a delete.
  const hadRealAttachmentsOnce = React.useRef(false);
  const trackedWorkOrderId = React.useRef(storedWoId || Number(woId));
  if (trackedWorkOrderId.current !== (storedWoId || Number(woId))) {
    trackedWorkOrderId.current = storedWoId || Number(woId);
    hadRealAttachmentsOnce.current = false;
  }

  const attachDeleteFlag = useWorkOrderListStore(
    state => state.woStatRenderFlagsById[storedWoId || Number(woId)]?.attachment
  );
 
 
  const filterOutSignatures = (attachments) => {
    return (attachments || []).filter(item => item?.file_type?.toLowerCase?.() !== 'signature');
  };

  const getAttachemetnsList = React.useCallback(async() => {
    const workOrderId = storedWoId || Number(woId);

    if (!workOrderId || workOrderId === 0) {
      return;
    }

    // SocketChanges updates the store immediately with real-time attachments (work
    // order + step), but attachmentsById is only a partial cache — it reflects
    // whatever arrived via this session's login-sync or live socket pushes, never
    // the full DB history. Trusting it alone (PRIORITY 1 used to return early here)
    // drops every attachment the store hasn't seen yet. Merge it onto the DB/props
    // base instead.
    let storeAttachments = useWorkOrderListStore.getState().getAttachmentsForWorkOrder(workOrderId) || [];

    // Additional safety filter: exclude non-work-order attachments (equipment, customer, etc)
    // to handle any stale store data that might still have wrong reference_type
    storeAttachments = storeAttachments.filter(att =>
      att.reference_type === notesTagsTypes.work_order ||
      att.reference_type === notesTagsTypes.work_order_step
    );

    // Helper to deduplicate at source (fixes iOS race condition)
    const deduplicateByIdAfter = (data) => {
      return Array.from(
        new Map((data || []).map(item => [
          String(item?.id ?? item?.attachment_id),
          item
        ])).values()
      );
    };

    // PRIORITY 1: Fallback to DB (first load or offline — still gets both work order + step via attachment_link query)
    let localAttachments = await getAttachementsFromLocalDB(workOrderId);
    if (localAttachments && localAttachments.length > 0) {
      hadRealAttachmentsOnce.current = true;
      const merged = mergeAttachmentsById(localAttachments, storeAttachments);
      const deduped = deduplicateByIdAfter(merged);
      setwolistImages({ success: true, data: deduped, reason: '' });
      HandleAttachCount(deduped.length);
      return;
    }

    // PRIORITY 2: No DB rows yet (e.g. very first attachment, before the DB insert
    // lands) — use whatever the store has directly.
    if (storeAttachments.length > 0) {
      hadRealAttachmentsOnce.current = true;
      const deduped = deduplicateByIdAfter(storeAttachments);
      setwolistImages({ success: true, data: deduped, reason: '' });
      HandleAttachCount(deduped.length);
      return;
    }

    // PRIORITY 3: Check if we have attachments from props. This is a cold-start
    // bootstrap only — attachmentList is a static snapshot from the parent list
    // item and is never invalidated after a delete, so once real DB/store data has
    // been seen for this work order, DB+store both being empty means everything
    // was genuinely deleted, not "not loaded yet." Falling through to this stale
    // prop in that case resurrected deleted attachments indefinitely.
    if (attachmentList.length > 0 && !hadRealAttachmentsOnce.current) {
      hadAttachmentsFromParams.current = true;
      const deduped = deduplicateByIdAfter(attachmentList);
      setwolistImages({ success: true, data: deduped, reason: '' });
      HandleAttachCount(deduped.length);
      return;
    }

    // PRIORITY 4: Online mode — fetch from API (for first-time load or missing from DB)
    if (isConnected && !hadAttachmentsFromParams.current) {
      InteractionManager.runAfterInteractions(() => {
        fetchImagesapi(workOrderId);
      });
      return;
    }

    // PRIORITY 5: Offline or preserve existing state
    if (attachDeleteFlag) {
      const freshList = await getAttachementsFromLocalDB(workOrderId);
      const list = freshList || [];
      setwolistImages({ success: true, data: list, reason: '' });
      HandleAttachCount(list.length);
    }
  }, [attachmentsById, attachmentList, assignId, isConnected, TechData, attachDeleteFlag, storedWoId, woId]);
 

  // Fetch attachments when any source changes (store, props, DB, API)
  React.useEffect(() => {
    getAttachemetnsList();
  }, [attachmentList, attachmentsById, getAttachemetnsList]);

  // Refresh when work order changes (navigation between work orders)
  React.useEffect(() => {
    getAttachemetnsList();
  }, [storedWoId, woId, getAttachemetnsList]);

  // Refresh when app comes to foreground (after downloads complete)
  React.useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        getAttachemetnsList();
      }
    });
    return () => subscription.remove();
  }, [getAttachemetnsList]);

  const fetchImagesapi = async woId => {
    try {
      const attachments = await getAttachmentsByReferenceIdAndType(woId, notesTagsTypes.work_order);
      HandleAttachCount(attachments.length);

      // Show all attachments from DB (already synced and downloaded after login)
      setwolistImages({ success: true, data: attachments, reason: '' });
      setGalleryAttachments(attachments);
    } catch (error) {
      setwolistImages({ success: false, data: [], reason: 'Failed to load attachments' });
    }
  };

  const getAttachmentFromDbById = (attachmentId) => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM attachment WHERE id = ? LIMIT 1',
          [attachmentId],
          (_, results) => {
            if (results.rows.length > 0) {
              resolve(results.rows.item(0));
            } else {
              resolve(null);
            }
          },
          (_, error) => reject(error)
        );
      });
    });
  };

  const getAttachementsFromLocalDB = work_order_id => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        getAttachmentByWoId,
        // getAttachmentByWoId now has 6 placeholders — see its definition.
        [
          notesTagsTypes?.work_order, work_order_id,
          work_order_id, notesTagsTypes?.work_order,
          work_order_id, notesTagsTypes?.work_order,
        ],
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
                // The attachment's true home (independent of which link this screen
                // matched it through) — for display only, e.g. WoListImageScreen's
                // footer. Never use these for the delete-location gate; that must stay
                // on reference_type/reference_id above.
                home_reference_type: row.home_reference_type,
                home_reference_id: row.home_reference_id,
                technician_id: row.technician_id,
                // Videos must keep a playable path here: `file_path` is the
                // second source candidate VideoComponent reads, and a thumbnail
                // JPEG in this slot is what made playback fail from this screen.
                // Non-video thumbnails are unaffected — resolveImageSource reads
                // thumbnail_url, not file_path.
                file_path: isVideo(row.file_type)
                  ? row.path_url
                  : row.thumbnail_url || row.path_url, // Show thumbnail first
                path_url: row.path_url, // For SAS fetch in gallery (online)
                original_file_path: row.original_path_url, // Cached/downloaded file path (offline)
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
    // Deduplicate by id to ensure no duplicates make it to display (iOS-specific race condition fix)
    const deduped = Array.from(
      new Map((wolistImages.data || []).map(item => [
        String(item?.id ?? item?.attachment_id),
        item
      ])).values()
    );
    setGalleryAttachments(deduped);
  }
}, [wolistImages]);

  // Immediately reflect attachment edits (local or WebSocket-triggered) without
  // waiting for the flag+refetch cycle.
  React.useEffect(() => {
    const listener = EventRegister.addEventListener(
      'EventListener for Library add',
      (updated) => {
        if (!updated) return;
        const updatedId   = updated?.attachment_id ?? updated?.id;
        const updatedName = updated?.attachment_name ?? updated?.file_name ?? updated?.filename;
        if (!updatedId && !updatedName) return;
        setwolistImages(prev => {
          if (!prev?.data?.length) return prev;
          const idx = prev.data.findIndex(item => {
            const itemId   = item?.attachment_id ?? item?.id;
            const itemName = item?.attachment_name ?? item?.file_name ?? item?.filename;
            return (
              (updatedId   && itemId   && String(itemId)   === String(updatedId)) ||
              (updatedName && itemName && itemName          === updatedName)
            );
          });
          if (idx < 0) return prev;
          const newData = [...prev.data];
          const merged = { ...newData[idx], ...updated };
          newData[idx] = merged;
          return { ...prev, data: newData };
        });
      }
    );
    return () => EventRegister.removeEventListener(listener);
  }, []);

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

    // Check if URI is valid: either a local path or has SAS token
    const isLocalPath = currentItem?.original_file_path?.startsWith('/') || currentItem?.original_file_path?.startsWith('file://');
    const hasSasToken = currentItem?.original_file_path?.includes('?sv=');
    const hasValidUri = !!(currentItem?.original_file_path || currentItem?.original_path_url) && (hasSasToken || isLocalPath);

    if (!hasValidUri) {
      const pathUrl = currentItem?.path_url || currentItem?.file_path;
      const attachId = currentItem?.attachment_id || currentItem?.id;

      if (isConnected && pathUrl) {
        try {
          const sasUrl = await getAttachmentSasUrlByPathUrl(pathUrl, attachId);
          if (sasUrl) {
            currentItem = { ...currentItem, original_file_path: sasUrl, original_path_url: sasUrl, file_path: sasUrl };
          }
        } catch (err) {
          // Failed to fetch SAS URL
        }
      } else if (!isConnected) {
        // Offline - try to get cached SAS URL from DB
        try {
          const dbAttachment = await getAttachmentFromDbById(attachId);
          if (dbAttachment?.original_path_url?.includes('?sv=')) {
            currentItem = { ...currentItem, original_file_path: dbAttachment.original_path_url };
          }
        } catch (err) {
          // Error fetching from DB
        }
      } else {
        // Cannot fetch SAS - file not downloaded
      }
    }

    const fileType = currentItem?.file_type || currentItem?.attachment_type || '';

    const isMedia =
      isImage(fileType) ||
      fileType.startsWith('video/') ||
      fileType.startsWith('audio/');

    const isPdfFile = isPdf(fileType);

    if (isMedia) {
      // Update gallery attachments with the SAS-authenticated currentItem
      const updatedGalleryAttachments = [...galleryAttachments];
      updatedGalleryAttachments[idx] = currentItem;

      navigation.navigate('WoListImageScreen', {
        activeObject: currentItem,
        workOrderAttachments: updatedGalleryAttachments,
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

    // .eml/.msg have no native viewer, and the system browser only downloads
    // raw email content instead of rendering it — preview these in-app instead.
    if (isEmailFile(fileType, currentItem?.attachment_name || currentItem?.filename || currentItem?.file_name)) {
      openEmailPreview(navigation, currentItem, (reason) => showGlobalToast(getEmailPreviewErrorMessage(reason)));
      return;
    }

    // Anything left is neither media nor a pdf — only hand it to a viewer when
    // it's a recognized document/text type. An empty/unrecognized file_type (e.g.
    // an extension Android has no mime mapping for, like .bat) would otherwise
    // reach FileViewer.open()/the web viewer and silently fail to display.
    if (!isViewableDocument(fileType)) {
      showGlobalToast(Strings.UNSUPPORTED_FILE_TYPE_MSG);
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
    await FileViewer.open(fileToOpen).catch(() => showGlobalToast(Strings.UNSUPPORTED_FILE_TYPE_MSG));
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
  theme.iconSize.huge
);

// excelandText (the actual <Image>) renders at SIZE44 while the surrounding
// Pressable is sized to SIZE48 — the shadow must hug the image's own bounds,
// not the larger touch-target box, or it reads as oversized/offset.
const imageIconWidth = round(
  theme.iconSize.px44
);

const totalAttachments = wolistImages?.data?.length || 0;

const MIN_GAP = 4;
const MAX_GAP = 6;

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

dynamicGap = Math.min(Math.floor(dynamicGap), MAX_GAP);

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
    if (!it) return null;
    // getFileCategory returns the raw (possibly empty) file_type when it doesn't
    // recognize it — still render the row with the generic file icon rather than
    // hiding the attachment entirely.
    const fileType = getFileCategory(it?.file_type);
    if (!fileType) return null;
    // buildEditedImageSource cache-busts an in-place-edited ninepack file (same
    // path/filename before and after — see feedback_ninepack_filename_stability) so
    // Android's native image cache doesn't keep serving the pre-edit bitmap. The
    // 'EventListener for Library add' listener above already patches editTime into
    // wolistImages on edit — this is what actually uses it.
    const imageSource = buildEditedImageSource(resolveImageSource(it, fileType), it?.editTime);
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
        <View
          style={[
            { width: imageIconWidth, height: imageIconWidth },
            fileType === PICK_MEDIA.IMAGE && styles.imageShadow,
          ]}>
          <AttachmentImage
            source={imageSource}
            style={styles.excelandText(iconSize)}
            resizeMode={isSignature ? 'contain' : 'cover'}
            fadeDuration={0}
          />
        </View>
        {it?._loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="small" color="#ffffff" />
          </View>
        )}
        {/* Shows the background download that makes this attachment available
            offline. Renders nothing unless a download for it is in flight. */}
        <AttachmentDownloadBadge attachmentId={it?.id ?? it?.attachment_id} />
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
              <Icon name={Strings.UPARROW} size={theme.iconSize.sm} color={Colors.black2} style={Workorderstyles.imgLstIcon} />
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
          <Icon name={Strings.UPARROW} size={theme.iconSize.sm} color={Colors.black2} style={Workorderstyles.imgLstIcon} />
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
    height: scaleIconBox(theme.iconSize.px44),
    width: scaleIconBox(theme.iconSize.px44),
    borderRadius: 2,
    padding:2
  }),
  // White/near-white images are invisible against the card's white background
  // without a shadow — it must sit on the wrapper (not the Image) since the
  // Image's borderRadius would clip it.
  imageShadow: {
    backgroundColor: '#fff',
    borderRadius: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 2,
    elevation: 4,
  },
  pdfwordIcon: iconSize => ({
    height: scaleIconBox(theme.iconSize.huge),
    width: scaleIconBox(theme.iconSize.huge),
  }),
  ellipsisText: {
    fontSize: theme.fontSize.xl,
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

 