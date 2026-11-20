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


const FILE_PICKER_TYPES = [
  types.images,
  types.audio,
  types.video,
  types.pdf,
  types.plainText,
  types.csv,
  types.json,
  types.doc,
  types.docx,
  types.xls,
  types.xlsx,
  types.ppt,
  types.pptx,
  ...Platform.select({
    ios: [
      'public.html',
      'public.xml',
      'com.apple.mail.email',
      'public.calendar-event',
      'public.vcard',
      'public.rtf',
      'net.daringfireball.markdown',
      'public.tab-separated-values-text',
      'public.yaml',
      'public.log',
      'public.text',
    ],
    default: [
      'text/html',
      'text/xml',
      'application/xml',
      'message/rfc822',
      'text/calendar',
      'text/vcard',
      'text/x-vcard',
      'application/rtf',
      'text/rtf',
      'text/markdown',
      'text/tab-separated-values',
      'application/x-yaml',
      'application/yaml',
      'text/yaml',
      'text/x-yaml',
      'text/*',
      'application/octet-stream',
    ],
  }),
].flat();
const ANDROID_DOWNLOADS_DIRECTORY_URI =
  'content://com.android.externalstorage.documents/document/primary%3ADownload';
// OLD: import {theme} from '../../../theme';
import {theme, useThemeColors, Surface} from '../../../theme';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  FlexProps,
  alignProps,
  JustifyContentProps,
  ModalPositions,
  IconNames,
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
import { workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import { MIME_BY_EXT } from '../../../services/AttachmentServices';
import ModalHeader from '../../../components/molecules/ModalHeader';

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
  // Camera and Gallery only (no Video, no Files): for photos that are not
  // saved anywhere, such as an AI conversation with no work order.
  photosOnly = false,
}) => {
  const {sono, custNo} = route?.params ? route?.params : route;
 
  const {fontSize} = useFontSize();
  const themeColors = useThemeColors();
  const insets = useSafeAreaInsets();
  const optionCircle = [styles.viewStyles, {backgroundColor: themeColors.header}];
  const sheetBottomPad = {paddingBottom: 16 + (Platform.OS === 'ios' ? insets.bottom : 0)};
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
  // When offline on Android, Google Photos (if set as cloud media provider) will
  // show its own "Can't load some Photos" error while browsing the picker. Warn
  // the user with instructions to disable cloud media from within the picker.
  if (!isConnected && Platform.OS === 'android') {
    const proceed = await new Promise(resolve => {
      Alert.alert(
        'Cloud Photos Unavailable',
        'You\'re offline. To avoid errors, open the gallery ⋮ menu → Settings → Cloud media settings → "None".',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Open Gallery', onPress: () => resolve(true) },
        ],
      );
    });
    if (!proceed) break;
  }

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

  // When offline, also filter out cloud-backed assets whose URIs come from
  // Google Photos cloud (not locally downloaded). These have URIs like
  // content://com.google.android.apps.photos.contentprovider/...
  // Accessing them offline causes Google Photos to show its own error dialog.
  const isGooglePhotosCloudUri = uri =>
    typeof uri === 'string' && uri.includes('com.google.android.apps.photos');
  let cloudMediaSkipped = 0;
  if (!isConnected && Platform.OS === 'android') {
    const filtered = assets.filter(a => !isGooglePhotosCloudUri(a.uri));
    cloudMediaSkipped = assets.length - filtered.length;
    assets = filtered;
  }

  if (assets.length === 0) {
    onPrepareVideo?.(false);
    const totalSkipped = cloudSkipped + cloudMediaSkipped;
    if (!isConnected && totalSkipped > 0) {
      Alert.alert(
        'Files Not Available Offline',
        'The selected files are only available in Google Photos cloud and cannot be accessed without an internet connection.\n\nTo use locally stored files, go to your device Settings and change "Cloud media settings" to "None".',
      );
    } else if (!isConnected && allAssets.length === 0) {
      Alert.alert(
        'No Photos Available',
        'The selected photos could not be loaded. Please select only photos that are downloaded and stored on your device.',
      );
    }
    break;
  }

  if ((cloudSkipped > 0 || cloudMediaSkipped > 0) && !isConnected) {
    const totalSkipped = cloudSkipped + cloudMediaSkipped;
    Alert.alert(
      'Some Files Skipped',
      `${totalSkipped} file(s) were skipped because they are only available in Google Photos cloud and cannot be accessed offline.\n\nTo avoid this, go to your device Settings and change "Cloud media settings" to "None".`,
    );
  }

  // Hard limit enforcement
  if (assets.length > 10) {
    Alert.alert('Limit exceeded', 'Maximum 10 files allowed. Extra files will be ignored.');
    assets = assets.slice(0, 10);
  }

  const videoAssets    = assets.filter(a => a.type?.includes('video/'));
  const nonVideoAssets = assets.filter(a => !a.type?.includes('video/'));

  // Combine all assets into a single batch queue for unified progress tracking.
  // This ensures the modal stays open for the entire upload (videos + images),
  // not closing after videos finish.
  const batchAssets = [...videoAssets, ...nonVideoAssets];
  const results = { success: [], failed: [] };

  if (batchAssets.length > 0) {
    // Show loading only for non-video assets (videos show progress modal via isVideoUploading)
    if (nonVideoAssets.length > 0) {
      setLoading(true);
    }

    try {
      for (let i = 0; i < batchAssets.length; i++) {
        const asset = batchAssets[i];
        // Batch context: index and total span the ENTIRE batch (videos + images)
        const batchCtx = batchAssets.length > 1
          ? { index: i, total: batchAssets.length, isLast: i === batchAssets.length - 1 }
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
      if (nonVideoAssets.length > 0) {
        setLoading(false);
      }
      // Reset preparing state only after all files (videos + images) are done
      if (batchAssets.length > 0) {
        const hasFailedOrCompleted = results.success.length + results.failed.length === batchAssets.length;
        if (hasFailedOrCompleted) {
          onPrepareVideo?.(false);
        }
      }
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
    type: FILE_PICKER_TYPES,
    allowMultiSelection: true,
    mode: 'import',
    ...(Platform.OS === 'android' ? { initialDirectoryUrl: ANDROID_DOWNLOADS_DIRECTORY_URI } : {}),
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

  const allowedTypes = ['image/', 'audio/', 'video/', ...new Set(Object.values(MIME_BY_EXT))];
  const allowedExtensions = Object.keys(MIME_BY_EXT);

  // Pre-filter so we know the valid batch size upfront for batchContext.
  const validFiles = [];
  const failedLabels = [];
  for (const file of res) {
    const pickedType = file.type || file.nativeType || '';
    const ext = file.name?.split('.').pop()?.toLowerCase();
    const mimeType =
      (!pickedType || pickedType === 'application/octet-stream') && ext && MIME_BY_EXT[ext]
        ? MIME_BY_EXT[ext]
        : pickedType;
    const isValid =
      allowedTypes.some(t => mimeType.startsWith(t) || mimeType === t) ||
      (ext && allowedExtensions.includes(ext));
    if (isValid) validFiles.push({ ...file, type: mimeType });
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
    await handleimg('Video_Gallery', {...item, path: safeUri}, selectedStep, undefined, undefined, batchContext);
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
          testID={workflow_modal_test_ids.workflow_attach_picker_backdrop}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_attach_picker_backdrop}
          style={styles.modalContainer}
          activeOpacity={1}
          onPress={handleAttachPickerModal}>
          {/* OLD: <View style={styles.modalContent}> */}
          <View style={[styles.modalContent, sheetBottomPad]}>
            <ModalHeader
              title={Strings.ATTACH}
              centerTitle
              inset={{top: 0, horizontal: 20}}
              radius={50}
              titleStyle={styles.headerTitle}
            />
            {/* <View style={styles.header}> */}
            {/*   <Text style={styles.headerText}>{Strings.ATTACH}</Text> */}
            {/* </View> */}
            <View>
              {loading ? (
                <View style={styles.loadingStyle}>
                  <Loader />
                </View>
              ) : (
                <View style={styles.mainView}>
                  <Pressable
                    testID={workflow_modal_test_ids.workflow_attach_picker_camera}
                    style={styles.tile}
                    accessible={true}
                    accessibilityLabel={workflow_modal_test_ids.workflow_attach_picker_camera}
                    onPress={() => {
                      openDocumentPicker(PickerTypes.PICKERIMAGE);
                    }}>
                    <View style={styles.IconView}>
                      <View style={optionCircle}>
                        <Surface color={themeColors.header}>
                          <Icon
                            name={IconNames.CAMERA}
                            size={theme.iconSize.px25}
                            color={themeColors.headerText}
                          />
                        </Surface>
                      </View>
                      <Text style={styles.txtStyles(fontSize)} numberOfLines={1} maxFontSizeMultiplier={1.2} adjustsFontSizeToFit minimumFontScale={0.5}>
                        {Strings.CAMERA}
                      </Text>
                    </View>
                  </Pressable>
                  {!photosOnly ? (
                  <Pressable
                    testID={workflow_modal_test_ids.workflow_attach_picker_video}
                    style={styles.tile}
                    accessible={true}
                    accessibilityLabel={workflow_modal_test_ids.workflow_attach_picker_video}
                    onPress={() => openDocumentPicker(PickerTypes.PICKERVIDEO)}>
                    <View style={styles.IconView}>
                      <View style={optionCircle}>
                        <Surface color={themeColors.header}>
                          <Icon
                            name={IconNames.YOUTUBE}
                            color={themeColors.headerText}
                            size={theme.iconSize.px22}
                          />
                        </Surface>
                      </View>
                      <Text style={styles.txtStyles(fontSize)} numberOfLines={1} maxFontSizeMultiplier={1.2} adjustsFontSizeToFit minimumFontScale={0.5}>
                        {Strings.VIDEO}
                      </Text>
                    </View>
                  </Pressable>
                  ) : null}
                  <Pressable
                    testID={workflow_modal_test_ids.workflow_attach_picker_gallery}
                    style={styles.tile}
                    accessible={true}
                    accessibilityLabel={workflow_modal_test_ids.workflow_attach_picker_gallery}
                    onPress={() => openDocumentPicker(PickerTypes.DOCUMENT,'gallery')}>
                    <View style={styles.IconView}>
                      <View style={optionCircle}>
                        <Surface color={themeColors.header}>
                          <Icon
                            name={IconNames.GALLERYIMAGE}
                            size={theme.iconSize.px25}
                            color={themeColors.headerText}
                          />
                        </Surface>
                      </View>
                      <Text style={styles.txtStyles(fontSize)} numberOfLines={1} maxFontSizeMultiplier={1.2} adjustsFontSizeToFit minimumFontScale={0.5}>
                        {Strings.GALLERY}
                      </Text>
                    </View>
                  </Pressable>
                  {!photosOnly ? (
                  <Pressable
                    testID={workflow_modal_test_ids.workflow_attach_picker_files}
                    style={styles.tile}
                    accessible={true}
                    accessibilityLabel={workflow_modal_test_ids.workflow_attach_picker_files}
                    onPress={() => openDocumentPicker(PickerTypes.PICKERAUDIO,'files')}>
                    <View style={styles.IconView}>
                      <View style={optionCircle}>
                        <Surface color={themeColors.header}>
                          <Icon
                            name={IconNames.FOLDER}
                            size={theme.iconSize.px25}
                            color={themeColors.headerText}
                          />
                        </Surface>
                      </View>
                      <Text style={styles.txtStyles(fontSize)} numberOfLines={1} maxFontSizeMultiplier={1.2} adjustsFontSizeToFit minimumFontScale={0.5}>
                        {Strings.FILES}
                      </Text>
                    </View>
                  </Pressable>
                  ) : null}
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
    backgroundColor: Colors.white,
    minHeight: 150,
    width: '100%',
    paddingHorizontal: 20,
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
  },
  // Red header bar, pulled out over the sheet's horizontal padding (20) so it
  // runs edge to edge, with the sheet's top corner radius. The title is
  // centred so it stays clear of the rounded corners.
  header: {
    marginHorizontal: -20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
  },
  headerText: {
    textAlign: 'center',
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    // color: Colors.modalHeaderText,
  },
  // The sheet is dark, so the default near-black header title is unreadable.
  // Now the header bar is themed (ModalHeader, as on web), so its own computed
  // text colour applies instead.
  headerTitle: {
    // color: Colors.white,
  },
  viewStyles: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    // OLD: marginTop: 30,
    marginTop: 12,
    marginBottom: 6,
    height: 50,
    width: 50,
    borderRadius: 25,
  },

  mainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: 'center',
  },
  txtStyles: fontSize => ({
    color: Colors.black,
    textAlign: alignProps.ITEMSCENTER,
    // The tile's width, so a label grown with the text size shrinks to fit
    // it (numberOfLines + adjustsFontSizeToFit) instead of spilling past it.
    width: '100%',
  }),
  // The four options share the row equally. A fixed 100 each (400 in all)
  // was wider than many phones even before the text grew, and the outer
  // labels ran off the screen.
  tile: {
    flex: 1,
    minWidth: 0,
  },
  IconView: {
    alignItems: 'center',
    width: '100%',
    minHeight: 100,
    paddingHorizontal: 4,
  },
  loadingStyle: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
export default AttachPickerModal;
