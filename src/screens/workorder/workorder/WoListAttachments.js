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
} from 'react-native';
import FileViewer from 'react-native-file-viewer';
import { IconSizes, increaseIconSize } from '../../../utils/Values';
import Workorderstyles from './WorkorderStyles';
import { notesTagsTypes, PDFCOMVIEW, PICK_MEDIA, tableName, Varaitions } from '../../../utils/constants';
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
import insertOrReplaceBulkObjects from '../../../sqlDatabase/DownloadWoData';
import { getAttachmentByWoId, insertAttachmentLink } from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { fileTypeMapping, getThumbnailSource, resolveImageSource } from '../../../components/molecules/AttachmentUtils';
import { getAttachmentSasUrlByPathUrl } from '../../../services/AttachServices';
import { useAssignmentTechnicians } from '../../workorderdetails/WorkorderContainer/AssignSectionData/useAssignSplitData';

const WoListAttachments = ({assignId, attachmentList, HandleAttachCount, navigation }) => {
  const { iconSize } = useFontSize();
  const isConnected = useIsConnected();
  const [wolistImages, setwolistImages] = React.useState([]);
  const [showAll, setShowAll] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [attachApi, setAttachApi] = React.useState([]);
  const [imageindex, setImageindex] = React.useState(0);
  const [galleryAttachments, setGalleryAttachments] = React.useState([]);
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});
  const [isItLongPress, setisItLongPress] = React.useState(false);
  const TechData = useAssignmentTechnicians(assignId);
      

  const hadAttachmentsFromParams = React.useRef(false);
 
 
  const getAttachemetnsList = React.useCallback(async() => {
    if (attachmentList.length > 0) {
      hadAttachmentsFromParams.current = true;
      setwolistImages({ success: true, data: attachmentList, reason: '' });
    } else if (!isConnected) {
      // Offline
      const workOrderId = TechData[0]?.work_order_id;
      if (workOrderId && workOrderId !== 0 && TechData[0]?.reference_type !== notesTagsTypes.unapplied_time) {
        const localAttachments = await getAttachementsFromLocalDB(workOrderId);
        setwolistImages({ success: true, data: localAttachments, reason: '' });
      }
    } else if (hadAttachmentsFromParams.current) {
      // Previously loaded from params but list is now empty — preserve existing state
    } else {
      if(TechData[0]?.work_order_id !== 0 && TechData[0]?.reference_type !==  notesTagsTypes.unapplied_time){
      InteractionManager.runAfterInteractions(() => {
        fetchImagesapi(TechData[0]?.work_order_id);
      });
      }
    }
  }, [attachmentList, assignId, isConnected, TechData]);
 

  React.useEffect(() => {
    getAttachemetnsList();
  }, [attachmentList, getAttachemetnsList]);

  const fetchImagesapi = async woId => {
    try {
      const Woattachments = await getWoThumbnails(woId);
      try {
        const originalImagesOfWo = await getWoOriginalImages(woId);
        const WoAttachmentLinks = await getWoAttachmentLinks(woId);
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
            HandleAttachCount(Woattachments?.data?.length);
            return originalImage
              ? {
                ...attachment,
                content: originalImage.content,
                work_order_id: Number(woId),
              }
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
      } catch (bgError) { }
    } catch (error) { }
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

            // Step 1: collect rows + prepare promises
            for (let i = 0; i < results.rows.length; i++) {
              const row = results.rows.item(i);
              rows.push(row);

              if (isVideo(row.file_type)) {
                promises.push(
                  getAttachmentSasUrlByPathUrl(row.path_url, row.id)
                );
              } else {
                promises.push(Promise.resolve(null));
              }
            }

            // Step 2: resolve all in parallel
            const sasUrls = await Promise.all(promises);

            // Step 3: build final attachments
            const attachments = rows.map((row, index) => {
              const sasUrl = sasUrls[index];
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
                original_file_path: isVideoFile
                  ? sasUrl
                  : row.original_path_url,
                workorder_id: row.work_order_id,
                workorder_step_id: row.workorder_step_id,
                workorder_workflow_id: row.workorder_workflow_id,
                created_date: row.created_date,
              };
            });

            // ❗ optional: filter invalid videos
            const validAttachments = attachments.filter(item => {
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
    const workOrderId =
      attachObj?.work_order_id || attachObj?.workorder_id || '';
    const attachmentsFromDB = await getAttachmentsWithTimeout(workOrderId);
    let idx = realIndex ?? getIndexFromMaster(attachObj);
    if (idx < 0) idx = 0;

    let currentItem = attachmentsFromDB?.[idx] || attachObj;


    if (!attachmentsFromDB?.length) {
      try {
        const res = await getMediaOriginalImg(
          attachObj?.attachment_id || attachObj?.id,
        );

        const { content, ...rest } = res?.data || {};
        currentItem = { ...rest, thumbnail: content };

        setAttachApi(currentItem);
      } catch (e) {
        console.error('original fetch failed:', e);
      }
    }


    const fileType =
      currentItem?.file_type || currentItem?.attachment_type || '';

    const isMedia =
      isImage(fileType) ||
      fileType.startsWith('video/') ||
      fileType.startsWith('audio/');

    const isPdfFile = isPdf(fileType);

    if (isMedia) {
      SetWoImage(currentItem);
      setImageindex(idx);
      navigation.navigate('WoListImageScreen', {
        activeObject: currentItem,
        workOrderAttachments: galleryAttachments,
        Index: idx,
        handleImageIndex,
        // HandleAttachmentDeleteModal,
        // AttachmentCloseModal,
        // deleteModal,
        // attachmentItem,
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
          fileName: attachObj?.attachment_name || attachObj?.filename || attachmentsFromDB?.[idx]?.filename,
          filePath: attachObj?.original_file_path || attachmentsFromDB?.[idx]?.original_file_path ||  attachObj?.original_path_url,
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

  setGalleryAttachments(filteredAttachments);
  HandleAttachCount(filteredAttachments.length);
  setwolistImages({ ...wolistImages, data: filteredAttachments });

  if (filteredAttachments.length === 0) {
    // navigation.goBack();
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


  const renderAttachment = (it, index, globalIndex,rowItems) => {
    const fileType = getFileCategory(it?.file_type);
    if (!fileType) return null;
      const imageSource = resolveImageSource(it, fileType);

        //  const isPdf = fileType === PICK_MEDIA.PDF;
        //  const imageSource = isPdf
        //    ? fileTypeMapping[fileType]
        //    : getThumbnailSource(it, fileType);
    return (
      <Pressable
        key={it?.id || index}
        onPress={() => {
          const realIndex = globalIndex + index;
          // showPdfFun(it, realIndex);
            setTimeout(async () => {
    await showPdfFun(it, realIndex);
  }, 0);
        }}
        onLongPress={() => HandleAttachmentDeleteModal(it,true)}
        delayLongPress={300}
        style={{ width: baseIconWidth, height: baseIconWidth,marginRight: index === rowItems.length - 1 ? 0 : dynamicGap,}}>
        <Image
          source={
             imageSource
            // (fileType === PICK_MEDIA.IMAGE)
            //   ? (
            //     it?.thumbnail_content
            //       ? { uri: `data:${it?.file_type};base64,${it?.thumbnail_content}` }
            //       : { uri: `file://${it?.file_path}` }
            //   )
            //   : fileTypeMapping[fileType]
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
        {firstRow?.length > 0 && firstRow?.map((it, index) => renderAttachment(it, index, 0, firstRow) )}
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
        <View key={rowIndex} style={[styles.rowWrap, { marginLeft: containerPadding }]}>
          {rowItems.map((it, index) =>
            renderAttachment(it, index, globalIndex, rowItems)
          )}
 
          {/* Up arrow appended at end of last row, only if space exists */}
          {isLastRow && rowItems.length < imagesPerRow && (
            <Pressable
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
    {remainingAttachments?.length % imagesPerRow === 0 && (
      <View style={[styles.rowWrap, { marginLeft: containerPadding }]}>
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

 