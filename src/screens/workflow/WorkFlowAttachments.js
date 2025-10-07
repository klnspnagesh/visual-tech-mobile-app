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
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import {OriginalandCompressedModal} from '../workorder/modals/wolistimagemodal/OriginalandCompressedModal';
import AttachmentDeleteModal from '../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import DeviceInfo from 'react-native-device-info';
import {useFontSize} from '../../components/FontSizeContext';
import {useWindowDimensions} from 'react-native';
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
  navigation,
  sono,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const {width: screenWidth} = useWindowDimensions();
  const CustNo = route.params.custNo;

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

  const isWfModalOpen = showwoListModal || ImageModalVisible;

  useEffect(() => {
    if (activeAttachment !== undefined) {
      handleImageIndex(activeAttachment);
    }
  }, [activeAttachment]);

  const itemWidth = increaseIconSize(IconSizes.SIZE45, iconSize) + 6; // image width + margin
  const imagesPerRow = Math.floor(screenWidth / itemWidth);

  // Define how many rows you want to show in collapsed mode
  const rowsCollapsed = 1;

  // Calculate how many images to show before showing ellipsis
  const visibleCount = imagesPerRow * rowsCollapsed;

  const totalAttachments = media?.length || 0;
  const hasRemaining = totalAttachments > visibleCount;

  let firstRowCount;
  let firstRow;
  let remainingAttachments;

  if (!imageViewExpanded) {
    // Collapsed: reserve space for '...' if needed
    firstRowCount = hasRemaining ? visibleCount - 1 : visibleCount;
    firstRow = media?.slice(0, firstRowCount);
    remainingAttachments = media?.slice(firstRowCount);
  } else {
    // Expanded: show all attachments, no reserved space for ellipsis
    firstRowCount = imagesPerRow;
    firstRow = media?.slice(0, firstRowCount);
    remainingAttachments = media?.slice(firstRowCount);
  }

  const numRows = Math.ceil(remainingAttachments?.length / imagesPerRow);

  const showPdfFun = async dataObj => {
    if (dataObj?.file_type.includes('application/pdf')) {
      try {
        // await FileViewer.open(dataObj?.original_file_path);
        SubNavigation({
          to: PDFCOMVIEW,
          navigation: navigation,
          params: {
            fileName: dataObj?.attachment_name,
            filePath: dataObj?.original_file_path,
            workorder: sono,
            action: 'view',
          },
        });
      } catch (error) {
        // Handle error
      }
    }
  };

  const NavigateToImage = (it, index) => {
    if (it?.file_type?.startsWith('application/')) {
      showPdfFun(it);
      return;
    }
    SetWoImage(it);
    setImageindex(index);

    if (showwoListModal != null) {
      showWoListFun(true);
    } else {
      setImageModalVisible(true);
    }
  };

  const closeModal = () => {
    if (showwoListModal) {
      showWoListFun(false);
    } else {
      setImageModalVisible(false);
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
    if (media[activeIndex]?.file_type?.includes('application')) {
      setImageModalVisible(false);
      showWoListFun(false);
      // showPdfFun(media[activeIndex]);
    } else {
      setImageindex(activeIndex);
      SetWoImage(media[activeIndex]);
    }
  };

  const HandleAttachmentDeleteModal = item => {
    setDeleteModal(true);
    setAttachmentItem(item);
  };

  const AttachmentCloseModal = () => {
    setDeleteModal(false);
  };

  const TotalAttachmentsFilter = attachName => {
    if (!attachName) return;

    const normalizedId = attachName?.toString();
    try {
      const attachments = galleryAttachments?.data?.filter(
        item =>
          !(
            item?.attachment_name?.toString() === normalizedId ||
            item?.filename?.toString() === normalizedId
          ),
      );
      const currentIndex = attachments.findIndex(
        item =>
          item?.attachment_name?.toString() === normalizedId ||
          item?.filename?.toString() === normalizedId,
      );

      if (currentIndex !== -1) {
        const nextIndex =
          currentIndex === attachments.length - 1 ? 0 : currentIndex + 1;
        handleImageIndex(nextIndex);
      }

      setGalleryAttachments({...galleryAttachments, data: attachments});
      setImageModalVisible(false);
      // Update your media here if needed
    } catch (error) {}
  };

  const getImageSource = thumbnail => {
    if (thumbnail.includes('application/pdf'))
      return require('../../assets/Images/pdfimg.jpg');
    if (thumbnail.includes('application/msword'))
      return require('../../assets/Images/word.png');
    if (thumbnail.includes('application/vnd.ms-excel'))
      return require('../../assets/Images/excel.png');
    if (thumbnail.includes('video/'))
      return require('../../assets/Images/videoimage.png');
    if (thumbnail.includes('audio/'))
      return require('../../assets/Images/audio.png');
    if (thumbnail.includes('text/'))
      return require('../../assets/Images/Notes.png');

    return thumbnail.includes('storage')
      ? {uri: `file://${thumbnail}`}
      : {uri: thumbnail};
  };

  return (
    <View style={styles.flexContainer}>
      {/* First Row */}
      <View style={styles.mainView}>
        {firstRow?.map((it, index) => (
          <TouchableOpacity
            key={it.ID || it.id || index}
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
        Array.from({length: numRows}).map((_, rowIndex) => {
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
                    key={it.ID || it.id || index}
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
      {isWfModalOpen && (<WoListImageModal
        ImageModal={closeModal}
        handleImage={isWfModalOpen}
        activeObject={WoImage}
        customerNum={CustNo}
        workOrderAttachments={media}
        SetActiveObject={SetWoImage}
        Index={imageindex}
        handleImageIndex={handleImageIndex}
        HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
      />)}

      {deleteModal && (<AttachmentDeleteModal
        AttachmentCloseModal={AttachmentCloseModal}
        deleteModal={deleteModal}
        attachmentItem={attachmentItem}
        TotalAttachmentsFilter={TotalAttachmentsFilter}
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
    margin:4,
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
