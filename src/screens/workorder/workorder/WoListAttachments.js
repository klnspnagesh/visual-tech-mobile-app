import React from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  StyleSheet,
  Text,
  Alert,
} from 'react-native';
import {FlexProps, IconSizes, increaseIconSize} from '../../../utils/Values';
import Workorderstyles from './WorkorderStyles';
import {PICK_MEDIA} from '../../../utils/constants';
import FileViewer from 'react-native-file-viewer';
import {useFontSize} from '../../../components/FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  getWoOriginalImages,
  getWoThumbnails,
  WolistdownloadAttachmentsAsync,
} from '../../../services/AuthService';
import {storeLocalDeviceAttachments} from '../../../services/LocalDeviceStorage';
import {insertAttachment} from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {WoListImageModal} from '../modals/wolistimagemodal/WoListImageModal';
import db from '../../../sqlDatabase/SqliteMainDb';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import InternetConnectionCheck from '../../../components/molecules/InternetConnectionCheck';
import {EventRegister} from 'react-native-event-listeners';
import useIsConnected from '../../../components/atoms/useIsConnected';

const WoListAttachments = ({
  data,
  imageViewExpanded,
  setimageViewExpanded,
  navigation,
  attachmentList,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const isConnected = useIsConnected();

  const [wolistImages, setwolistImages] = React.useState([]);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [showAll, setShowAll] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageindex, setImageindex] = React.useState(0);
  const [woAttachments, setWOAttachments] = React.useState([]);
  const isConnected = useIsConnected();
  

  const getAttachemetnsList = React.useCallback(async () => {
    // const downloadcount = await getUserFromStorageAsync('DownloadCount');
    // const network = await InternetConnectionCheck();
    // if (network && (downloadcount < 1 || downloadcount === undefined)) {
    //   // if (data?.id) {
    //   fetchImagesapi(data.id);
    //   // }
    // } else {
    if (attachmentList?.length > 0) {
      const res = {
        success: true,
        data: attachmentList,
        reason: '',
      };
      setwolistImages(res);
    } else if (!isConnected) {
      const res = {
        success: true,
        data: attachmentList,
        reason: '',
      };
      setwolistImages(res);
    } else {
      fetchImagesapi(data.id);
    }
    // }
  }, [attachmentList, data.id]);

  React.useEffect(() => {
    getAttachemetnsList();
  }, [attachmentList, getAttachemetnsList ,ContextData.attachmentTableUpdate]);

  const fetchImagesapi = async woId => {
    try {
      const Woattachments = await getWoThumbnails(woId);

      setwolistImages(Woattachments);

      (async () => {
        try {
          const originalImagesOfWo = await getWoOriginalImages(woId);

          const updatedAttachments = Woattachments.data.map(attachment => {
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

          originalWoDownLoadAttachments(updatedAttachments, woId);
        } catch (bgError) {}
      })();
    } catch (error) {}
  };

  const originalWoDownLoadAttachments = async (inputList, woId) => {
    try {
      for (const attachment of inputList) {
        const localFileThumbnail = await storeLocalDeviceAttachments(
          attachment.filename,
          attachment.thumbnail_content,
        );

        const localFileOriginal = await storeLocalDeviceAttachments(
          'original_' + attachment.filename,
          attachment.content,
        );

        const attachmentsUpload = await insertAttachment(
          attachment,
          localFileThumbnail,
          localFileOriginal,
        );
      }
    } catch (error) {}
    // finally {
    //   const lastWorkorder = await getUserFromStorageAsync('LastWorkorder');
    //   // This will always execute after the try/catch block
    //   if (woId === lastWorkorder) {

    //     EventRegister.emit('LASTWORKORDER', false);
    //     // Perform any additional actions needed for woId
    //   }
    // }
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
                attachment_name: results.rows.item(i).filename,
                attachment_type: results.rows.item(i).file_type,
                company_id: results.rows.item(i).sponsor_id,
                customer_id: results.rows.item(i).customer_id,
                equipment_id: results.rows.item(i).equipment_id,
                file_type: results.rows.item(i).file_type,
                id: results.rows.item(i).id,
                technician_id: results.rows.item(i).technician_id,
                file_path: results.rows.item(i).path_url,
                original_file_path: results.rows.item(i).original_path_url,
                // thumbnail_name : results.rows.item(i).filename,
                // thumbnail: `data:${
                //   results.rows.item(i).file_type
                // };base64,${content_type_compressed}`,
                // workorder_id: results.rows.item(i).workorder_id,
                workorder_id: results.rows.item(i).work_order_id,
                workorder_step_id: results.rows.item(i).workorder_step_id,
                workorder_workflow_id:
                  results.rows.item(i).workorder_workflow_id,

                // thumbnail: content_type_compressed,
                // Original: content_type_original,
              });
              // attachments.push(results.rows.item(i)); // Push each row into array
            }
            setWOAttachments(attachments);
            resolve(attachments); // Return the array
          },
          error => {
            console.error('Error fetching attachments:', error);
            reject(error);
          },
        );
      });
    });
  };
  const showPdfFun = async (AttachObj, index) => {
    const attacahList = await getAttachementsFromLocalDB(
      AttachObj?.work_order_id
        ? AttachObj?.work_order_id
        : AttachObj?.workorder_id,
    );
    if (AttachObj?.file_type.includes(PICK_MEDIA.IMAGE)) {
      setImageModalVisible(true);
      setImageindex(index);

      SetWoImage(attacahList[index]);
    } else {
      FileViewer.open(AttachObj.original_file_path)
        .then(() => {})
        .catch(error => {});
    }
  };

  const handleImageIndex = activeIndex => {
    setImageindex(activeIndex);
    if (woAttachments.length > 0) {
      SetWoImage(woAttachments[activeIndex]);
    } else {
      SetWoImage(wolistImages[activeIndex]);
    }
  };



  const firstRow = wolistImages?.data?.slice(0, 6);
  console.log(firstRow, 'firstRow999r')
  const remainingAttachments = wolistImages?.data?.slice(6);
  const numRows = Math.ceil(remainingAttachments?.length / 6);

  return (
    <View>
      {/* First Row with 6 attachments + Ellipsis if more exist */}
      <View style={styles.row}>
        {firstRow?.map((it, index) => (
          <View>
            {it?.file_type?.includes(PICK_MEDIA.IMAGE) && (
              <TouchableOpacity
                key={index}
                onPress={() => showPdfFun(it, index)}>
                <Image
                  key={it?.id}
                  source={{
                    uri: it?.thumbnail_content
                      ? `data:${it?.file_type};base64,${it?.thumbnail_content}`
                      : `file://${it?.file_path}`,
                  }}
                  style={styles.pdfwordIcon(iconSize)}
                  resizeMode="stretch"
                />
              </TouchableOpacity>
            )}

            {it?.file_type?.includes(PICK_MEDIA.PDF) && (
              <TouchableOpacity
                key={index}
                onPress={() => showPdfFun(it, index)}>
                <Image
                  source={require('../../../assets/Images/pdfimg.jpg')}
                  style={styles.pdfwordIcon(iconSize)}
                />
              </TouchableOpacity>
            )}

            {it?.file_type?.includes(PICK_MEDIA.MSWORD) && (
              <TouchableOpacity
                key={index}
                onPress={() => showPdfFun(it, index)}>
                <Image
                  source={require('../../../assets/Images/word.png')}
                  style={styles.pdfwordIcon(iconSize)}
                />
              </TouchableOpacity>
            )}

            {it?.file_type?.includes(PICK_MEDIA.EXCEL) && (
              <TouchableOpacity key={it.ID} onPress={() => showPdfFun(it)}>
                <Image
                  source={require('../../../assets/Images/excel.png')}
                  style={styles.excelandText(iconSize)}
                />
              </TouchableOpacity>
            )}

            {it?.file_type?.includes(PICK_MEDIA.VIDEO) && (
              <TouchableOpacity
                key={index}
                onPress={() => showPdfFun(it, index)}>
                <Image
                  source={require('../../../assets/Images/videoimage.png')}
                  style={styles.excelandText(iconSize)}
                />
              </TouchableOpacity>
            )}

            {it?.file_type?.includes(PICK_MEDIA.AUDIO) && (
              <TouchableOpacity
                key={index}
                onPress={() => showPdfFun(it, index)}>
                <Image
                  source={require('../../../assets/Images/audio.png')}
                  style={styles.excelandText(iconSize)}
                />
              </TouchableOpacity>
            )}

            {it?.file_type?.includes(PICK_MEDIA.TEXT) && (
              <TouchableOpacity
                key={index}
                onPress={() => showPdfFun(it, index)}>
                <Image
                  source={require('../../../assets/Images/Notes.png')}
                  style={styles.excelandText(iconSize)}
                />
              </TouchableOpacity>
            )}
          </View>
        ))}

        {remainingAttachments?.length > 0 && !showAll && (
          <TouchableOpacity
            onPress={() => setShowAll(true)}
            style={Workorderstyles.newdotView}
            hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
            <Text style={styles.ellipsisText}>...</Text>
          </TouchableOpacity>
        )}
      </View>

      {showAll && (
        <>
          {Array.from({length: numRows}).map((_, rowIndex) => {
            const rowItems = remainingAttachments?.slice(
              rowIndex * 6,
              rowIndex * 6 + 6,
            );
            const isLastRow = rowIndex === numRows - 1;

            return (
              <View key={rowIndex} style={styles.row}>
                {rowItems.map((it, index) => (
                  <TouchableOpacity key={index} onPress={() => showPdfFun(it)}>
                    {it?.file_type?.includes(PICK_MEDIA.IMAGE) && (
                      <TouchableOpacity
                        key={index}
                        onPress={() => showPdfFun(it)}>
                        <Image
                          key={it?.id}
                          // source={{
                          //   uri: `data:${it?.file_type};base64,${it?.thumbnail_content}`,
                          // }}
                          source={{
                            uri: it?.thumbnail_content
                              ? `data:${it?.file_type};base64,${it?.thumbnail_content}`
                              : `file://${it?.file_path}`,
                          }}
                          style={styles.pdfwordIcon(iconSize)}
                          resizeMode="stretch"
                        />
                      </TouchableOpacity>
                    )}

                    {it?.file_type?.includes(PICK_MEDIA.PDF) && (
                      <TouchableOpacity
                        key={index}
                        onPress={() => showPdfFun(it)}>
                        <Image
                          source={require('../../../assets/Images/pdfimg.jpg')}
                          style={styles.pdfwordIcon(iconSize)}
                        />
                      </TouchableOpacity>
                    )}

                    {it?.file_type?.includes(PICK_MEDIA.MSWORD) && (
                      <TouchableOpacity
                        key={index}
                        onPress={() => showPdfFun(it)}>
                        <Image
                          source={require('../../../assets/Images/word.png')}
                          style={styles.pdfwordIcon(iconSize)}
                        />
                      </TouchableOpacity>
                    )}

                    {it?.file_type?.includes(PICK_MEDIA.EXCEL) && (
                      <TouchableOpacity
                        key={index}
                        onPress={() => showPdfFun(it)}>
                        <Image
                          source={require('../../../assets/Images/excel.png')}
                          style={styles.excelandText(iconSize)}
                        />
                      </TouchableOpacity>
                    )}

                    {it?.file_type?.includes(PICK_MEDIA.VIDEO) && (
                      <TouchableOpacity
                        key={index}
                        onPress={() => showPdfFun(it)}>
                        <Image
                          source={require('../../../assets/Images/videoimage.png')}
                          style={styles.excelandText(iconSize)}
                        />
                      </TouchableOpacity>
                    )}

                    {it?.file_type?.includes(PICK_MEDIA.AUDIO) && (
                      <TouchableOpacity
                        key={index}
                        onPress={() => showPdfFun(it)}>
                        <Image
                          source={require('../../../assets/Images/audio.png')}
                          style={styles.excelandText(iconSize)}
                        />
                      </TouchableOpacity>
                    )}

                    {it?.file_type?.includes(PICK_MEDIA.TEXT) && (
                      <TouchableOpacity
                        key={index}
                        onPress={() => showPdfFun(it)}>
                        <Image
                          source={require('../../../assets/Images/Notes.png')}
                          style={styles.excelandText(iconSize)}
                        />
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>
                ))}

                {isLastRow && (
                  <TouchableOpacity
                    onPress={() => setShowAll(false)}
                    style={Workorderstyles.newView}
                    // hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}
                  >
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
        </>
      )}
      <WoListImageModal
        ImageModal={() => setImageModalVisible(false)}
        handleImage={ImageModalVisible}
        activeObject={WoImage}
        // customerNum={CustNo}
        workOrderAttachments={woAttachments}
        SetActiveObject={SetWoImage}
        Index={imageindex}
        handleImageIndex={handleImageIndex}
      />
    </View>
  );
};

export default WoListAttachments;
const styles = StyleSheet.create({
  mainView: {flexDirection: FlexProps.DIRECTIONROW},
  pdfwordIcon: iconSize => ({
    marginLeft: 3,
    height: increaseIconSize(IconSizes.SIZE48, iconSize),
    width: increaseIconSize(IconSizes.SIZE48, iconSize),
  }),
  excelandText: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE45, iconSize),
    width: increaseIconSize(IconSizes.SIZE45, iconSize),
    marginTop: 3,
    marginLeft: 3,
    borderRadius: 5,
  }),
  audioImg: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE38, iconSize),
    width: increaseIconSize(IconSizes.SIZE38, iconSize),
  }),
  container: {marginTop: 10},
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    // justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
  },
  icon: iconSize => ({
    width: iconSize + 40,
    height: iconSize + 40,
    margin: 5,
  }),
  ellipsisButton: {
    paddingVertical: 5,
    paddingHorizontal: 15,
    borderRadius: 5,
    backgroundColor: '#ddd',
    marginLeft: 5, // Keeps it aligned with the images
  },
  ellipsisText: {
    fontSize: 25,
    fontWeight: 'bold',
    marginTop: 5,
    color: 'black',
  },
  closeButton: {
    paddingVertical: 5,
    paddingHorizontal: 15,
    borderRadius: 5,
    backgroundColor: '#ddd',
    marginLeft: 5, // Aligns it with the images
  },
  pdfwordIcon: iconSize => ({
    marginLeft: 3,
    height: increaseIconSize(IconSizes.SIZE48, iconSize),
    width: increaseIconSize(IconSizes.SIZE48, iconSize),
  }),
  excelandText: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE45, iconSize),
    width: increaseIconSize(IconSizes.SIZE45, iconSize),
    marginTop: 3,
    marginLeft: 3,
    borderRadius: 5,
  }),
  audioImg: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE38, iconSize),
    width: increaseIconSize(IconSizes.SIZE38, iconSize),
  }),
  closeText: {fontSize: 14, fontWeight: 'bold'},
});
