import React, {useEffect, useRef, useState} from 'react';
import {View, TouchableOpacity, Image, StyleSheet, Button} from 'react-native';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  IconNames,
  IconSizes,
  increaseIconSize,
  FlexProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import FileViewer from 'react-native-file-viewer';
import { WoListImageModal } from '../workorder/modals/wolistimagemodal/WoListImageModal';
import DeviceInfo from 'react-native-device-info';
import { useFontSize } from '../../components/FontSizeContext';
import { useWindowDimensions } from 'react-native';
import AttachmentDeleteModal from '../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { OriginalandCompressedModal } from '../workorder/modals/wolistimagemodal/OriginalandCompressedModal';
import { SubNavigation } from '../../navigation/SubNavigation';
import { PDFCOMVIEW } from '../../utils/constants';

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
  const { fontSize, iconSize } = useFontSize();
  const { width: screenWidth } = useWindowDimensions();
  const CustNo = route.params.custNo;
  const [galleryAttachments, setGalleryAttachments] = React.useState([]);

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

  const getAttachemetsList = React.useCallback(async () => {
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
      // IMPORTANT: Check if the index is still valid for the current media array length
      if (media && media.length > activeAttachment) {
        handleImageIndex(activeAttachment || 0);
      } else {
        // If the activeAttachment index is no longer valid (e.g., item deleted, and the index is now out of bounds)
        console.warn(
          'Active attachment index is no longer valid after media update. Closing parent modal.>>>>>',
        );
        setShowWoListModal(false); // Close the parent modal if the active item is gone
      }
    }
    getAttachemetsList();
  }, [activeAttachment, media, getAttachemetsList]); // <-- ADD `media` and `setShowWoListModal` here

  const itemWidth = increaseIconSize(IconSizes.SIZE45, iconSize) + 6; // image width + margin
  const imagesPerRow = Math.floor(screenWidth / itemWidth);

  // Define how many rows you want to show in collapsed mode
  const rowsCollapsed = 1;

  // Calculate how many images to show before showing ellipsis
  const visibleCount = imagesPerRow * rowsCollapsed;

  const totalAttachments = galleryAttachments?.data?.length || 0;
  const hasRemaining = totalAttachments > visibleCount;

  let firstRowCount;
  let firstRow;
  let remainingAttachments;

  if (!imageViewExpanded) {
    // Collapsed: reserve space for '...' if needed
    firstRowCount = hasRemaining ? visibleCount - 1 : visibleCount;
    firstRow = galleryAttachments?.data?.slice(0, firstRowCount);
    remainingAttachments = galleryAttachments?.data?.slice(firstRowCount);
  } else {
    // Expanded: show all attachments, no reserved space for ellipsis
    firstRowCount = imagesPerRow;
    firstRow = galleryAttachments?.data?.slice(0, firstRowCount);
    remainingAttachments = galleryAttachments?.data?.slice(firstRowCount);
  }

  const numRows = Math.ceil(remainingAttachments?.length / imagesPerRow);

  const showPdfFun = async dataObj => {
    if (dataObj?.file_type?.includes('application/pdf')) {
      try {
        await FileViewer.open(dataObj?.original_file_path);
        // SubNavigation({
        //   to: PDFCOMVIEW,
        //   navigation: navigation,
        //   params: {
        //     fileName: dataObj?.attachment_name,
        //     filePath: dataObj?.original_file_path,
        //     workorder: sono,
        //     action: 'view',
        //   },
        // });
      } catch (error) {
        // Handle error
      }
    }
  };

  const NavigateToImage = (it, index) => {
    if (it?.file_type?.startsWith('application/')) {
      closeModal()
      showPdfFun(it);
      return;
    }
    SetWoImage(it);
    setImageindex(index);

    if (showwoListModal != null) {
      showWoListFun(true);
    } else {
      setShowWoListModal(true);
    }
  };

  const closeModal = () => {
    if (showwoListModal) {
      showWoListFun(false);
    } else {
      setShowWoListModal(false);
    }
  };

  // const handleImageIndex = activeIndex => {
  //   if (media[activeIndex]?.file_type?.includes('application')) {
  //     setImageModalVisible(false);
  //     showPdfFun(media[activeIndex]);
  //   } else {
  //     setImageindex(activeIndex);
  //     SetWoImage(media[activeIndex]);
  //   }
  // };

  const handleImageIndex = activeIndex => {
    // Ensure media and media[activeIndex] exist before accessing properties
    if (galleryAttachments?.data && galleryAttachments?.data[activeIndex]) {
      if (
        galleryAttachments?.data[activeIndex]?.file_type?.includes(
          'application',
        )
      ) {
        setShowWoListModal(false); // This closes the parent modal if the current item is a PDF
        // showPdfFun(galleryAttachments?.data[activeIndex]);
      } else {
        setImageindex(activeIndex);
        SetWoImage(galleryAttachments?.data[activeIndex]);
      }
    } else {
      // This block executes if the activeIndex is out of bounds or the item at that index is null/undefined
      console.warn(
        `handleImageIndex: Invalid activeIndex ${activeIndex} or media item after update.`,
      );
      // Decide how to handle this:
      // Option A: Close the parent modal if the current active item is no longer valid.
      setShowWoListModal(false);
      // Option B: Reset to a valid image if available (e.g., the first one)
      // if (media && media.length > 0) {
      //     setImageindex(0);
      //     SetWoImage(media[0]);
      // } else {
      //     setShowWoListModal(false); // If no images left, truly close the modal.
      // }
    }
  };

  const HandleAttachmentDeleteModal = item => {
    setDeleteModal(true);
    setAttachmentItem(item);
  };

  const AttachmentCloseModal = () => {
    setDeleteModal(false);
  };

  const removeAttachment = (attachName, { updateIndex = false } = {}) => {
    if (!attachName) return;

    const normalizedId = attachName.toString();

    // Find index BEFORE removal
    const currentIndex = galleryAttachments?.data?.findIndex(
      item =>
        item?.attachment_name?.toString() === normalizedId ||
        item?.filename?.toString() === normalizedId
    );

    // Remove the attachment
    const updatedAttachments = (galleryAttachments?.data || []).filter(
      item =>
        !(
          item?.attachment_name?.toString() === normalizedId ||
          item?.filename?.toString() === normalizedId
        )
    );

    // Always update index if the deleted item was found
    if (currentIndex !== -1) {
      const isLastAttachment = currentIndex === galleryAttachments.data.length - 1;
      const nextIndex = isLastAttachment ? 0 : currentIndex + 1;
      handleImageIndex(nextIndex);
    }

    // Update state
    setGalleryAttachments({ ...galleryAttachments, data: updatedAttachments });

    // Close modal if updateIndex is true OR no attachments left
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
    if (thumbnail?.includes('video/'))
      return require('../../assets/Images/videoimage.png');
    if (thumbnail?.includes('audio/'))
      return require('../../assets/Images/audio.png');
    if (thumbnail?.includes('text/'))
      return require('../../assets/Images/Notes.png');

    return thumbnail?.includes('storage')
      ? { uri: `file://${thumbnail}` }
      : { uri: thumbnail };
  };

  return (
    <View style={styles.flexContainer}>
      {/* First Row */}
      <View style={styles.mainView}>
        {firstRow?.map((it, index) => (
          <TouchableOpacity
            key={parseInt(it.attachment_name) || index}
            onPress={() => NavigateToImage(it, index)}
            onLongPress={() => HandleAttachmentDeleteModal(it)}>
            <Image
              source={
                it?.original_file_path?.includes('signature')
                  ? {
                      uri: `file://${it?.original_file_path}?t=${Date.now()}`,
                      cache: 'reload',
                    }
                  : getImageSource(it?.thumbnail)
              }
              style={styles.imgStyle(iconSize)}
            />
          </TouchableOpacity>
        ))}

        {/* Ellipsis if collapsed and remaining images */}
        {!imageViewExpanded && hasRemaining && (
          <TouchableOpacity
            onPress={() => setImageViewExpanded(true)}
            style={styles.ml4}>
            <Image
              source={require('../../assets/Images/elipsehorizontal.png')}
              style={Workorderstyles.imgthreedots(iconSize)}
            />
          </TouchableOpacity>
        )}
      </View>

      {imageViewExpanded &&
        Array.from({ length: numRows }).map((_, rowIndex) => {
          const start = rowIndex * imagesPerRow;
          const end = start + imagesPerRow;
          const rowItems = remainingAttachments?.slice(start, end) || [];

          // Check if this is the last row
          const isLastRow = rowIndex === numRows - 1;

          return (
            <View
              key={rowIndex}
              style={[
                Workorderstyles.secondimgExpanded,
                styles.imageViewStyles,
              ]}>
              {rowItems.map((it, index) => {
                const adjustedIndex = firstRowCount + start + index;
                return (
                  <TouchableOpacity
                    key={parseInt(it.attachment_name) || index}
                    onPress={() => NavigateToImage(it, adjustedIndex)}
                    onLongPress={() => HandleAttachmentDeleteModal(it)}>
                    <Image
                      source={getImageSource(it?.thumbnail)}
                      style={styles.imgStyle(iconSize)}
                    />
                  </TouchableOpacity>
                );
              })}

              {isLastRow && (
                <TouchableOpacity onPress={() => setImageViewExpanded(false)}>
                  <Icon
                    name={IconNames.CHEVRONUPOUTLINE}
                    size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                    color={Colors.black2}
                    style={[Workorderstyles.imgLstIcon, styles.ml6]}
                  />
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      {/* Modals */}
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
          TotalAttachmentsFilter={(name) => removeAttachment(name, { updateIndex: false })}
          deleteAttachment={deleteAttachment}
        />
      )}
      {deleteModal && (<AttachmentDeleteModal
        AttachmentCloseModal={AttachmentCloseModal}
        deleteModal={deleteModal}
        attachmentItem={attachmentItem}
        TotalAttachmentsFilter={(name) => removeAttachment(name, { updateIndex: true })}
        deleteAttachment={deleteAttachment}
      />)}

      {OriginalAndCompressedModalVisible && (<OriginalandCompressedModal
        ImageModal={() => setOriginalAndCompressedModalVisible(false)}
        handleImage={OriginalAndCompressedModalVisible}
        activeObject={WoImage}
        customerNum={CustNo}
        workOrderAttachments={media}
        SetActiveObject={SetWoImage}
        handleImageIndex={handleImageIndex}
      />)}

      
    </View>
  );
};

const styles = StyleSheet.create({
  mainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    // padding: 3,
    // flexWrap: 'nowrap',
  },
  imgStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE44, iconSize),
    width: increaseIconSize(IconSizes.SIZE44, iconSize),
    // marginTop: 3,
    margin: 4,
    // marginLeft: 2,
    borderRadius: 3,
  }),
  flexContainer:{flex:1},
  ml4:{marginLeft: 4},
  ml6:{marginLeft: 6},
  imageViewStyles:{
                  flexDirection: 'row',
                  flexWrap: 'nowrap',
                  alignItems: 'center',
                  
                }
});

export default React.memo(WorkFlowAttachments);
