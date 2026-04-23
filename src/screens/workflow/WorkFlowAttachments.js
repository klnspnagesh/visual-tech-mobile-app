import React, {useEffect, useState} from 'react';
import {
  View,
  Pressable,
  Image,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  IconNames,
  IconSizes,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import { WoListImageScreen } from '../workorder/modals/wolistimagemodal/WoListImageScreen';
import { useFontSize } from '../../components/FontSizeContext';
import AttachmentDeleteModal from '../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { OriginalandCompressedModal } from '../workorder/modals/wolistimagemodal/OriginalandCompressedModal';
import { SubNavigation } from '../../navigation/SubNavigation';
import { PDFCOMVIEW, Varaitions } from '../../utils/constants';
import { HandleModeChange } from '../../utils/OrientationChange';
import { isTablet } from 'react-native-device-info';
import { isDoc, isText } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import FileViewer from 'react-native-file-viewer';

const WorkFlowAttachments = ({
  media,
  data,
  route,
  deleteAttachment,
  showwoListModal,
  showWoListFun,
  activeAttachment,
  setShowWoListModal,
  navigation,
  sono,
}) => {
  const { iconSize } = useFontSize();
  const CustNo = route.params.custNo;

  const [galleryAttachments, setGalleryAttachments] = useState([]);
  const [imageViewExpanded, setImageViewExpanded] = useState(false);
  const [ImageModalVisible, setImageModalVisible] = useState(false);
  const [imageindex, setImageindex] = useState(0);
  const [WoImage, SetWoImage] = useState('');
  const [deleteModal, setDeleteModal] = useState(false);
  const [attachmentItem, setAttachmentItem] = useState({});
  const [
    OriginalAndCompressedModalVisible,
    setOriginalAndCompressedModalVisible,
  ] = useState(false);

  /* ===============================
     LOAD ATTACHMENTS (UNCHANGED)
     =============================== */
  const getAttachemetsList = React.useCallback(() => {
    if (media) {
      setGalleryAttachments({ success: true, data: media, reason: '' });
    }
  }, [media]);

  const isWfModalOpen = showwoListModal || ImageModalVisible;

  useEffect(() => {
    if (
      activeAttachment !== undefined &&
      typeof setShowWoListModal === 'function'
    ) {
      if (media && media.length > activeAttachment) {
        handleImageIndex(activeAttachment || 0);
      } else {
        setShowWoListModal(false);
      }
    }
    getAttachemetsList();
  }, [activeAttachment, media, getAttachemetsList]);

  /* =====================================================
     ✅ DYNAMIC WIDTH LOGIC (SAME AS WoListAttachments)
     ===================================================== */
  const orientation = HandleModeChange();
  const { width: fullWidth, height: fullHeight } = useWindowDimensions();

  const isLandscape = orientation === Varaitions.LANDSCAPE;
  const isIphone = Platform.OS === 'ios' && !isTablet();

  const IPHONE_LANDSCAPE_SAFE_AREA = (44 * 2);

  const rawWidth = isLandscape
    ? Math.max(fullWidth , fullHeight) - 55 
    : Math.min(fullWidth , fullHeight) - 30;

  const screenWidth =
    isIphone && isLandscape
      ? rawWidth - IPHONE_LANDSCAPE_SAFE_AREA 
      : rawWidth;

  const containerPadding = 8;
  const totalAvailableWidth = screenWidth - containerPadding * 2;

 const ICON_SIZE = increaseIconSize(IconSizes.SIZE44, iconSize);
const ITEM_MARGIN = 2; // 4 left + 4 right

const baseItemWidth = ICON_SIZE + ITEM_MARGIN;

 let imagesPerRow = Math.floor(totalAvailableWidth / baseItemWidth);
if (imagesPerRow < 1) imagesPerRow = 1;
  /* ===================================================== */

  const rowsCollapsed = 1;
  const visibleCount = imagesPerRow * rowsCollapsed;

  const totalAttachments = galleryAttachments?.data?.length || 0;
  const hasRemaining = totalAttachments > visibleCount;

  let firstRowCount;
  let firstRow;
  let remainingAttachments;

  if (!imageViewExpanded) {
    firstRowCount = hasRemaining ? visibleCount - 1 : visibleCount;
    firstRow = galleryAttachments?.data?.slice(0, firstRowCount);
    remainingAttachments = galleryAttachments?.data?.slice(firstRowCount);
  } else {
    firstRowCount = imagesPerRow;
    firstRow = galleryAttachments?.data?.slice(0, firstRowCount);
    remainingAttachments = galleryAttachments?.data?.slice(firstRowCount);
  }

  const numRows = Math.ceil((remainingAttachments?.length || 0) / imagesPerRow);

  /* ===============================
     HELPERS (UNCHANGED)
     =============================== */
  const showPdfFun = async dataObj => {
    if (dataObj?.file_type?.includes('application/pdf')) {
      const fileName = dataObj?.attachment_name || dataObj?.filename || '';
      SubNavigation({
        to: PDFCOMVIEW,
        navigation,
        params: {
          fileName: fileName,
          filePath: dataObj?.original_file_path,
          workorder: sono,
          action: 'view',
        },
      });
    }
  };

  const NavigateToImage = (it, index) => {
    if (it?.file_type?.startsWith('application/')) {
      closeModal();
      showPdfFun(it);
      return;
    }
    else if (isText(it?.file_type) || isDoc(it?.file_type)) {
          FileViewer.open(it?.path_url || it?.file_path)
            .then(() => { })
            .catch(error => { });
        }
        else{
           SetWoImage(it);
    setImageindex(index);
      navigation.navigate("WoListImageScreen", {
        activeObject: it,
        workOrderAttachments: galleryAttachments?.data,
        Index: index,                         
        handleImageIndex: handleImageIndex,
        // HandleAttachmentDeleteModal: HandleAttachmentDeleteModal,
        // AttachmentCloseModal: AttachmentCloseModal,
        deleteAttachment: deleteAttachment,
        TotalAttachmentsFilter: name =>
          removeAttachment(name, { updateIndex: false }),
        screenName: "WorkOrderList",
        specificStepItem: attachmentItem.reference_id,
        customerNum: { CustNo },
        handleImage: { isWfModalOpen },
        ImageModal: { closeModal },
        FromLibrary : true
      });
        }
   

    // showwoListModal ? showWoListFun(true) : setShowWoListModal(true);
  };

  const closeModal = () => {
    showwoListModal ? showWoListFun(false) : setShowWoListModal(false);
  };

  const handleImageIndex = activeIndex => {
    const list = galleryAttachments?.data;
    if (list && list[activeIndex]) {
      if (list[activeIndex]?.file_type?.includes('application')) {
        setShowWoListModal(false);
      } else {
        setImageindex(activeIndex);
        SetWoImage(list[activeIndex]);
      }
    } else {
      setShowWoListModal(false);
    }
  };

  const HandleAttachmentDeleteModal = item => {
    setDeleteModal(true);
    setAttachmentItem(item);
  };

  const AttachmentCloseModal = () => setDeleteModal(false);

  const removeAttachment = (attachName, { updateIndex = false } = {}) => {
    if (!attachName) return;

    const normalizedId = attachName.toString();
    const currentIndex = galleryAttachments?.data?.findIndex(
      item =>
        String(item?.attachment_name ?? item?.file_name ?? item?.filename) === normalizedId
    );

    const updatedAttachments = (galleryAttachments?.data || []).filter(
      item =>
        !(
          String(item?.attachment_name ?? item?.file_name ?? item?.filename) === normalizedId
        ),
    );

    if (currentIndex !== -1) {
      const isLast = currentIndex === galleryAttachments.data.length - 1;
      handleImageIndex(isLast ? 0 : currentIndex + 1);
    }

    setGalleryAttachments({ ...galleryAttachments, data: updatedAttachments });

    if (updateIndex || updatedAttachments.length === 0) {
      setTimeout(() => setImageModalVisible(false), 100);
    }
  };

  const isSignatureAttachment = item =>
    item?.file_type === 'Signature' ||
    (item?.filename ?? item?.attachment_name ?? '')
      .toLowerCase()
      .includes('signature');

  const getImageSource = thumbnail => {
    if (thumbnail?.includes('application/pdf'))
      return require('../../assets/Images/pdfimg.jpg');
    if (thumbnail?.includes('application/msword'))
      return require('../../assets/Images/word.png');
    if (thumbnail?.includes('application/vnd.ms-excel'))
      return require('../../assets/Images/excel.png');
    if (thumbnail === 'video' || thumbnail?.includes('video/'))
      return require('../../assets/Images/videoimage.png');
    if (thumbnail?.includes('audio/'))
      return require('../../assets/Images/audio.png');
    if (thumbnail?.includes('text/'))
      return require('../../assets/Images/Notes.png');

    return thumbnail?.includes('storage')
      ? { uri: `file://${thumbnail}` }
      : { uri: thumbnail };
  };


  const handleImageExpand = () => {
  setImageViewExpanded(true);
};

const handleCloseImageModal = () => {
  setOriginalAndCompressedModalVisible(false);
};
  /* ===============================
     RENDER
     =============================== */
  return (
    <View style={styles.flexContainer}>
      {/* FIRST ROW */}
      <View style={styles.rowFirst}>
        {firstRow?.map((it, index) => (
          <Pressable
            key={parseInt(it?.attachment_name) || index}
            onPress={() => NavigateToImage(it, index)}
            onLongPress={() => HandleAttachmentDeleteModal(it)}>
            <Image
              source={getImageSource(it?.thumbnail)}
              style={styles.imgStyle(iconSize)}
              resizeMode={isSignatureAttachment(it) ? 'contain' : 'stretch'}
            />
          </Pressable>
        ))}

        {!imageViewExpanded && hasRemaining && (
          <Pressable  style={{width:45}}
          onPress={handleImageExpand}>
            <Image
              source={require('../../assets/Images/elipsehorizontal.png')}
              style={Workorderstyles.imgthreedots(iconSize)}
            />
          </Pressable>
        )}
      </View>

      {/* EXPANDED ROWS */}
      {imageViewExpanded &&
        Array.from({ length: numRows }).map((_, rowIndex) => {
          const start = rowIndex * imagesPerRow;
          const rowItems =
            remainingAttachments?.slice(
              start,
              start + imagesPerRow,
            ) || [];

          const isLastRow = rowIndex === numRows - 1;

          return (
            <View key={rowIndex} style={styles.rowWrap}>
              {rowItems.map((it, index) => (
                <Pressable
                  key={parseInt(it?.attachment_name) || index}
                  onPress={() =>
                    NavigateToImage(it, firstRowCount + start + index)
                  }
                  onLongPress={() => HandleAttachmentDeleteModal(it)}>
                  <Image
                    source={getImageSource(it?.thumbnail)}
                    style={styles.imgStyle(iconSize)}
                    resizeMode={isSignatureAttachment(it) ? 'contain' : 'stretch'}
                  />
                </Pressable>
              ))}

              {isLastRow && (
                <Pressable onPress={() => setImageViewExpanded(false)}>
                  <Icon
                    name={IconNames.CHEVRONUPOUTLINE}
                    size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                    color={Colors.black2}
                    style={Workorderstyles.imgLstIcon}
                  />
                </Pressable>
              )}
            </View>
          );
        })}

      {/* MODALS */}
      {isWfModalOpen && (
        <WoListImageModal
          ImageModal={closeModal}
          handleImage={isWfModalOpen}
          activeObject={WoImage}
          customerNum={CustNo}
          workOrderAttachments={galleryAttachments?.data}
          SetActiveObject={SetWoImage}
          Index={imageindex}
          handleImageIndex={handleImageIndex}
          HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
          AttachmentCloseModal={AttachmentCloseModal}
          deleteModal={deleteModal}
          attachmentItem={attachmentItem}
          TotalAttachmentsFilter={name =>
            removeAttachment(name, { updateIndex: false })
          }
          deleteAttachment={deleteAttachment}
        />
      )}
      {deleteModal && (
        <AttachmentDeleteModal
          AttachmentCloseModal={AttachmentCloseModal}
          deleteModal={deleteModal}
          attachmentItem={attachmentItem}
          TotalAttachmentsFilter={name =>
            removeAttachment(name, { updateIndex: true })
          }
          deleteAttachment={deleteAttachment}
          FromLibrary = {true}
        />
      )}

      {OriginalAndCompressedModalVisible && (
        <OriginalandCompressedModal
          ImageModal={handleCloseImageModal}
          handleImage={OriginalAndCompressedModalVisible}
          activeObject={WoImage}
          customerNum={CustNo}
          workOrderAttachments={media}
          SetActiveObject={SetWoImage}
          handleImageIndex={handleImageIndex}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flexContainer: {
    flex: 1,
  },

  /* FIRST ROW — NO WRAP */
  rowFirst: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    marginBottom: 3,
  },

  /* EXPANDED ROWS — WRAP */
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginBottom: 3,
  },

  imgStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE44, iconSize),
    width: increaseIconSize(IconSizes.SIZE44, iconSize),
    margin: 2,
    borderRadius: 3,
  }),
});

export default React.memo(WorkFlowAttachments);
