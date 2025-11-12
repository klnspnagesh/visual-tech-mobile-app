import React, {useEffect} from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
} from 'react-native';
import { pick, keepLocalCopy, types } from '@react-native-documents/picker';
import RNFS from 'react-native-fs';
import {
  FlexProps,
  alignProps,
  JustifyContentProps,
  ModalPositions,
  IconSizes,
  IconNames,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {WINDOWWIDTH, notesTagsTypes} from '../../../utils/constants';
import Strings from '../../../utils/Strings';
import Icon from 'react-native-vector-icons/Ionicons';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {PickerTypes} from '../../../utils/constants';
import Loader from '../../../utils/Loader';
import InternetConnectionCheck from '../../../components/molecules/InternetConnectionCheck';
import {storeLocalDeviceAttachments} from '../../../services/LocalDeviceStorage';
import {
  compressImagefun,
  compressVideoFun,
  originalImageCompressFun,
  originalVideoCompressFun,
} from '../../../components/organisms/CompressFunction';
import {useFontSize} from '../../../components/FontSizeContext';
import {generateUuidGlobal, Uuid} from '../../../services/Uuid';
import useIsConnected from '../../../components/atoms/useIsConnected';
import CheckPermissions, { requestPhotoLibraryPermission } from '../../../components/organisms/CheckPermissions';
import {checkWorkOrderAttachmentExists} from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import {MathTruncHandler} from '../../../components/MathTruncHandler';
import {
  PERMISSIONS,
  RESULTS,
  check,
} from 'react-native-permissions';
import { requestPickerPermission } from '../../../components/Permissions/permissionPickerHelper';
import { launchImageLibrary } from 'react-native-image-picker';
import ImageResizer from 'react-native-image-resizer';
import Exif from 'react-native-exif';
 
const AttachPickerModal = ({
  handleAttachPickerModal,
  handleAttachPickerCloseModal,
  route,
  selectedStep,
  handleimg,
  handleMediaImg,
  mediapicker,
  handleNextPageNavigation,
  handleVideoPageNavigation,
  reference_id,
  reference_type,
  wonum,
  attachmentPicker,
}) => {
  const {sono, custNo} = route?.params ? route?.params : route;
 
  const {fontSize, iconSize} = useFontSize();
  const [selectedDocument] = React.useState({});
  const [loading, setLoading] = React.useState(false);
  const uuid_id = Uuid();
  const isConnected = useIsConnected();
 
 
  const openDocumentPicker = async (type, mode) => {
    const companyId = await getUserFromStorageAsync('companyId');

    try {
      // ✅ Ask for permission first
      const granted = await requestPickerPermission(type);
      if (!granted) return;

      let res;

      switch (type) {
        case PickerTypes.PICKERIMAGE:
          handleNextPageNavigation();
          break;

        case PickerTypes.DOCUMENT:
          const galleryAttach = await launchImageLibrary({
            mediaType: 'mixed', // allows both images and videos
            selectionLimit: 1,
            includeBase64: true,  // 0 = unlimited selection
          });
          const asset = galleryAttach.assets[0];
          if (asset.type?.startsWith('image')) {
            const resizedImage = await ImageResizer.createResizedImage(
              asset.uri,
              asset.width,
              asset.height,
              'JPEG',
              80,
              0
            );
            await PostAttachmentMedia(
              {
                ...asset,
                uri: resizedImage.uri, // for RNFS.readFile fallback
                fileCopyUri: resizedImage.uri, // ✅ for compression functions
                name: resizedImage.name,
              },
              companyId,
            );
          }
          else {
            await PostAttachmentMedia(
              {
                ...asset,
                uri: asset.uri, // for RNFS.readFile fallback
                fileCopyUri: asset.uri, // ✅ for compression functions
                name: asset.fileName,
              },
              companyId,
            );
          }

          break;

        case PickerTypes.PICKERAUDIO:
          res = await pick({
            type:
              mode === 'gallery'
                ? [types.images] // Only images
                : [types.images, types.audio, types.video, types.pdf, types.plainText], // All files
          });

          const file = res[0];

          const [localCopy] = await keepLocalCopy({
            files: [{ uri: file.uri, fileName: file.name ?? 'fallbackName' }],
            destination: 'cachesDirectory',
          });

          // ✅ Extract MIME and extension
          const mimeType = file.type || file.nativeType || '';
          const extension = file.name?.split('.').pop()?.toLowerCase();

          // ✅ Allowed types
          const allowedTypes =
            mode === 'gallery'
              ? ['image/']
              : ['image/', 'audio/', 'video/', 'application/pdf', 'text/plain'];

          const allowedExtensions =
            mode === 'gallery'
              ? ['jpg', 'jpeg', 'png', 'heic', 'webp']
              : ['pdf', 'txt', 'jpg', 'jpeg', 'png', 'mp3', 'mp4', 'mov', 'wav'];

          // ✅ Validation
          const isValid =
            allowedTypes.some(t => mimeType.startsWith(t) || mimeType === t) ||
            (extension && allowedExtensions.includes(extension));

          if (isValid) {
            await PostAttachmentMedia(
              {
                ...file,
                uri: localCopy.localUri, // for RNFS.readFile fallback
                fileCopyUri: localCopy.localUri, // ✅ for compression functions
              },
              companyId,
            );
          } else {
            Alert.alert('Unsupported file', 'The selected file type is not allowed.');
          }
          break;

        case PickerTypes.PICKERVIDEO:
          handleVideoPageNavigation();
          break;

        default:
          break;
      }
    } catch (err) {
      console.error(err, 'eroerer');
    }
  };
 
 
  const closeModal = () => {
    if (selectedDocument) {
      handleAttachPickerModal();
    }
  };
 
  const PostAttachmentMedia = async (item, companyId) => {
    const uuidNo = await generateUuidGlobal();
    try {
      setLoading(true);
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const internet = await InternetConnectionCheck();
      let base64Content = '';
      let base64Content_original = '';
      let compressedUri = '';
      let Original_compressedUri = '';
      if (item?.type?.includes('image/')) {
        base64Content = await compressImagefun(item?.fileCopyUri);
        base64Content_original = await originalImageCompressFun(
          item?.fileCopyUri,
        );
      } else if (item?.type?.includes('video/')) {
        base64Content = await compressVideoFun(item?.fileCopyUri);
        base64Content_original = await originalVideoCompressFun(
          item?.fileCopyUri,
        );
      } else {
        try {
          base64Content = await RNFS.readFile(item?.uri, 'base64');
        } catch (error) {}
      }
 
      const localinpObj = {
        file_type: item?.type,
        filename: `${MathTruncHandler(
          selectedStep?.workorder_step_id,
        )}_${item?.name.replace(/\s+/g, '_')}`,
        content:
          item?.fileCopyUri?.includes('.doc') ||
          item?.fileCopyUri?.includes('.xls') ||
          item?.fileCopyUri?.includes('.txt')
            ? item?.fileCopyUri
            : item?.uri,
        technician: typeof user === 'string' ? user : JSON.parse(user),
        customer: custNo,
        workorder: sono,
        equipment: 0,
        workorder_workflow: selectedStep?.work_order_workflow_id,
        workorder_step: MathTruncHandler(selectedStep?.workorder_step_id),
        file_path: item?.fileCopyUri,
        compressed_uri:
          !item?.type?.includes('application/') && base64Content?.compressedUri,
      };
 
      let localfileattachmentscompressed = '';
      if (!item?.type?.includes('application/')) {
        localfileattachmentscompressed = await storeLocalDeviceAttachments(
          localinpObj.filename,
          base64Content?.compressedUri,
        );
      }
 
      const inpObj = {
        file_type: item?.type,
        filename: `${reference_id ?? uuid_id}_${item?.name.replace(
          /[^\w.-]/g,
          '_',
        )}`,
        content: base64Content?.base64 ? base64Content?.base64 : base64Content,
        work_order_id: sono ? sono : wonum,
        reference_id: reference_id,
        reference_type: reference_type,
        content_original: base64Content_original?.base64_original
          ? base64Content_original?.base64_original
          : '',
        uuid_uuid: uuidNo,
        id: uuidNo,
        isConnected: isConnected,
          created_date:`${new Date()}`
      };
      const ifFileExists = await checkWorkOrderAttachmentExists(
        inpObj.reference_id,
        inpObj.filename,
      );
      if (ifFileExists) {
        Alert.alert('File Already Exsits!');
        setLoading(false);
        handleAttachPickerModal();
        closeModal();
      } else {
        let img = {
          thumbnail: `data:${inpObj.file_type};base64,${inpObj.content}`,
          // thumbnail_original: `data:${inpObj.file_type};base64,${inpObj.content_original}`,
          'thumbnail-name': inpObj.filename,
          filename: inpObj?.filename,
          file_path: item?.fileCopyUri,
          original_file_path: item?.fileCopyUri,
          file_type: inpObj?.file_type,
          attachment_type: inpObj?.file_type,
          ...inpObj,
        };
        mediapicker === 'true' && handleMediaImg(inpObj);
        handleimg(
          img,
          {...inpObj, ...img},
          selectedStep,
          localinpObj,
          companyId,
        );
        setLoading(false);
        handleAttachPickerModal();
        closeModal();
      }
    } catch (error) {
      Alert.alert('Error', error?.message);
      setLoading(false);
    }
  };
 
 
  return (
    <View>
      <Modal
        visible={
          wonum !== undefined && sono === undefined
            ? attachmentPicker
            : handleAttachPickerCloseModal
        }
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
                    onPress={() => openDocumentPicker(PickerTypes.PICKERVIDEO)}>
                    <View style={styles.IconView}>
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.YOUTUBE}
                          color={Colors.PICKERVIDEO}
                          size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        />
                      </View>
                      <Text style={styles.txtStyles(fontSize)}>
                        {Strings.VIDEO}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openDocumentPicker(PickerTypes.DOCUMENT,'gallery')}>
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
                  <TouchableOpacity
                    onPress={() => openDocumentPicker(PickerTypes.PICKERAUDIO,'files')}>
                    <View style={styles.IconView}>
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.FOLDER}
                          size={increaseIconSize(IconSizes.LARGE, iconSize)}
                          style={{color: Colors.white}}
                        />
                      </View>
                      <Text style={styles.txtStyles(fontSize)}>
                        {Strings.FILES}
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
    width: '100%',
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
    justifyContent: JustifyContentProps.CONTENTCENTER,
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
export default AttachPickerModal;
