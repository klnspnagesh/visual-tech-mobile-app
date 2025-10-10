import React, {useEffect} from 'react';
import {View, Modal, TouchableOpacity, Text, StyleSheet, Alert} from 'react-native';
import { pick, keepLocalCopy, types } from '@react-native-documents/picker';
import RNFS from 'react-native-fs';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../utils/Colors';
import {useFontSize} from '../../../../components/FontSizeContext';
import {
  compressImagefun,
  originalImageCompressFun,
} from '../../../../components/organisms/CompressFunction';
import Strings from '../../../../utils/Strings';
import {PickerTypes, WINDOWWIDTH} from '../../../../utils/constants';
import {storeLocalDeviceAttachments} from '../../../../services/LocalDeviceStorage';
import InternetConnectionCheck from '../../../../components/molecules/InternetConnectionCheck';
import Loader from '../../../../utils/Loader';
import {getUserFromStorageAsync} from '../../../../services/LocalStorage';
import {
  FlexProps,
  alignProps,
  JustifyContentProps,
  ModalPositions,
  IconSizes,
  IconNames,
  increaseIconSize,
} from '../../../../utils/Values';
import CheckPermissions, { requestPhotoLibraryPermission } from '../../../../components/organisms/CheckPermissions';
import { requestPickerPermission } from '../../../../components/Permissions/permissionPickerHelper';

