import React, {useEffect} from 'react';
import {View, TouchableOpacity, Image, StyleSheet} from 'react-native';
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
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import {OriginalandCompressedModal} from '../workorder/modals/wolistimagemodal/OriginalandCompressedModal';
import {useFontSize} from '../../components/FontSizeContext';
import AttachmentDeleteModal from '../workorder/modals/wolistimagemodal/AttachmentDeleteModal';

const WorkFlowAttachments = ({
  media,
  data,
  route,
  showPdfFun,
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

  function chunkArray(arr, size) {
    const chunkedArr = [];
    let index = 0;
    while (index < arr.length) {
      const chunk = arr.slice(index, index + size);
      chunkedArr.push(chunk);
      index += size;
    }
    return chunkedArr;
  }

  const NavigateToImage = (it, index) => {
    if (showwoListModal != null) {
      showWoListFun(true);
    } else {
      setImageModalVisible(true);
    }
    setImageindex(index);
    SetWoImage(it);
  };

  const closeModal = () => {
    console.log('dgjndngdnkf>>>>>>');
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
    console.log(item, 'item>>>>>');
    setDeleteModal(true);
    setAttachmentItem(item);
  };
  const AttachmentCloseModal = () => {
    setDeleteModal(false);
  };
  const TotalAttachmentsFilter = attachId => {
    try {
      const normalizeId = id => (id ? Math.trunc(id).toString() : null);

      let attachments = imagedata?.filter(
        item =>
          ![normalizeId(item?.attachment_id), normalizeId(item?.id)].includes(
            normalizeId(attachId),
          ),
      );

      setimagedata(attachments);
    } catch (error) {}
  };

  return (
    <View>
      <View style={styles.mainView}>
        {media?.slice(0, 6).map((it, index) =>
          it?.thumbnail?.includes('application/') ? (
            <View>
              {it?.thumbnail?.includes('application/pdf') && (
                <TouchableOpacity
                  key={it.ID}
                  onPress={() => showPdfFun(it)}
                  onLongPress={() => HandleAttachmentDeleteModal(it)}>
                  <Image
                    source={require('../../assets/Images/pdfimg.jpg')}
                    style={styles.pdfwordIcon(iconSize)}
                  />
                </TouchableOpacity>
              )}
              {it?.thumbnail?.includes('application/msword') && (
                <TouchableOpacity
                  key={it.ID}
                  onPress={() => showPdfFun(it)}
                  onLongPress={() => HandleAttachmentDeleteModal(it)}>
                  <Image
                    source={require('../../assets/Images/word.png')}
                    style={styles.pdfwordIcon(iconSize)}
                  />
                </TouchableOpacity>
              )}

              {it?.thumbnail?.includes('application/vnd.ms-excel') && (
                <TouchableOpacity
                  key={it.ID}
                  onPress={() => showPdfFun(it)}
                  onLongPress={() => HandleAttachmentDeleteModal(it)}>
                  <Image
                    source={require('../../assets/Images/excel.png')}
                    style={styles.imgStyle(fontSize)}
                  />
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.mainView}>
              {it?.thumbnail?.includes('video/') ? (
                <TouchableOpacity
                  key={it.ID}
                  onPress={() => NavigateToImage(it, index)}
                  onLongPress={() => HandleAttachmentDeleteModal(it)}>
                  <Image
                    source={require('../../assets/Images/videoimage.png')}
                    style={styles.pdfwordIcon(iconSize)}
                  />
                </TouchableOpacity>
              ) : it?.thumbnail?.includes('audio/') ? (
                <TouchableOpacity
                  key={it.ID}
                  onPress={() => NavigateToImage(it)}
                  onLongPress={() => HandleAttachmentDeleteModal(it)}>
                  <Image
                    source={require('../../assets/Images/audio.png')}
                    style={styles.audio(iconSize)}
                  />
                </TouchableOpacity>
              ) : (
                <View>
                  {it?.thumbnail?.includes('text/') ? (
                    <TouchableOpacity
                      key={it.ID}
                      onPress={() => showPdfFun(it)}
                      onLongPress={() => HandleAttachmentDeleteModal(it)}>
                      <Image
                        source={require('../../assets/Images/Notes.png')}
                        style={styles.imgStyle(fontSize)}
                      />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      key={it.ID}
                      onPress={() => NavigateToImage(it, index)}
                      onLongPress={() => HandleAttachmentDeleteModal(it)}>
                      <Image
                        source={
                          it?.file_path?.includes('storage')
                            ? {
                                uri: `file://${it?.file_path}`,
                              }
                            : {
                                uri: it?.file_path,
                              }
                        }
                        style={[
                          Workorderstyles.imageStyle(iconSize),
                          {
                            transform: [
                              {
                                rotate:
                                  it?.filename?.includes('undefined') ||
                                  it?.filename?.includes('Screenshot')
                                    ? '0deg'
                                    : '0deg',
                              },
                            ], // Rotate the image 90 degrees to the right
                          },
                        ]}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          ),
        )}
        <View>
          {media?.length > 5 && !imageViewExpanded && (
            <TouchableOpacity onPress={() => setimageViewExpanded(true)}>
              <Image
                source={require('../../assets/Images/elipsehorizontal.png')}
                style={Workorderstyles.imgthreedots(iconSize)}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>
      <View>
        {imageViewExpanded && media?.length > 1 && (
          <View style={Workorderstyles.expandimagetagView}>
            {chunkArray(media?.slice(6), 6).map((chunk, rowIndex) => (
              <View key={rowIndex} style={Workorderstyles.secondimgExpanded}>
                {chunk.map((it, index) =>
                  it?.thumbnail?.includes('application/') ? (
                    <View>
                      {it?.thumbnail?.includes('application/pdf') && (
                        <TouchableOpacity
                          key={it.ID}
                          onPress={() => showPdfFun(it)}
                          onLongPress={() => HandleAttachmentDeleteModal(it)}>
                          <Image
                            source={require('../../assets/Images/pdfIcon.png')}
                            style={styles.pdfImage(iconSize)}
                          />
                        </TouchableOpacity>
                      )}
                      {it?.thumbnail?.includes('application/msword') && (
                        <TouchableOpacity
                          key={it.ID}
                          onPress={() => showPdfFun(it)}
                          onLongPress={() => HandleAttachmentDeleteModal(it)}>
                          <Image
                            source={require('../../assets/Images/word.png')}
                            style={styles.pdfwordIcon(iconSize)}
                          />
                        </TouchableOpacity>
                      )}
                      {it?.thumbnail?.includes('application/vnd.ms-excel') && (
                        <TouchableOpacity
                          key={it.ID}
                          onPress={() => showPdfFun(it)}
                          onLongPress={() => HandleAttachmentDeleteModal(it)}>
                          <Image
                            source={require('../../assets/Images/excel.png')}
                            style={styles.imgStyle(fontSize)}
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : (
                    <View style={styles.mainView}>
                      {it?.thumbnail?.includes('video/') ? (
                        <TouchableOpacity
                          key={it.ID}
                          onPress={() => NavigateToImage(it, index + 6)}
                          onLongPress={() => HandleAttachmentDeleteModal(it)}>
                          <Image
                            source={require('../../assets/Images/videoimage.png')}
                            style={styles.pdfwordIcon(iconSize)}
                          />
                        </TouchableOpacity>
                      ) : (
                        <View>
                          {it?.thumbnail?.includes('text/') ? (
                            <TouchableOpacity
                              key={it.ID}
                              onPress={() => showPdfFun(it)}
                              onLongPress={() =>
                                HandleAttachmentDeleteModal(it)
                              }>
                              <Image
                                source={require('../../assets/Images/Notes.png')}
                                style={styles.imgStyle(fontSize)}
                              />
                            </TouchableOpacity>
                          ) : (
                            <TouchableOpacity
                              key={it.ID}
                              onPress={() => NavigateToImage(it, index + 6)}
                              onLongPress={() =>
                                HandleAttachmentDeleteModal(it)
                              }>
                              <Image
                                source={{uri: it.thumbnail}}
                                style={WorkFlowStyles.stepattachment(iconSize)}
                              />
                            </TouchableOpacity>
                          )}
                        </View>
                      )}
                    </View>
                  ),
                )}
              </View>
            ))}
            {imageViewExpanded === true && (
              <TouchableOpacity
                onPress={() => setimageViewExpanded(false)}
                hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                <Icon
                  name={IconNames.CHEVRONUPOUTLINE}
                  size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                  color={Colors.black2}
                  style={Workorderstyles.imgLstIcon}
                />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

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
    borderRadius: 5,
  }),
  pdfImage: iconSize => ({
    marginLeft: 3,
    height: increaseIconSize(IconSizes.SIZE40, iconSize),
    width: increaseIconSize(IconSizes.SIZE40, iconSize),
  }),
  audio: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE38, iconSize),
    width: increaseIconSize(IconSizes.SIZE38, iconSize),
  }),
});
