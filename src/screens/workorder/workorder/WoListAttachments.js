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
} from 'react-native';
import FileViewer from 'react-native-file-viewer';
import { IconSizes, increaseIconSize } from '../../../utils/Values';
import Workorderstyles from './WorkorderStyles';
import { notesTagsTypes, PDFCOMVIEW, PICK_MEDIA, Varaitions } from '../../../utils/constants';
import { useFontSize } from '../../../components/FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  getMediaOriginalImg,
  getWoOriginalImages,
  getWoThumbnails,
  originalWoDownLoadAttachments,
} from '../../../services/AuthService';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import { WoListImageScreen } from '../modals/wolistimagemodal/WoListImageScreen';
import db from '../../../sqlDatabase/SqliteMainDb';
import AttachmentDeleteModal from '../modals/wolistimagemodal/AttachmentDeleteModal';
import useIsConnected from '../../../components/atoms/useIsConnected';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { getFileCategory, isImage, isPdf } from './workOrderUtils/WorkOrderUtils';
import { isTablet } from 'react-native-device-info';

const WoListAttachments = ({ data, attachmentList, HandleAttachCount, navigation }) => {
  const { iconSize } = useFontSize();
  const isConnected = useIsConnected();

  const [wolistImages, setwolistImages] = React.useState([]);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [showAll, setShowAll] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [attachApi, setAttachApi] = React.useState([]);
  const [imageindex, setImageindex] = React.useState(0);
  const [galleryAttachments, setGalleryAttachments] = React.useState([]);
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});

  const ignoreFirstEvent = React.useRef(true);   // ⭐ FIX ADDED

  const getAttachemetnsList = React.useCallback(async () => {
    if (attachmentList) {
      setwolistImages({ success: true, data: attachmentList, reason: '' });
    } else if (!isConnected) {
      setwolistImages({ success: true, data: attachmentList, reason: '' });
    } else {
      if(data?.Technician?.work_order_id !== 0 && data?.Technician?.reference_type !==  notesTagsTypes.unapplied_time){
      fetchImagesapi(data.id);
      }
    }
  }, [attachmentList, data.id, isConnected]);

  React.useEffect(() => {
    getAttachemetnsList();
  }, [attachmentList, getAttachemetnsList]);

  const fetchImagesapi = async woId => {
    try {
      const Woattachments = await getWoThumbnails(woId);
      setwolistImages(Woattachments);
      try {
        const originalImagesOfWo = await getWoOriginalImages(woId);
        let updatedAttachments;
        if (galleryAttachments?.length > 0) {
          updatedAttachments = galleryAttachments.data.map(attachment => {
            const originalImage = originalImagesOfWo.data.find(
              img => img.attachment_id === attachment.attachment_id,
            );
            return originalImage
              ? {
                  ...attachment,
                  content: originalImage.content,
                  work_order_id: Number(woId),
                }
              : attachment;
          });
        } else {
          updatedAttachments = Woattachments?.data?.map(attachment => {
            const originalImage = originalImagesOfWo.data.find(
              img => img.attachment_id === attachment.attachment_id,
            );
            return originalImage
              ? {
                  ...attachment,
                  content: originalImage.content,
                  work_order_id: Number(woId),
                }
              : attachment;
          });
        }
        originalWoDownLoadAttachments(updatedAttachments, woId);
      } catch (bgError) {}
    } catch (error) {}
  };

  const getAttachementsFromLocalDB = work_order_id => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM attachment WHERE work_order_id = ?',
          [work_order_id],
          (_, results) => {
            const attachments = [];
            for (let i = 0; i < results.rows.length; i++) {
              attachments.push({
                attachment_name: results.rows.item(i).file_name,
                attachment_type: results.rows.item(i).file_type,
                company_id: results.rows.item(i).sponsor_id,
                customer_id: results.rows.item(i).customer_id,
                equipment_id: results.rows.item(i).equipment_id,
                file_type: results.rows.item(i).file_type,
                id: results.rows.item(i).id,
                reference_type: results.rows.item(i).reference_type,
                reference_id: results.rows.item(i).reference_id,
                technician_id: results.rows.item(i).technician_id,
                file_path: results.rows.item(i).path_url,
                original_file_path: results.rows.item(i).original_path_url,
                workorder_id: results.rows.item(i).work_order_id,
                workorder_step_id: results.rows.item(i).workorder_step_id,
                workorder_workflow_id:
                  results.rows.item(i).workorder_workflow_id,
                created_date: results.rows.item(i).created_date,
              });
            }
            setGalleryAttachments(attachments);
            resolve(attachments || []);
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

  // ⭐ ADD THIS NEW FUNCTION — Reliable index resolver
const getIndexFromMaster = (attachment) => {
  return galleryAttachments.findIndex(a => 
    a?.id?.toString() === attachment?.id?.toString() ||
    a?.attachment_id?.toString() === attachment?.attachment_id?.toString()
  );
};


const showPdfFun = async (AttachObj, realIndex) => {
  const workOrderId = AttachObj?.work_order_id || AttachObj?.workorder_id || '';
  const attachmentsFromDB = await getAttachmentsWithTimeout(workOrderId);

let idx = realIndex;   // always trust clicked index

if (idx == null || idx < 0) {
  idx = getIndexFromMaster(AttachObj); // fallback only if necessary
}
  if (idx < 0) idx = 0;
    if (attachmentsFromDB.length === 0) {
      try {
        const originalResponse = await getMediaOriginalImg(
          AttachObj?.attachment_id || AttachObj?.id,
        );
        const { content, ...rest } = originalResponse?.data || {};
        const transformedObject = { ...rest, thumbnail: content };
        setAttachApi(transformedObject);
        // ⭐ ALWAYS use correct index
        setImageindex(idx);
        navigation.navigate("WoListImageScreen", {
          activeObject: AttachObj || WoImage || attachApi,
          workOrderAttachments: galleryAttachments,
          Index: idx,                         // calculated index
          handleImageIndex: handleImageIndex,
          HandleAttachmentDeleteModal: HandleAttachmentDeleteModal,
          AttachmentCloseModal: AttachmentCloseModal,
          deleteModal: deleteModal,
          attachmentItem: attachmentItem,
          deleteAttachment: removeAttachment,
          TotalAttachmentsFilter: name =>
            removeAttachment(name, { updateIndex: false }),
          screenName: "WorkOrderList",
        });
      } catch (error) { }
      return;
    }

  const image = isImage(AttachObj?.file_type);
  const video = AttachObj?.file_type?.startsWith('video/');
  const audio = AttachObj?.file_type?.startsWith('audio/');
  const pdf = isPdf(AttachObj?.file_type || AttachObj?.attachment_type);

    if (image || video || audio) {
      // ⭐ ALWAYS use correct index
      SetWoImage(attachmentsFromDB[idx] || AttachObj);
      setImageindex(idx);
      navigation.navigate("WoListImageScreen", {
        activeObject: AttachObj || WoImage || attachApi,
        workOrderAttachments: galleryAttachments,   // ← must be UPDATED LIST,   // ← must be UPDATED LIST
        Index: idx,                         // calculated index
        handleImageIndex: handleImageIndex,
        HandleAttachmentDeleteModal: HandleAttachmentDeleteModal,
        AttachmentCloseModal: AttachmentCloseModal,
        deleteModal: deleteModal,
        attachmentItem: attachmentItem,
        deleteAttachment: removeAttachment,
        TotalAttachmentsFilter: name =>
          removeAttachment(name, { updateIndex: false }),
        screenName: "WorkOrderList",
          specificStepItem:attachmentItem.reference_id
      });
      return;
    }

    if (pdf) {
      SubNavigation({
        to: PDFCOMVIEW,
        navigation: navigation,
        params: {
          fileName: AttachObj?.attachment_name || attachmentsFromDB[idx]?.attachment_name,
          filePath: AttachObj?.original_file_path || attachmentsFromDB[idx]?.original_file_path,
          workorder: data?.id,
          action: 'view',
        },
      });
      return;
    }

  FileViewer.open(
    AttachObj.original_file_path ||
      attachmentsFromDB[idx]?.original_file_path,
  ).catch(() => {});
};


  // ⭐ FIX: IGNORE FIRST PAGE EVENT ONLY
 const handleImageIndex = activeIndex => {
  setImageindex(activeIndex);
  const nextValidIndex = galleryAttachments.findIndex((item, index) =>
    index >= activeIndex &&
    (item.file_type?.startsWith('image/') ||
     item.file_type?.startsWith('video/') ||
     item.file_type?.startsWith('audio/'))
  );
  if (nextValidIndex !== -1) {
    SetWoImage(galleryAttachments[nextValidIndex]);
  }
};

  React.useEffect(() => {
    if (ImageModalVisible) {
      ignoreFirstEvent.current = true;   // ⭐ Reset when modal opens
    }
  }, [ImageModalVisible]);

  const HandleAttachmentDeleteModal = item => {
    setDeleteModal(true);
    setAttachmentItem(item);
  };

  const AttachmentCloseModal = () => setDeleteModal(false);

// --- only showing the updated removeAttachment() ---

const removeAttachment = (attachName, { updateIndex = false } = {}) => {
  if (!attachName) return;

  const normalizedId = attachName.toString();

  const currentIndex = wolistImages?.data?.findIndex(
    item =>
      item?.attachment_name?.toString() === normalizedId ||
      item?.filename?.toString() === normalizedId
  );

  const filteredAttachments = (wolistImages?.data || []).filter(
    item =>
      !(
        item?.attachment_name?.toString() === normalizedId ||
        item?.filename?.toString() === normalizedId
      )
  );

  // Update parent state
  setGalleryAttachments(filteredAttachments);
  HandleAttachCount(filteredAttachments.length);
  setwolistImages({ ...wolistImages, data: filteredAttachments });

  // If no attachments -> close viewer
  if (filteredAttachments.length === 0) {
    navigation.goBack();
    return;
  }

  // Move to previous index
  const newIndex = currentIndex > 0 ? currentIndex - 1 : 0;

  // ⭐ THE REAL FIX ⭐
  // Re-open viewer with UPDATED params
  navigation.navigate("WoListImageScreen", {
    activeObject: filteredAttachments[newIndex],
    workOrderAttachments: [...filteredAttachments],
    Index: newIndex,
    handleImageIndex,
    HandleAttachmentDeleteModal,
    AttachmentCloseModal,
    deleteAttachment: removeAttachment,
    deleteModal: false,
    attachmentItem: {},
    TotalAttachmentsFilter: name =>
      removeAttachment(name, { updateIndex: false }),
    screenName: "WorkOrderList",
    refreshKey: Date.now() // force rerender in viewer
  });

  if (updateIndex) {
    setTimeout(() => setImageModalVisible(false), 80);
  }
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
const totalAvailableWidth = round(
  screenWidth - containerPadding * 2 - ANDROID_SAFE_MARGIN
);

const baseIconWidth = round(
  increaseIconSize(IconSizes.SIZE48, iconSize)
);

// 🔢 attachments
const totalAttachments = wolistImages?.data?.length || 0;

// 🧮 spacing rules
const MIN_GAP = 6;

// ✅ STEP 1: optimistic fit (NO gap clamp)
let maxFit = Math.floor(totalAvailableWidth / baseIconWidth);
maxFit = Math.max(1, maxFit);

// ✅ STEP 2: compute real gap
let usedWidth = maxFit * baseIconWidth;
let dynamicGap = (totalAvailableWidth - usedWidth) / (maxFit + 1);

// ✅ STEP 3: enforce minimum gap safely
if (dynamicGap < MIN_GAP) {
  maxFit = Math.max(1, maxFit - 1);
  usedWidth = maxFit * baseIconWidth;
  dynamicGap = (totalAvailableWidth - usedWidth) / (maxFit + 1);
}

// ✅ STEP 4: final rounding
dynamicGap = Math.floor(dynamicGap);

// 🧩 layout results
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

  const fileTypeMapping = {
    [PICK_MEDIA.IMAGE]: styles.pdfwordIcon,
    [PICK_MEDIA.SIGNATURE]: styles.pdfwordIcon,
    [PICK_MEDIA.ONLYPNG]: styles.pdfwordIcon,
    [PICK_MEDIA.PDF]: require('../../../assets/Images/pdfimg.jpg'),
    [PICK_MEDIA.MSWORD]: require('../../../assets/Images/word.png'),
    [PICK_MEDIA.EXCEL]: require('../../../assets/Images/excel.png'),
    [PICK_MEDIA.VIDEO]: require('../../../assets/Images/videoimage.png'),
    [PICK_MEDIA.AUDIO]: require('../../../assets/Images/audio.png'),
    [PICK_MEDIA.TEXT]: require('../../../assets/Images/Notes.png'),
  };

  const renderAttachment = (it, index, globalIndex,rowItems) => {
    const fileType = getFileCategory(it?.file_type);
    if (!fileType) return null;
 
    return (
      <Pressable
        key={it?.id || index}
        onPress={() => {
          const realIndex = globalIndex + index;
          showPdfFun(it, realIndex);
        }}
        onLongPress={() => HandleAttachmentDeleteModal(it)}
        delayLongPress={300}
        style={{ width: baseIconWidth, height: baseIconWidth,marginRight: index === rowItems.length - 1 ? 0 : dynamicGap,}}>
        <Image
          source={
            (fileType === PICK_MEDIA.IMAGE)
              ? (
                it?.thumbnail_content
                  ? { uri: `data:${it?.file_type};base64,${it?.thumbnail_content}` }
                  : { uri: `file://${it?.file_path}` }
              )
              : fileTypeMapping[fileType]
          }
          style={styles.excelandText(iconSize)}
          resizeMode="cover"
        />
      </Pressable>
    );
  };
 
  return (
    <View>
      <View
        style={[
          styles.rowFirst,
          {marginLeft:orientation === Varaitions.LANDSCAPE ? 2 : 8}
        ]}>
        {firstRow?.length > 0 && firstRow?.map((it, index) => renderAttachment(it, index, 0, firstRow) // passing ARRAY instead of LENGTH
)}
        {remainingAttachments?.length > 0 && !showAll && (
          <Pressable
            onPress={() => setShowAll(true)}
            style={[
              Workorderstyles.newdotView,
              { width: baseIconWidth, height: baseIconWidth },
            ]}
            hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
            <Text style={styles.ellipsisText}>...</Text>
          </Pressable>
        )}
      </View>
 
      {showAll &&
        Array.from({ length: numRows }).map((_, rowIndex) => {
          const rowItems = remainingAttachments?.slice(
            rowIndex * imagesPerRow,
            rowIndex * imagesPerRow + imagesPerRow,
          );
          const isLastRow = rowIndex === numRows - 1;
          const globalIndex = firstRow.length + rowIndex * imagesPerRow;
 
          return (
            <View
              key={rowIndex}
              style={[
                styles.rowWrap,
                {marginLeft:orientation === Varaitions.LANDSCAPE ? 2 : 8}
              ]}>
              {rowItems.map((it, index) =>
                renderAttachment(it, index, globalIndex, rowItems) // passing ARRAY instead of LENGTH
              )}
              {isLastRow && (
                <Pressable
                  onPress={() => setShowAll(false)}
                  style={[
                    Workorderstyles.newView,
                    { width: baseIconWidth, height: baseIconWidth },
                  ]}>
                  <Icon
                    name={Strings.UPARROW}
                    size={20}
                    color={Colors.black2}
                    style={Workorderstyles.imgLstIcon}
                  />
                </Pressable>
              )}
            </View>
          );
        })}
 
 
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
});
