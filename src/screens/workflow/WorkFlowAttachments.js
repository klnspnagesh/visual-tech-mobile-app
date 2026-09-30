import React, {useEffect, useState} from 'react';
import {
  View,
  Pressable,
  Image,
  StyleSheet,
} from 'react-native';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {theme} from '../../theme';
import {
  IconNames,
  scaleIconBox,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import { WoListImageScreen } from '../workorder/modals/wolistimagemodal/WoListImageScreen';
import { useFontSize } from '../../components/FontSizeContext';
import AttachmentDeleteModal from '../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { SubNavigation } from '../../navigation/SubNavigation';
import { PDFCOMVIEW, PICK_MEDIA } from '../../utils/constants';
import { getFileCategory, isAudio, isImage, isInAppPreviewFile, isVideo, isViewableDocument } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import FileViewer from 'react-native-file-viewer';
import { resolveImageSource, buildEditedImageSource, AttachmentImage, getFilePreviewErrorMessage, openFilePreview } from '../../components/molecules/AttachmentUtils';
import Strings from '../../utils/Strings';
import { showGlobalToast } from '../../utils/GlobalToast';
import { workflows_test_ids } from '../../utils/AutomationTestId';
import { getRolePermission } from '../../utils/rolePermissions';
import { gateStepAction } from './components/utils/CompletionUtils/wfCompleteEvaluation';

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
  specificStep,
  assignmentId,
}) => {
  const { iconSize } = useFontSize();
  const CustNo = route.params.custNo;
  const canViewWorkflowAttachments = getRolePermission('workOrders.details.tabs.workflows.attachments.view');
  const canDeleteWorkflowAttachments = getRolePermission('workOrders.details.tabs.workflows.attachments.delete');

  const [galleryAttachments, setGalleryAttachments] = useState([]);
  const [imageViewExpanded, setImageViewExpanded] = useState(false);
  const [ImageModalVisible, setImageModalVisible] = useState(false);
  const [imageindex, setImageindex] = useState(0);
  const [WoImage, SetWoImage] = useState('');
  const [deleteModal, setDeleteModal] = useState(false);
  const [attachmentItem, setAttachmentItem] = useState({});
  const [containerWidth, setContainerWidth] = useState(0);

  /* ===============================
     LOAD ATTACHMENTS (FILTER SIGNATURES)
     =============================== */
  const getAttachemetsList = React.useCallback(() => {
    if (media) {
      // Filter out signature attachments (file_type === 'signature')
      const filteredMedia = media.filter(
        item => item?.file_type?.toLowerCase() !== 'signature'
      );
      setGalleryAttachments({ success: true, data: filteredMedia, reason: '' });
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
     ✅ DYNAMIC WIDTH LOGIC — measured from actual container
     ===================================================== */
  const ICON_SIZE = theme.iconSize.px44;
  const ITEM_MARGIN = 8;
  const baseItemWidth = ICON_SIZE + ITEM_MARGIN;

  let imagesPerRow = containerWidth > 0
    ? Math.floor(containerWidth / baseItemWidth)
    : 1;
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
    if (!canViewWorkflowAttachments) return;
    // Must come before the application/ check — .msg/.rtf's mime types match that too.
    if (isInAppPreviewFile(it?.file_type, it?.attachment_name ?? it?.file_name ?? it?.filename)) {
      openFilePreview(navigation, it, (reason) => showGlobalToast(getFilePreviewErrorMessage(reason)));
    }
    else if (it?.file_type?.startsWith('application/')) {
      closeModal();
      showPdfFun(it);
      return;
    }
        else if (isViewableDocument(it?.file_type)) {
          FileViewer.open(it?.path_url || it?.file_path)
            .then(() => { })
            .catch(error => showGlobalToast(Strings.UNSUPPORTED_FILE_TYPE_MSG));
        }
        else if (!isImage(it?.file_type) && !isVideo(it?.file_type) && !isAudio(it?.file_type)) {
          // Unrecognized file_type (e.g. an extension Android has no mime mapping
          // for, like .bat) — don't route it into the image/video gallery, it isn't one.
          showGlobalToast(Strings.UNSUPPORTED_FILE_TYPE_MSG);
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
        specificStep,
        assignmentId,
        sono,
        customerNum: { CustNo },
        handleImage: { isWfModalOpen },
        ImageModal: { closeModal },
        FromLibrary : true,
        isStepOriginView: true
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

  const HandleAttachmentDeleteModal = async item => {
    if (!canDeleteWorkflowAttachments) return;
    await gateStepAction({
      specificStep,
      sono,
      assignmentId,
      onProceed: () => {
        setDeleteModal(true);
        setAttachmentItem(item);
      },
    });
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

  /* ===============================
     RENDER
     =============================== */
  return (
    <View
      style={styles.flexContainer}
      onLayout={e => setContainerWidth(e.nativeEvent.layout.width)}
    >
      {/* FIRST ROW */}
      <View style={styles.rowFirst}>
    {firstRow?.map((it, index) => {
  const fileType = getFileCategory(it?.file_type);
  // buildEditedImageSource cache-busts an in-place-edited ninepack file (same
  // path/filename before and after — see feedback_ninepack_filename_stability) so
  // Android's native image cache doesn't keep serving the pre-edit bitmap. Without
  // this wrap, resolveImageSource alone never picks up an edit here.
  const imageSource = buildEditedImageSource(resolveImageSource(it, fileType), it?.editTime);
  const isSignature = it?.file_type?.toLowerCase() === 'signature';

  return (
    <Pressable
      key={parseInt(it?.attachment_name) || index}
      testID={workflows_test_ids.workflow_attachment_item(it?.attachment_id ?? it?.attachment_name ?? index)}
      accessible={true}
      accessibilityLabel={workflows_test_ids.workflow_attachment_item(it?.attachment_id ?? it?.attachment_name ?? index)}
      onPress={() => NavigateToImage(it, index)}
      onLongPress={() => HandleAttachmentDeleteModal(it)}
      style={fileType === PICK_MEDIA.IMAGE && styles.imageShadow}
    >
      <AttachmentImage
        source={imageSource}
        style={styles.imgStyle(iconSize)}
        resizeMode={isSignature ? 'contain' : 'cover'}
        fadeDuration={0}
      />
    </Pressable>
  );
})}

        {!imageViewExpanded && hasRemaining && (
          <Pressable  style={{width:45}}
          testID={workflows_test_ids.workflow_attachment_expand}
          accessible={true}
          accessibilityLabel={workflows_test_ids.workflow_attachment_expand}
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
              {rowItems.map((it, index) => {
  const fileType = getFileCategory(it?.file_type);
  const imageSource = buildEditedImageSource(resolveImageSource(it, fileType), it?.editTime);
  const isSignature = it?.file_type?.toLowerCase() === 'signature';

  return (
    <Pressable
      key={parseInt(it?.attachment_name) || index}
      testID={workflows_test_ids.workflow_attachment_item(it?.attachment_id ?? it?.attachment_name ?? index)}
      accessible={true}
      accessibilityLabel={workflows_test_ids.workflow_attachment_item(it?.attachment_id ?? it?.attachment_name ?? index)}
      onPress={() =>
        NavigateToImage(it, firstRowCount + start + index)
      }
      onLongPress={() => HandleAttachmentDeleteModal(it)}
      style={fileType === PICK_MEDIA.IMAGE && styles.imageShadow}
    >
      <AttachmentImage
        source={imageSource}
        style={styles.imgStyle(iconSize)}
        resizeMode={isSignature ? 'contain' : 'cover'}
        fadeDuration={0}
      />
    </Pressable>
  );
})}

              {isLastRow && (
                <Pressable
                  testID={workflows_test_ids.workflow_attachment_collapse}
                  accessible={true}
                  accessibilityLabel={workflows_test_ids.workflow_attachment_collapse}
                  onPress={() => setImageViewExpanded(false)}>
                  <Icon
                    name={IconNames.CHEVRONUPOUTLINE}
                    size={theme.iconSize.px22}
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
          isStepOriginView
        />
      )}

    </View>
  );
};

const styles = StyleSheet.create({
  flexContainer: {
    width: '100%',
  },

  /* FIRST ROW — NO WRAP */
  rowFirst: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    columnGap: 8,
    marginBottom: 8,
  },

  /* EXPANDED ROWS — WRAP */
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 8,
    marginBottom: 8,
  },

  imgStyle: iconSize => ({
    height: scaleIconBox(theme.iconSize.px44),
    width: scaleIconBox(theme.iconSize.px44),
    borderRadius: 3,
  }),
  // White/near-white images are invisible against the white background
  // without a shadow.
  imageShadow: {
    backgroundColor: '#fff',
    borderRadius: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 2,
    elevation: 4,
    marginTop:8
  },
});

export default React.memo(WorkFlowAttachments);