const AttachPickerContactModal = ({
  handleAttachPickerModal,
  handleAttachPickerCloseModal,
  handleimg,
  handleNextPageNavigation,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [selectedDocument] = React.useState({});
  const [loading, setLoading] = React.useState(false);

const openDocumentPicker = async type => {
  const companyId = await getUserFromStorageAsync('companyId');

  try {
    // ✅ Ask for permission first
    const granted = await requestPickerPermission(type);
    if (!granted) return;

    let res;

    switch (type) {
      case PickerTypes.PICKERIMAGE:
        // Open camera or gallery next page
        handleNextPageNavigation();
        break;

      case PickerTypes.DOCUMENT:
        // ✅ Only allow image files
        res = await pick({
          type: [types.images],
        });

        if (!res?.length) return; // user cancelled

        const file = res[0];

        // ✅ Create local copy for RNFS/compression
        const [localCopy] = await keepLocalCopy({
          files: [{ uri: file.uri, fileName: file.name ?? 'fallbackName' }],
          destination: 'cachesDirectory',
        });

        // --- ✅ Validation: ensure it's a valid image ---
        const mimeType = file.type || '';
        const extension = file.name?.split('.').pop()?.toLowerCase();

        const allowedExtensions = ['jpg', 'jpeg', 'png', 'heic', 'webp'];
        const isValid =
          mimeType.startsWith('image/') ||
          (extension && allowedExtensions.includes(extension));

        if (!isValid) {
          Alert.alert(
            'Unsupported file type',
            `The selected file "${file.name}" is not an image.\n\nPlease choose a JPG, PNG, or HEIC file.`,
          );
          return;
        }
        // ✅ Upload/Store image
        await PostAttachmentMedia(
          {
            ...file,
            uri: localCopy.localUri, // for RNFS.readFile
            fileCopyUri: localCopy.localUri, // for compression
          },
          companyId,
        );

        break;

      default:
        console.warn('Unknown picker type:', type);
    }
  } catch (err) {
    Alert.alert('Error', 'Something went wrong while selecting the image.');
  }
};

  const closeModal = () => {
    if (selectedDocument) {
      handleAttachPickerModal();
    }
  };


  const PostAttachmentMedia = async (item, companyId) => {
    try {
      setLoading(true);
      let base64Content = '';
      let base64Content_original = '';
      let compressedUri = '';
      let Original_compressedUri = '';
      if (item.type.includes('image/')) {
        base64Content = await compressImagefun(item.fileCopyUri);
        base64Content_original = await originalImageCompressFun(
          item.fileCopyUri,
        );
      } else {
        try {
          base64Content = await RNFS.readFile(item.uri, 'base64');
        } catch (error) {}
      }

      const localinpObj = {
        file_type: item.type,
        filename: item.name,
        content:
          item.fileCopyUri.includes('.doc') ||
          item.fileCopyUri.includes('.xls') ||
          item.fileCopyUri.includes('.txt')
            ? item.fileCopyUri
            : item.uri,
        equipment: 0,
        file_path: item.fileCopyUri,
        compressed_uri:
          !item.type.includes('application/') && base64Content?.compressedUri,
      };

      let localfileattachmentscompressed = '';
      if (!item.type.includes('application/')) {
        localfileattachmentscompressed = await storeLocalDeviceAttachments(
          localinpObj.filename,
          base64Content?.compressedUri,
        );
      }

      const inpObj = {
        file_type: item?.type,
        filename: item.name,
        content: base64Content?.base64 ? base64Content?.base64 : base64Content,
        content_original: base64Content_original?.base64_original
          ? base64Content_original?.base64_original
          : '',
            created_date:`${new Date()}`
      };

      let img = {
        thumbnail: `data:${inpObj.file_type};base64,${inpObj.content}`,
        thumbnail_original: `data:${inpObj.file_type};base64,${inpObj.content_original}`,
        'thumbnail-name': inpObj.filename,
        filename: inpObj.filename,
        file_path: item.fileCopyUri,
        original_file_path: item.fileCopyUri,
        file_type: inpObj?.file_type,
      };

      handleimg(img);
      setLoading(false);
      handleAttachPickerModal();
      closeModal();
    } catch (error) {}
  };

  return (
    <View>
      <Modal
        visible={handleAttachPickerCloseModal}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        animationType={ModalPositions.FADE}>
        <TouchableOpacity
          style={styles.modalContainer}
          activeOpacity={1}
          onPress={handleAttachPickerModal}>
          <View style={styles.modalContent}>
            <View>
              {loading ? (
                <View style={styles.loadingStyle}>
                  <Loader />
                </View>
              ) : (
                <View style={styles.mainView}>
                  <TouchableOpacity
                    onPress={() => {
                      openDocumentPicker(PickerTypes.PICKERIMAGE);
                    }}>
                    <View style={styles.IconView}>
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.CAMERA}
                          size={increaseIconSize(IconSizes.LARGE, iconSize)}
                          style={{color: Colors.white}}
                        />
                      </View>
                      <Text style={styles.txtStyles(fontSize)}>
                        {Strings.CAMERA}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => openDocumentPicker(PickerTypes.DOCUMENT)}>
                    <View style={styles.IconView}>
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.DOCUMENT}
                          size={increaseIconSize(IconSizes.LARGE, iconSize)}
                          style={{color: Colors.white}}
                        />
                      </View>
                      <Text style={styles.txtStyles(fontSize)}>
                        {Strings.GALLERY}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  modalContainer: {
    flex: 1,
    justifyContent: JustifyContentProps.FLEXEND,
    backgroundColor: Colors.modalbgColor,
  },
  modalContent: {
    backgroundColor: Colors.PickerbgColor,
    height: 150,
    width: WINDOWWIDTH,
    paddingHorizontal: 20,
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
  },
  viewStyles: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 30,
    height: 50,
    width: 50,
    backgroundColor: Colors.black3,
    borderRadius: 25,
  },
  view2Styles: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 20,
    height: 50,
    width: 50,
    backgroundColor: Colors.black3,
    borderRadius: 25,
  },
  mainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    alignItems: 'center',
  },
  SecondmainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: 20,
  },
  SecondviewStyles: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 20,
    height: 50,
    width: 50,
    backgroundColor: Colors.black3,
    borderRadius: 25,
    marginLeft: 20,
  },
  txtStyles: fontSize => ({
    color: Colors.white,
    textAlign: alignProps.ITEMSCENTER,
  }),
  lstTxtStyle: {
    color: Colors.white,
    textAlign: alignProps.ITEMSCENTER,
    marginLeft: 20,
  },
  IconView: {
    alignItems: 'center',
    width: 100,
    height: 100,
  },
  loadingStyle: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
export default AttachPickerContactModal;
