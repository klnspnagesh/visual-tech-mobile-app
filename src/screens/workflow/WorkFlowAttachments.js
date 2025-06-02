import React, {useEffect} from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  StyleSheet,
  Text,
  Alert,
} from 'react-native';
import {WorkFlowStyles} from './WorkFlowStyles';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FlexProps,
  IconNames,
  IconSizes,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import FileViewer from 'react-native-file-viewer';
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import {OriginalandCompressedModal} from '../workorder/modals/wolistimagemodal/OriginalandCompressedModal';
import {useFontSize} from '../../components/FontSizeContext';
import AttachmentDeleteModal from '../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import DeviceInfo from 'react-native-device-info';

const WorkFlowAttachments = ({
  media,
  data,
  route,
  deleteAttachment,
  showwoListModal,
  showWoListFun,
  activeAttachment,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const CustNo = route.params.custNo;
  const [imagedata, setimagedata] = React.useState(media);
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [imageindex, setImageindex] = React.useState(0);
  const [WoImage, SetWoImage] = React.useState('');
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});
  const [
    OriginalAndCompressedModalVisible,
    setOriginalAndCompressedModalVisible,
  ] = React.useState(false);

  const isWfModalOpen = showwoListModal || ImageModalVisible;

  useEffect(() => {
    handleImageIndex(activeAttachment);
  }, [activeAttachment]);

  function chunkArray(arr) {
    const isTablet = DeviceInfo.isTablet(); // Detect tablet vs mobile
    const size = isTablet ? 15 : 7; // Set chunk size based on device type

    const chunkedArr = [];
    let index = 0;

    while (index < arr.length) {
      const chunk = arr.slice(index, index + size);
      chunkedArr.push(chunk);
      index += size;
    }

    return chunkedArr;
  }

  const showPdfFun = async dataObj => {
    console.log(dataObj, 'dataObj>>>>>>>>>');
    if (dataObj?.file_type.includes('application/pdf')) {
      FileViewer.open(dataObj?.original_file_path)
        .then(() => {})
        .catch(error => {});
    }
  };

  // const NavigateToImage = (it, index) => {
  //   console.log(it, 'newindex>>>>>>>>>');
  //   if (it?.file_type?.startsWith('application/')) {
  //     showPdfFun(it);
  //   }
  //   if (showwoListModal != null) {
  //     showWoListFun(true);
  //   } else {
  //     setImageModalVisible(true);
  //   }
  //   setImageindex(index);
  //   SetWoImage(it);
  // };

  const NavigateToImage = (it, index) => {
    console.log(it, 'newindex >>>>>>>>>');

    // Show PDF if the file type is an application (like a PDF)
    if (it?.file_type?.startsWith('application/')) {
      showPdfFun(it);
      return; // Exit early if it's a PDF
    }

    // Set image and show appropriate modal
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

  const handleImageIndex = activeIndex => {
    if (media[activeIndex]?.file_type?.includes('application')) {
      setImageModalVisible(false);
      showPdfFun(media[activeIndex]);
    } else {
      setImageindex(activeIndex);
      SetWoImage(media[activeIndex]);
      // setimagedata(media);
    }
  };

  // React.useEffect(() => {
  //   if (data && Object.keys(data).length > 0) {
  //     setimagedata(prevImageData => [...prevImageData, data]);
  //   }
  // }, [data, media]);

  const HandleAttachmentDeleteModal = item => {
    setDeleteModal(true);
    setAttachmentItem(item);
  };
  const AttachmentCloseModal = () => {
    setDeleteModal(false);
  };
  const TotalAttachmentsFilter = attachId => {
    try {
      let attachments = imagedata?.filter(item =>
        item?.attachment_id
          ? item?.attachment_id.toString() !== attachId.toString()
          : item?.id?.toString() !== attachId.toString(),
      );
      setimagedata(attachments);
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

  const isTablet = DeviceInfo.isTablet();
  const visibleMediaCount = isTablet ? 15 : 7;
  return (
    <View style={{flex: 1}}>
      <View style={styles.mainView}>
        {media?.slice(0, visibleMediaCount).map((it, index) => (
          <TouchableOpacity
            key={it.ID}
            onPress={() => NavigateToImage(it, index)}
            onLongPress={() => HandleAttachmentDeleteModal(it)}>
            <Image
              source={getImageSource(it?.thumbnail)}
              style={styles.imgStyle(iconSize)}
            />
          </TouchableOpacity>
        ))}

        {media?.length > visibleMediaCount && !imageViewExpanded && (
          <TouchableOpacity onPress={() => setimageViewExpanded(true)}>
            <Image
              source={require('../../assets/Images/elipsehorizontal.png')}
              style={Workorderstyles.imgthreedots(iconSize)}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Expanded Image View */}
      {imageViewExpanded && media?.length > visibleMediaCount && (
        <View style={Workorderstyles.expandimagetagView}>
          {chunkArray(media?.slice(visibleMediaCount), visibleMediaCount).map(
            (chunk, rowIndex, arr) => (
              <View key={rowIndex} style={Workorderstyles.secondimgExpanded}>
                {chunk.map((it, index) => (
                  <TouchableOpacity
                    key={it.ID}
                    onPress={() => {
                      const adjustedIndex =
                        rowIndex * visibleMediaCount +
                        index +
                        visibleMediaCount;
                      NavigateToImage(it, adjustedIndex);
                    }}
                    onLongPress={() => {
                      HandleAttachmentDeleteModal(it);
                    }}>
                    <Image
                      source={getImageSource(it?.thumbnail)}
                      style={styles.imgStyle(iconSize)}
                    />
                  </TouchableOpacity>
                ))}

                {rowIndex < arr.length - 1 && (
                  <TouchableOpacity onPress={() => setimageViewExpanded(true)}>
                    <Image
                      source={require('../../assets/Images/elipsehorizontal.png')}
                      style={Workorderstyles.imgthreedots(iconSize)}
                    />
                  </TouchableOpacity>
                )}
              </View>
            ),
          )}

          <TouchableOpacity onPress={() => setimageViewExpanded(false)}>
            <Icon
              name={IconNames.CHEVRONUPOUTLINE}
              size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
              color={Colors.black2}
              style={Workorderstyles.imgLstIcon}
            />
          </TouchableOpacity>
        </View>
      )}

      <WoListImageModal
        ImageModal={closeModal}
        handleImage={isWfModalOpen}
        activeObject={WoImage}
        customerNum={CustNo}
        workOrderAttachments={media}
        SetActiveObject={SetWoImage}
        Index={imageindex}
        handleImageIndex={handleImageIndex}
        HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
      />

      <AttachmentDeleteModal
        AttachmentCloseModal={AttachmentCloseModal}
        deleteModal={deleteModal}
        attachmentItem={attachmentItem}
        TotalAttachmentsFilter={TotalAttachmentsFilter}
        deleteAttachment={deleteAttachment}
      />

      <OriginalandCompressedModal
        ImageModal={() => setOriginalAndCompressedModalVisible(false)}
        handleImage={OriginalAndCompressedModalVisible}
        activeObject={WoImage}
        customerNum={CustNo}
        workOrderAttachments={media}
        SetActiveObject={SetWoImage}
        handleImageIndex={handleImageIndex}
      />
      <View style={{marginBottom: 8}} />
    </View>
  );
};

const areEqual = (prevProps, nextProps) => {
  return (
    JSON.stringify(prevProps.media) === JSON.stringify(nextProps.media) &&
    prevProps.route === nextProps.route &&
    prevProps.showwoListModal === nextProps.showwoListModal
  );
};

export default React.memo(WorkFlowAttachments, areEqual);
const styles = StyleSheet.create({
  mainView: {flexDirection: FlexProps.DIRECTIONROW, padding: 3},
  pdfwordIcon: iconSize => ({
    marginLeft: 3,
    height: increaseIconSize(IconSizes.SIZE50, iconSize),
    width: increaseIconSize(IconSizes.SIZE50, iconSize),
  }),
  imgStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE45, iconSize),
    width: increaseIconSize(IconSizes.SIZE45, iconSize),
    marginTop: 3,
    marginLeft: 3,
    // borderRadius: 5,
  }),
  pdfImage: iconSize => ({
    marginLeft: 3,
    height: increaseIconSize(IconSizes.SIZE45, iconSize),
    width: increaseIconSize(IconSizes.SIZE45, iconSize),
  }),
  audio: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE38, iconSize),
    width: increaseIconSize(IconSizes.SIZE38, iconSize),
  }),
});
