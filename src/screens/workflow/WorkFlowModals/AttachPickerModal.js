import React  from 'react';
import {
  View,
  Modal,
  Pressable,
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
import {checkWorkOrderAttachmentExists} from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import {MathTruncHandler} from '../../../components/MathTruncHandler';
import { requestPickerPermission } from '../../../components/Permissions/permissionPickerHelper';
import { launchImageLibrary } from 'react-native-image-picker';
import ImageResizer from 'react-native-image-resizer';
import { useLoginDetailsStore } from '../../../store/globalStore';
import { VideoUploadProgressModal } from '../../../components/molecules/VideoUploadProgressModal';

 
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
  isVideoUploading,
  uploadProgress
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
      //  Ask for permission first
      const granted = await requestPickerPermission(type);
      if (!granted) return;
await new Promise(resolve => setTimeout(resolve, 300));
      let res;

      switch (type) {
        case PickerTypes.PICKERIMAGE:
          handleNextPageNavigation();
          break;

 case PickerTypes.DOCUMENT:
  const galleryAttach = await launchImageLibrary({
    mediaType: 'mixed',
    selectionLimit: 10,
    includeBase64: true,
  });

  const assets = galleryAttach.assets;
  if (!assets || assets.length === 0) break;
// ✅ HARD LIMIT ENFORCEMENT
if (assets.length > 10) {
  Alert.alert(
    'Limit exceeded',
    'Maximum 10 files allowed. Extra files will be ignored.'
  );

  assets = assets.slice(0, 10); 
}

// small delay so iOS unmounts modal
await new Promise(resolve => setTimeout(resolve, 300));
  setLoading(true);

  const results = { success: [], failed: [] };

  try {
    for (const asset of assets) {
      try {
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
              uri: resizedImage.uri,
              fileCopyUri: resizedImage.uri,
              name: resizedImage.name,
            },
            companyId,
          );
        } else {
          await PostAttachmentMedia(
            {
              ...asset,
              uri: asset.uri,
              fileCopyUri: asset.uri,
              name: asset.fileName,
            },
            companyId,
          );
        }

        results.success.push(asset.fileName || asset.name || 'file');
      } catch (error) {
        console.error(`Failed: ${asset.fileName}`, error?.message);
        results.failed.push(asset.fileName || asset.name || 'file');
      }
    }
  } finally {
    setLoading(false);
  }

  if (results.failed.length > 0) {
    Alert.alert(
      'Upload Summary',
      `${results.success.length} uploaded successfully.\n${results.failed.length} failed: ${results.failed.join(', ')}`,
    );
  }

  handleAttachPickerModal();
  closeModal();

  break;
