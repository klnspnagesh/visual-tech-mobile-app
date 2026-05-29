import React  from 'react';
import {
  View,
  Modal,
  Pressable,
  Text,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import { pick, keepLocalCopy, types } from '@react-native-documents/picker';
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
import {PickerTypes} from '../../../utils/constants';
import Loader from '../../../utils/Loader';
import InternetConnectionCheck from '../../../components/molecules/InternetConnectionCheck';
import {useFontSize} from '../../../components/FontSizeContext';
import {generateUuidGlobal, Uuid} from '../../../services/Uuid';
import useIsConnected from '../../../components/atoms/useIsConnected';
import {checkWorkOrderAttachmentExists} from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import {MathTruncHandler} from '../../../components/MathTruncHandler';
import { requestPickerPermission } from '../../../components/Permissions/permissionPickerHelper';
import { launchImageLibrary } from 'react-native-image-picker';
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
  uploadProgress,
  uploadSpeed = 0,
  uploadMediaLabel = 'video',
  compressionProgress = 0,
  onPrepareVideo,
}) => {
  const {sono, custNo} = route?.params ? route?.params : route;
 
  const {fontSize, iconSize} = useFontSize();
  const [selectedDocument] = React.useState({});
  const [loading, setLoading] = React.useState(false);
  const uuid_id = Uuid();
  const isConnected = useIsConnected();
 
 
  const openDocumentPicker = async (type, mode) => {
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

 case PickerTypes.DOCUMENT: {
  // Signal the header to show "Preparing video" in its VideoUploadProgressModal.
  // State must live in the header — AttachPickerModal unmounts when the sheet
  // closes, so any local state here would be destroyed before it could render.
  // By setting this BEFORE launchImageLibrary, the header's modal is already
  // rendered when the user returns from the gallery picker, covering the
  // Android file-copy phase where launchImageLibrary blocks.
  if (Platform.OS !== 'ios') onPrepareVideo?.(true);
  handleAttachPickerModal();
  if (Platform.OS === 'ios') {
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  const galleryAttach = await launchImageLibrary({
    mediaType: 'mixed',
    selectionLimit: 10,
    includeBase64: false,
  });

  if (galleryAttach.didCancel) {
    onPrepareVideo?.(false);
    break;
  }

  // Filter out assets with no URI — these are cloud-only Google Photos that
  // failed to load (common when offline and the photo is not downloaded to device)
  const allAssets = galleryAttach.assets || [];
  let assets = allAssets.filter(a => !!a?.uri);
  const cloudSkipped = allAssets.length - assets.length;

  if (assets.length === 0) {
    onPrepareVideo?.(false);
    if (!isConnected && allAssets.length === 0) {
      Alert.alert(
        'No Photos Available',
        'The selected photos could not be loaded. Please select only photos that are downloaded and stored on your device.',
      );
    }
    break;
  }

  if (cloudSkipped > 0 && !isConnected) {
    Alert.alert(
      'Some Photos Skipped',
      `${cloudSkipped} photo(s) were skipped because they are only available in Google Photos cloud and cannot be accessed offline. Only device-stored photos will be uploaded.`,
    );
  }

  // Hard limit enforcement
  if (assets.length > 10) {
    Alert.alert('Limit exceeded', 'Maximum 10 files allowed. Extra files will be ignored.');
    assets = assets.slice(0, 10);
  }

  const videoAssets    = assets.filter(a => a.type?.includes('video/'));
  const nonVideoAssets = assets.filter(a => !a.type?.includes('video/'));

  // Video assets: handleimgChange in the header takes over isVideoUploading
  // from onPrepareVideo seamlessly — both set it to true.
  for (const asset of videoAssets) {
    await PostAttachmentMedia({
      ...asset,
      fileCopyUri: asset.uri,
      name: asset.fileName,
    });
  }

  // If no videos were selected (images only), reset the preparing state
  if (videoAssets.length === 0) {
    onPrepareVideo?.(false);
  }

  // Non-video assets: show loading spinner in-place
  const results = { success: [], failed: [] };
  if (nonVideoAssets.length > 0) {
    setLoading(true);
    try {
      for (let i = 0; i < nonVideoAssets.length; i++) {
        const asset = nonVideoAssets[i];
        const batchCtx = nonVideoAssets.length > 1
          ? { index: i, total: nonVideoAssets.length, isLast: i === nonVideoAssets.length - 1 }
          : null;
        try {
          await PostAttachmentMedia({
            ...asset,
            fileCopyUri: asset.uri,
            name: asset.fileName,
          }, batchCtx);
          results.success.push(asset.fileName || asset.name || 'file');
        } catch (error) {
          console.error(`Failed: ${asset.fileName}`, error?.message);
          results.failed.push(asset.fileName || asset.name || 'file');
          // If a mid-batch upload fails, ensure the modal is dismissed on the last file
          if (batchCtx?.isLast) {
            onPrepareVideo?.(false);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }

  if (results.failed.length > 0) {
    Alert.alert(
      'Upload Summary',
      `${results.success.length} uploaded successfully.\n${results.failed.length} failed: ${results.failed.join(', ')}`,
    );
  }

  break;
 }
case PickerTypes.PICKERAUDIO: {
  // iOS cannot present a UIDocumentPickerViewController over a visible RN Modal.
  // Dismiss the sheet first and wait for the dismiss animation before opening the picker.
  if (Platform.OS === 'ios') {
    handleAttachPickerModal();
    await new Promise(resolve => setTimeout(resolve, 300));
  }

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

  const allowedTypes = ['image/', 'audio/', 'video/', 'application/pdf', 'text/plain'];
  const allowedExtensions = ['pdf', 'txt', 'jpg', 'jpeg', 'png', 'mp3', 'mp4', 'mov', 'wav'];

  // Pre-filter so we know the valid batch size upfront for batchContext.
  const validFiles = [];
  const failedLabels = [];
  for (const file of res) {
    const mimeType = file.type || file.nativeType || '';
    const ext = file.name?.split('.').pop()?.toLowerCase();
    const isValid =
      allowedTypes.some(t => mimeType.startsWith(t) || mimeType === t) ||
      (ext && allowedExtensions.includes(ext));
    if (isValid) validFiles.push(file);
    else failedLabels.push(`${file.name} (unsupported type)`);
  }

  // On iOS the sheet is already dismissed; only show the in-modal spinner on Android.
  if (Platform.OS !== 'ios') setLoading(true);

  const audioResults = { success: [], failed: [...failedLabels] };

  for (let i = 0; i < validFiles.length; i++) {
    const file = validFiles[i];
    // batchContext lets handleimgChange keep the progress modal open for the
    // whole batch instead of cycling it on/off for each individual file.
    const batchCtx = validFiles.length > 1
      ? { index: i, total: validFiles.length, isLast: i === validFiles.length - 1 }
      : null;
    try {
      const [localCopy] = await keepLocalCopy({
        files: [{ uri: file.uri, fileName: file.name ?? 'fallbackName' }],
        destination: 'cachesDirectory',
      });
      await PostAttachmentMedia(
        { ...file, uri: localCopy.localUri, fileCopyUri: localCopy.localUri },
        batchCtx,
      );
      audioResults.success.push(file.name);
    } catch (error) {
      console.error(`Failed: ${file.name}`, error?.message);
      audioResults.failed.push(file.name);
    }
  }

  if (Platform.OS !== 'ios') {
    setLoading(false);
    handleAttachPickerModal();
    closeModal();
  }

  if (audioResults.failed.length > 0) {
    Alert.alert(
      'Upload Summary',
      `${audioResults.success.length} uploaded successfully.\n${audioResults.failed.length} failed: ${audioResults.failed.join(', ')}`,
    );
  }

  break;
}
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
 
 const PostAttachmentMedia = async (item, batchContext = null) => {
  const safeUri     = decodeURIComponent(item?.uri);
  const safeCopyUri = decodeURIComponent(item?.fileCopyUri || item?.uri);

  if (item?.type?.includes('video/')) {
    await handleimg('Video_Gallery', {...item, path: safeUri});
    return;
  }

  const uuidNo = await generateUuidGlobal();

  const localinpObj = {
    file_type:          item?.type,
    filename:           `${MathTruncHandler(selectedStep?.workorder_step_id)}_${item?.name.replace(/\s+/g, '_')}`,
    customer:           custNo,
    workorder:          sono,
    equipment:          0,
    workorder_workflow: selectedStep?.work_order_workflow_id,
    workorder_step:     MathTruncHandler(selectedStep?.workorder_step_id),
    file_path:          safeCopyUri,
  };

  const inpObj = {
    file_type:      item?.type,
    filename:       `${reference_id ?? uuid_id}_${item?.name.replace(/[^\w.-]/g, '_')}`,
    work_order_id:  sono ? sono : wonum,
    reference_id:   reference_id,
    reference_type: reference_type,
    uuid_uuid:      uuidNo,
    id:             uuidNo,
    isConnected:    isConnected,
    created_date:   `${new Date()}`,
    file_path:      safeCopyUri,
  };

  const ifFileExists = await checkWorkOrderAttachmentExists(
    inpObj.reference_id,
    inpObj.filename,
  );
  if (ifFileExists) {
    throw new Error(`File already exists: ${item?.name}`);
  }

  const img = {
    thumbnail:       safeCopyUri,
    'thumbnail-name': inpObj.filename,
    filename:        inpObj.filename,
    file_path:       safeCopyUri,
    original_file_path: safeCopyUri,
    file_type:       inpObj.file_type,
    attachment_type: inpObj.file_type,
    ...inpObj,
  };
  mediapicker === 'true' && handleMediaImg(inpObj);
  await handleimg(img, {...inpObj, ...img}, selectedStep, localinpObj, undefined, batchContext);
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
