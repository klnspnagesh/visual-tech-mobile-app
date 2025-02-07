import React from 'react';
import {View, TouchableOpacity, Image, StyleSheet, Text} from 'react-native';
import FastImage from 'react-native-fast-image';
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

const WoListAttachments = ({
  data,
  imageViewExpanded,
  setimageViewExpanded,
  navigation,
}) => {
  const {fontSize, iconSize} = useFontSize();

  const [wolistImages, setwolistImages] = React.useState([]);

  const [showAll, setShowAll] = React.useState(false);

  React.useEffect(() => {
    if (data?.id) {
      fetchImagesapi(data.id);
    }
  }, [data?.id]);

  const fetchImagesapi = async woId => {
    try {
      const Woattachments = await getWoThumbnails(woId);
      setwolistImages(Woattachments);

      // Execute the background task asynchronously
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

          // Execute originalWoDownLoadAttachments in the background
          originalWoDownLoadAttachments(updatedAttachments);
        } catch (bgError) {}
      })();
    } catch (error) {}
  };

  // Function to handle background processing of attachments
  const originalWoDownLoadAttachments = async inputList => {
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
  };

  const showPdfFun = async data => {
    FileViewer.open(data.original_file_path)
      .then(() => {})
      .catch(error => {});
  };

  const openTextFile = async data => {
    try {
      // Open the .txt file using FileViewer or another method
      await FileViewer.open(data.original_file_path);
    } catch (error) {
      Alert.alert('Error', 'Unable to open the text file.');
    }
  };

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

  const firstRow = wolistImages?.data?.slice(0, 6);
  const remainingAttachments = wolistImages?.data?.slice(6);
  const numRows = Math.ceil(remainingAttachments?.length / 6);

  return (
    <View style={styles.container}>
      {/* First Row with 6 attachments + Ellipsis if more exist */}
      <View style={styles.row}>
        {firstRow?.map((it, index) => (
          <TouchableOpacity key={index} onPress={() => showPdfFun(it)}>
            {it?.file_type?.includes(PICK_MEDIA.IMAGE) && (
              <Image
                key={it?.id}
                source={{
                  uri: `data:${it?.file_type};base64,${it?.thumbnail_content}`,
                }}
                style={styles.pdfwordIcon(iconSize)}
                resizeMode="stretch"
              />
            )}

            {it?.file_type?.includes(PICK_MEDIA.PDF) && (
              <TouchableOpacity key={it.ID}>
                <Image
                  source={require('../../../assets/Images/pdfimg.jpg')}
                  style={styles.pdfwordIcon(iconSize)}
                />
              </TouchableOpacity>
            )}

            {it?.file_type?.includes(PICK_MEDIA.MSWORD) && (
              <TouchableOpacity key={it.ID} onPress={() => showPdfFun(it)}>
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
              <TouchableOpacity key={it.ID}>
                <Image
                  source={require('../../../assets/Images/videoimage.png')}
                  style={styles.excelandText(iconSize)}
                />
              </TouchableOpacity>
            )}

            {it?.file_type?.includes(PICK_MEDIA.AUDIO) && (
              <TouchableOpacity key={it.ID}>
                <Image
                  source={require('../../../assets/Images/audio.png')}
                  style={styles.excelandText(iconSize)}
                />
              </TouchableOpacity>
            )}

            {it?.file_type?.includes(PICK_MEDIA.TEXT) && (
              <TouchableOpacity key={it.ID}>
                <Image
                  source={require('../../../assets/Images/Notes.png')}
                  style={styles.excelandText(iconSize)}
                />
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        ))}

        {/* Ellipsis Button in the same row if there are more than 6 attachments */}
        {remainingAttachments?.length > 0 && !showAll && (
          <TouchableOpacity
            onPress={() => setShowAll(true)}
            style={Workorderstyles.newdotView}
            hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
            <Text style={styles.ellipsisText}>...</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Remaining Attachments (Only show if showAll is true) */}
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
                      <Image
                        key={it?.id}
                        source={{
                          uri: `data:${it?.file_type};base64,${it?.thumbnail_content}`,
                        }}
                        style={styles.pdfwordIcon(iconSize)}
                        resizeMode="stretch"
                      />
                    )}

                    {it?.file_type?.includes(PICK_MEDIA.PDF) && (
                      <TouchableOpacity key={it.ID}>
                        <Image
                          source={require('../../../assets/Images/pdfimg.jpg')}
                          style={styles.pdfwordIcon(iconSize)}
                        />
                      </TouchableOpacity>
                    )}

                    {it?.file_type?.includes(PICK_MEDIA.MSWORD) && (
                      <TouchableOpacity
                        key={it.ID}
                        onPress={() => showPdfFun(it)}>
                        <Image
                          source={require('../../../assets/Images/word.png')}
                          style={styles.pdfwordIcon(iconSize)}
                        />
                      </TouchableOpacity>
                    )}

                    {it?.file_type?.includes(PICK_MEDIA.EXCEL) && (
                      <TouchableOpacity
                        key={it.ID}
                        onPress={() => showPdfFun(it)}>
                        <Image
                          source={require('../../../assets/Images/excel.png')}
                          style={styles.excelandText(iconSize)}
                        />
                      </TouchableOpacity>
                    )}

                    {it?.file_type?.includes(PICK_MEDIA.VIDEO) && (
                      <TouchableOpacity key={it.ID}>
                        <Image
                          source={require('../../../assets/Images/videoimage.png')}
                          style={styles.excelandText(iconSize)}
                        />
                      </TouchableOpacity>
                    )}

                    {it?.file_type?.includes(PICK_MEDIA.AUDIO) && (
                      <TouchableOpacity key={it.ID}>
                        <Image
                          source={require('../../../assets/Images/audio.png')}
                          style={styles.excelandText(iconSize)}
                        />
                      </TouchableOpacity>
                    )}

                    {it?.file_type?.includes(PICK_MEDIA.TEXT) && (
                      <TouchableOpacity key={it.ID}>
                        <Image
                          source={require('../../../assets/Images/Notes.png')}
                          style={styles.excelandText(iconSize)}
                        />
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>
                ))}

                {/* Show "X Close" Button Beside the Last Item in the Last Row */}
                {isLastRow && (
                  // <TouchableOpacity
                  //   onPress={() => setShowAll(false)}
                  //   style={styles.closeButton}>
                  //   <Text style={styles.closeText}>X Close</Text>
                  // </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setShowAll(false)}
                    style={Workorderstyles.newView}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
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