case PickerTypes.PICKERAUDIO:
  res = await pick({
    type: [types.images, types.audio, types.video, types.pdf, types.plainText],
    allowMultiSelection: true,
    mode: 'import',
  });

  if (!res || res.length === 0) break;

  if (!Array.isArray(res)) {
    res = [res];
  }

  if (res.length > 10) {
    Alert.alert(
      'Limit exceeded',
      'Maximum 10 files allowed. Extra files will be ignored.'
    );

    res = res.slice(0, 10); 
  }

  const allowedTypes =['image/', 'audio/', 'video/', 'application/pdf', 'text/plain'];

  const allowedExtensions =['pdf', 'txt', 'jpg', 'jpeg', 'png', 'mp3', 'mp4', 'mov', 'wav'];

  setLoading(true);

  //  wrap entire upload loop in a Promise
  await new Promise(async (resolve) => {
    const audioResults = { success: [], failed: [] };

    for (const file of res) {
      try {
        const mimeType = file.type || file.nativeType || '';
        const extension = file.name?.split('.').pop()?.toLowerCase();

        const isValid =
          allowedTypes.some(t => mimeType.startsWith(t) || mimeType === t) ||
          (extension && allowedExtensions.includes(extension));

        if (!isValid) {
          audioResults.failed.push(`${file.name} (unsupported type)`);
          continue;
        }

        const [localCopy] = await keepLocalCopy({
          files: [{ uri: file.uri, fileName: file.name ?? 'fallbackName' }],
          destination: 'cachesDirectory',
        });

        await PostAttachmentMedia(
          {
            ...file,
            uri: localCopy.localUri,
            fileCopyUri: localCopy.localUri,
          },
          companyId,
        );

        audioResults.success.push(file.name);
      } catch (error) {
        console.error(`Failed: ${file.name}`, error?.message);
        audioResults.failed.push(file.name);
      }
    }

    resolve(audioResults); //  resolves only after ALL files processed
  }).then((audioResults) => {
    setLoading(false); //  hide loader only after all done

    if (audioResults.failed.length > 0) {
      Alert.alert(
        'Upload Summary',
        `${audioResults.success.length} uploaded successfully.\n${audioResults.failed.length} failed: ${audioResults.failed.join(', ')}`,
      );
    }

    //  close modal only after everything is done
    handleAttachPickerModal();
    closeModal();
  });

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
  const user = useLoginDetailsStore.getState()?.[Strings.EMPID];
  let base64Content = '';
  let base64Content_original = '';
  const safeUri = decodeURIComponent(item?.uri);
  const safeCopyUri = decodeURIComponent(item?.fileCopyUri || item?.uri);

  if (item?.type?.includes('image/')) {
    base64Content = await compressImagefun(safeCopyUri);
    base64Content_original = await originalImageCompressFun(safeCopyUri);
  } else if (item?.type?.includes('video/')) {
    await handleimg('Video_Gallery', {...item, path: safeUri});
    return;
  } else {
    try {
      base64Content = await RNFS.readFile(safeUri, 'base64');
    } catch (error) {}
  }

  const localinpObj = {
    file_type: item?.type,
    filename: `${MathTruncHandler(selectedStep?.workorder_step_id)}_${item?.name.replace(/\s+/g, '_')}`,
    content:
      safeCopyUri?.includes('.doc') ||
      safeCopyUri?.includes('.xls') ||
      safeCopyUri?.includes('.txt')
        ? safeCopyUri
        : safeUri,
    technician: typeof user === 'string' ? user : JSON.parse(user),
    customer: custNo,
    workorder: sono,
    equipment: 0,
    workorder_workflow: selectedStep?.work_order_workflow_id,
    workorder_step: MathTruncHandler(selectedStep?.workorder_step_id),
    file_path: safeCopyUri,
    compressed_uri: !item?.type?.includes('application/') && base64Content?.compressedUri,
  };

  if (!item?.type?.includes('application/')) {
    await storeLocalDeviceAttachments(
      localinpObj.filename,
      base64Content?.compressedUri,
    );
  }

  const inpObj = {
    file_type: item?.type,
    filename: `${reference_id ?? uuid_id}_${item?.name.replace(/[^\w.-]/g, '_')}`,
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
    created_date: `${new Date()}`,
  };

  const ifFileExists = await checkWorkOrderAttachmentExists(
    inpObj.reference_id,
    inpObj.filename,
  );

  if (ifFileExists) {
    //  throw so loop tracks it as failed
    throw new Error(`File already exists: ${item?.name}`);
  }

  //  wrap handleimg in a Promise so we await its full completion
  await new Promise((resolve, reject) => {
    try {
      let img = {
        thumbnail: `data:${inpObj.file_type};base64,${inpObj.content}`,
        'thumbnail-name': inpObj.filename,
        filename: inpObj?.filename,
        file_path: safeCopyUri,
        original_file_path: safeCopyUri,
        file_type: inpObj?.file_type,
        attachment_type: inpObj?.file_type,
        ...inpObj,
      };
      mediapicker === 'true' && handleMediaImg(inpObj);
      handleimg(img, {...inpObj, ...img}, selectedStep, localinpObj, companyId);
      resolve(); //  resolves after handleimg is called
    } catch (error) {
      reject(error);
    }
  });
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
        <Pressable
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
                  <Pressable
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
                  </Pressable>
                  <Pressable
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
                  </Pressable>
                  <Pressable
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
                  </Pressable>
                  <Pressable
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
                  </Pressable>
                </View>
              )}
            </View>
          </View>
        </Pressable>
         <VideoUploadProgressModal
          visible={isVideoUploading}
          progress={uploadProgress}/>
      </Modal>
    </View>
  );
};
const styles = StyleSheet.create({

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

  mainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: 'center',
  },
  txtStyles: fontSize => ({
    color: Colors.white,
    textAlign: alignProps.ITEMSCENTER,
  }),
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
