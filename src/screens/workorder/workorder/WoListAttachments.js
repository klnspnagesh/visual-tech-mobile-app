import React from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  StyleSheet,
  Text,
  Dimensions,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { FlexProps, IconSizes, increaseIconSize } from '../../../utils/Values';
import Workorderstyles from './WorkorderStyles';
import { PDFCOMVIEW, PICK_MEDIA, Varaitions } from '../../../utils/constants';
import FileViewer from 'react-native-file-viewer';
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
import { WoListImageModal } from '../modals/wolistimagemodal/WoListImageModal';
import db from '../../../sqlDatabase/SqliteMainDb';
import InternetConnectionCheck from '../../../components/molecules/InternetConnectionCheck';
import AttachmentDeleteModal from '../modals/wolistimagemodal/AttachmentDeleteModal';
import useIsConnected from '../../../components/atoms/useIsConnected';
import DeviceInfo from 'react-native-device-info';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { HandleModeChange } from '../../../utils/OrientationChange';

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
  const [deviceName, setDeviceName] = React.useState('');

  React.useEffect(() => {
    const getDeviceName = async () => {
      const name = await DeviceInfo.getDeviceName();
      setDeviceName(name);
    };

    getDeviceName();
  }, []);

  const getAttachemetnsList = React.useCallback(async () => {
    const network = await InternetConnectionCheck();
    if (attachmentList) {
      setwolistImages({ success: true, data: attachmentList, reason: '' });
    } else if (!isConnected) {
      setwolistImages({ success: true, data: attachmentList, reason: '' });
    } else {
      fetchImagesapi(data.id);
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
        if(galleryAttachments?.length > 0){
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
        }else{
          updatedAttachments = Woattachments.data.map(attachment => {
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
      } catch (bgError) { }
    } catch (error) { }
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
                created_date: results.rows.item(i).created_date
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


  const showPdfFun = async (AttachObj, index) => {
    const workOrderId = AttachObj?.work_order_id || AttachObj?.workorder_id || '';
    const attachmentsFromDB = await getAttachmentsWithTimeout(workOrderId);
    if (attachmentsFromDB.length === 0) {
      try {
        const originalResponse = await getMediaOriginalImg(
          AttachObj?.attachment_id || AttachObj?.id
        );
        const { content, ...rest } = originalResponse?.data || {};

        const transformedObject = {
          ...rest,
          thumbnail: content,
        };


        setAttachApi(transformedObject); // ensure array if needed
        setImageindex(0);
        setImageModalVisible(true);
      } catch (error) {
        console.error('⚠️ Error fetching or transforming image:', error);
      }
    } else {
      // if ((AttachObj?.file_type || '').includes(PICK_MEDIA.IMAGE)) {
      if ((AttachObj?.file_type || '').includes(PICK_MEDIA.IMAGE) || (AttachObj?.file_type || '').includes(PICK_MEDIA.VIDEO)) {
        setImageModalVisible(true);
        setImageindex(index);
        SetWoImage(attachmentsFromDB[index]);
      } else {
        // FileViewer.open(AttachObj.original_file_path).catch(error =>
        //   console.error('⚠️ Error opening file:', error)
        // );
        try {
          SubNavigation({
            to: PDFCOMVIEW,
            navigation: navigation,
            params: {
              fileName: AttachObj?.attachment_name || attachmentsFromDB[index]?.attachment_name,
              filePath: AttachObj?.original_file_path || attachmentsFromDB[index]?.original_file_path,
              workorder: data?.id,
              action: 'view',
            },
          });
        } catch (err) { }
      }
    }
  };




  const handleImageIndex = activeIndex => {

    setImageindex(activeIndex);

    // Find next valid image or video starting from activeIndex
    const nextValidIndex = galleryAttachments.findIndex((item, index) =>
      index >= activeIndex &&
      (item.file_type?.startsWith('image/') || item.file_type?.startsWith('video/'))
    );

    if (nextValidIndex !== -1) {
      const selectedAttachment = galleryAttachments[nextValidIndex];
      SetWoImage(selectedAttachment);
    } else {
      console.log('No image or video found to display');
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

    // Find index before removal
    const currentIndex = wolistImages?.data?.findIndex(
      item =>
        item?.attachment_name?.toString() === normalizedId ||
        item?.filename?.toString() === normalizedId
    );

    // Filter out the attachment
    const filteredAttachments = (wolistImages?.data || []).filter(
      item =>
        !(
          item?.attachment_name?.toString() === normalizedId ||
          item?.filename?.toString() === normalizedId
        )
    );

    // Always update index if the deleted item was found
    if (currentIndex !== -1) {
      const isLastAttachment = currentIndex === wolistImages.data.length - 1;
      const nextIndex = isLastAttachment ? 0 : currentIndex + 1;
      handleImageIndex(nextIndex);
    }

    // Close modal if updateIndex is true OR no attachments left
    if (updateIndex || filteredAttachments.length === 0) {
      setTimeout(() => setImageModalVisible(false), 100);
    }

    // Update state
    setGalleryAttachments(filteredAttachments);
    HandleAttachCount(filteredAttachments.length);
    setwolistImages({ ...wolistImages, data: filteredAttachments });
  };

 const orientation = HandleModeChange();
console.log(orientation,'orientationorientation')
  // const {width: screenWidth } = useWindowDimensions();
  const { width: fullWidth , height:fullHeight} = useWindowDimensions();
  const screenWidth =  orientation === Varaitions.LANDSCAPE ? Platform.OS === 'ios' ? fullHeight : fullWidth : fullWidth; // 5% reduction
  const itemWidth = increaseIconSize(IconSizes.SIZE45, iconSize) + 6;
  const imagesPerRow = Math.floor(screenWidth / itemWidth);

  const totalAttachments = wolistImages?.data?.length || 0;
  const hasRemaining = totalAttachments > imagesPerRow;

  let firstRowCount;
  let firstRow;
  let remainingAttachments;

  if (!showAll) {
    // Collapsed: reserve space for '...' if needed
    const firstRowCount = deviceName.toLowerCase().includes('pixel')
      ? hasRemaining
        ? imagesPerRow - 1
        : imagesPerRow - 1
      : hasRemaining
        ? imagesPerRow
        : imagesPerRow;

    firstRow = wolistImages?.data?.slice(0, firstRowCount);
    remainingAttachments = wolistImages?.data?.slice(firstRowCount);
  } else {
    // Expanded: show all attachments in rows, no ellipsis, no reserved space
    firstRowCount = imagesPerRow;
    firstRow = wolistImages?.data?.slice(0, firstRowCount);
    remainingAttachments = wolistImages?.data?.slice(firstRowCount);
  }

  const numRows = Math.ceil(remainingAttachments?.length / imagesPerRow);

  const fileTypeMapping = {
    [PICK_MEDIA.IMAGE]: styles.pdfwordIcon,
    [PICK_MEDIA.PDF]: require('../../../assets/Images/pdfimg.jpg'),
    [PICK_MEDIA.MSWORD]: require('../../../assets/Images/word.png'),
    [PICK_MEDIA.EXCEL]: require('../../../assets/Images/excel.png'),
    [PICK_MEDIA.VIDEO]: require('../../../assets/Images/videoimage.png'),
    [PICK_MEDIA.AUDIO]: require('../../../assets/Images/audio.png'),
    [PICK_MEDIA.TEXT]: require('../../../assets/Images/Notes.png'),
  };

  const renderAttachment = (it, index, globalIndex) => {
    const fileType = Object.keys(fileTypeMapping).find(ft =>
      it?.file_type?.includes(ft),
    );
    if (!fileType) return null;

    return (
      <TouchableOpacity
        key={it?.id || index}
        onPress={() => showPdfFun(it, globalIndex + index)}
        onLongPress={() => HandleAttachmentDeleteModal(it)}
        delayLongPress={300}
        style={{ marginHorizontal: 2, marginVertical: 1 }}>
        <Image
          source={
            fileType === PICK_MEDIA.IMAGE
              ? {
                uri: it?.thumbnail_content
                  ? `data:${it?.file_type};base64,${it?.thumbnail_content}`
                  : it?.file_path.includes('signature')
                    ? `file://${it?.file_path}?t=${Date.now()}`
                    : `file://${it?.file_path}`, // 👈 Add timestamp here
                cache: 'reload',
              }
              : fileTypeMapping[fileType]
          }
          style={styles.excelandText(iconSize)}
          // resizeMode="contain"
        />
      </TouchableOpacity>
    );
  };

  return (
    <View>
      <View style={styles.row}>
        {firstRow?.map((it, index) => renderAttachment(it, index, 0))}
        {remainingAttachments?.length > 0 && !showAll && (
          <TouchableOpacity
            onPress={() => setShowAll(true)}
            style={Workorderstyles.newdotView}
            hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
            <Text style={styles.ellipsisText}>...</Text>
          </TouchableOpacity>
        )}
      </View>

      {showAll &&
        Array.from({ length: numRows }).map((_, rowIndex) => {
          const rowItems = remainingAttachments.slice(
            rowIndex * imagesPerRow,
            rowIndex * imagesPerRow + imagesPerRow,
          );
          const isLastRow = rowIndex === numRows - 1;
          const globalIndex = firstRow.length + rowIndex * imagesPerRow;

          return (
            <View key={rowIndex} style={styles.row}>
              {rowItems.map((it, index) =>
                renderAttachment(it, index, globalIndex),
              )}
              {isLastRow && (
                <TouchableOpacity
                  onPress={() => setShowAll(false)}
                  style={Workorderstyles.newView}>
                  <Icon
                    name={Strings.UPARROW}
                    size={20}
                    color={Colors.black2}
                    style={Workorderstyles.imgLstIcon}
                  />
                </TouchableOpacity>
              )}
            </View>
          );
        })}

      {ImageModalVisible && <WoListImageModal
        ImageModal={() => { setImageModalVisible(false), setAttachApi([]) }}
        handleImage={ImageModalVisible}
        activeObject={WoImage || attachApi}
        workOrderAttachments={galleryAttachments}
        SetActiveObject={SetWoImage}
        Index={imageindex}
        handleImageIndex={handleImageIndex}
        HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
        AttachmentCloseModal={AttachmentCloseModal}
        deleteModal={deleteModal}
        attachmentItem={attachmentItem}
        TotalAttachmentsFilter={(name) => removeAttachment(name, { updateIndex: false })}
        specificStepItem={attachmentItem?.reference_id}
        navigation={navigation}
      />}
      {deleteModal && <AttachmentDeleteModal
      key={attachmentItem?.filename || 'modal'}
        AttachmentCloseModal={AttachmentCloseModal}
        deleteModal={deleteModal}
        attachmentItem={attachmentItem}
        TotalAttachmentsFilter={(name) => removeAttachment(name, { updateIndex: true })}
        specificStepItem={attachmentItem?.reference_id}
      />}
    </View>
  );
};

export default WoListAttachments;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    // padding: 4,
    paddingHorizontal: 4,
    marginBottom: 3,
  },
  excelandText: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE44, iconSize),
    width: increaseIconSize(IconSizes.SIZE44, iconSize),
    borderRadius: 2,
    // marginTop: 2,
    // margin: 2,
    // padding: 3,
    // marginLeft: 2,
  }),
  pdfwordIcon: iconSize => ({
    marginLeft: 3,
    height: increaseIconSize(IconSizes.SIZE48, iconSize),
    width: increaseIconSize(IconSizes.SIZE48, iconSize),
  }),
  audioImg: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE38, iconSize),
    width: increaseIconSize(IconSizes.SIZE38, iconSize),
  }),
  ellipsisText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 5,
    color: 'black',
  },
});
