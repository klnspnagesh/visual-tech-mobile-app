import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Pressable,
  Modal,
} from 'react-native';
import Colors from '../utils/Colors';
import Icon from 'react-native-vector-icons/Ionicons';
import { HandleModeChange } from '../utils/OrientationChange';
import { reportBugApi } from '../services/AuthService';
import ShowMessageModal from '../screens/workflow/WorkFlowModals/ShowMessageModal';
import {theme} from '../theme';
import { alignProps, FlexProps, IconNames, JustifyContentProps } from './Values';
import { pick, types, isCancel } from '@react-native-documents/picker';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import RNFS from 'react-native-fs';
import Strings from './Strings';
import WorkOrderErrorModal from '../screens/workorder/workorder/modals/WorkOrderErrorModal';
import { isDoc, isPdf, isText } from '../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import FileViewer from 'react-native-file-viewer';
import { SubNavigation } from '../navigation/SubNavigation';
import { PDFCOMVIEW, PickerTypes } from './constants';
import { utils_shared_test_ids } from './AutomationTestId';
import { requestPickerPermission } from '../components/Permissions/permissionPickerHelper';
import DynamicButton from '../components/DynamicButton';
import AttachIcon from '../assets/Images/AttachContent.svg';

const ReportBug = ({ navigation }) => {
  const orientation = HandleModeChange();
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [uploadedImages, setUploadedImages] = useState([]);
  const [uploadError, setUploadError] = useState('');
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [descHeight, setDescHeight] = useState(100);
  const [summaryError, setSummaryError] = useState(false);
  const [descriptionError, setDescriptionError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [errorModal, setErrorModal] = useState(false);
  const [modalErrors, setModalErrors] = useState([]);
  const [dynamicFieldErrors, setDynamicFieldErrors] = React.useState({});
  const [attachPickerVisible, setAttachPickerVisible] = useState(false);

  const isLandscape = orientation === 'LANDSCAPE';
  const containerWidth =  '95%';
  const inputHeight = isLandscape ? 40 : 50;
  async function uriToAttachment(uri, name, index) {
    try {
      let ext = '';
      if (name && name.includes('.')) {
        ext = name.substring(name.lastIndexOf('.')).toLowerCase();
      } else {
        ext = '.bin';
      }
      const filename = `attachment_${index + 1}${ext}`;
      const base64 = await RNFS.readFile(uri, 'base64');
      return { filename, base64 };
    } catch (error) {
      console.error('Error converting file to base64:', error);
      return null;
    }
  }
  async function preparePayload(summary, description, uploadedFiles) {
    const attachments = await Promise.all(
      uploadedFiles.map((file, index) =>
        uriToAttachment(file.uri, file.name, index)
      )
    );
    return {
      summary: summary.trim(),
      description: description.trim(),
      mode: 'MOBILE',
      attachments: attachments.filter(Boolean),
    };
  }
  const handleImageUpload = () => {
    setAttachPickerVisible(true);
  };

  const addPickedFiles = files => {
    if (!files.length) return;
    setUploadedImages(prev => [...prev, ...files]);
    setUploadError('');
  };

  const handleTakePhoto = async () => {
    setAttachPickerVisible(false);
    const granted = await requestPickerPermission(PickerTypes.PICKERIMAGE);
    if (!granted) return;
    const result = await launchCamera({ mediaType: 'photo', saveToPhotos: false });
    if (result.didCancel) return;
    if (result.errorCode) {
      setUploadError('Failed to capture photo.');
      return;
    }
    const files = (result.assets || [])
      .filter(a => !!a?.uri)
      .map(a => ({ uri: a.uri, name: a.fileName || 'photo.jpg', type: a.type || 'image/jpeg' }));
    addPickedFiles(files);
  };

  const handleTakeVideo = async () => {
    setAttachPickerVisible(false);
    const granted = await requestPickerPermission(PickerTypes.PICKERVIDEO);
    if (!granted) return;
    const result = await launchCamera({ mediaType: 'video', videoQuality: 'high', durationLimit: 180 });
    if (result.didCancel) return;
    if (result.errorCode) {
      setUploadError('Failed to capture video.');
      return;
    }
    const files = (result.assets || [])
      .filter(a => !!a?.uri)
      .map(a => ({ uri: a.uri, name: a.fileName || 'video.mp4', type: a.type || 'video/mp4' }));
    addPickedFiles(files);
  };

  const handlePickFromGallery = async () => {
    const granted = await requestPickerPermission(PickerTypes.DOCUMENT);
    if (!granted) return;
    setAttachPickerVisible(false);
    const result = await launchImageLibrary({ mediaType: 'mixed', selectionLimit: 10, includeBase64: false });
    if (result.didCancel) return;
    if (result.errorCode) {
      setUploadError('Failed to pick from gallery.');
      return;
    }
    const files = (result.assets || [])
      .filter(a => !!a?.uri)
      .map(a => ({ uri: a.uri, name: a.fileName || 'unknown', type: a.type || 'application/octet-stream' }));
    addPickedFiles(files);
  };

  const handlePickFiles = async () => {
    setAttachPickerVisible(false);
    try {
      const results = await pick({
        type: [
          types.images,
          types.pdf,
          types.doc,
          types.docx,
          types.plainText,
          types.video,
          types.audio,
        ],
        allowMultiSelection: true,
      });
      const files = results.map(res => ({
        uri: res.uri || res.fileCopyUri,
        name: res.name || 'unknown',
        type: res.type || 'application/octet-stream',
      }));
      addPickedFiles(files);
    } catch (err) {
      if (isCancel(err)) {
        console.error('isCancel', err);
      } else {
        console.error('DocumentPicker Error:', err);
        setUploadError('Failed to upload files.');
      }
    }
  };

  const handleRemoveImage = index => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleRemoveAllImages = () => {
    setUploadedImages([]);
    setUploadError('');
  };
  const HandleCloseErrorModal = () => {
    setErrorModal(false);
    setModalErrors([]);
    setDynamicFieldErrors({});
  };

  const handleErrorPress = (errorField) => {
  setErrorModal(false);

  if (errorField === 'Summary') {
    setSummaryError(true);
  }

  if (errorField === 'Description') {
    setDescriptionError(true);
  }
};


  const uploadBug = async () => {
    const trimmedSummary = summary.trim();
    const trimmedDescription = description.trim();
 
    let hasError = false;
    if (!trimmedSummary) {
      setSummaryError(true);
      hasError = true;
    } else {
      setSummaryError(false);
    }
    if (!trimmedDescription) {
      setDescriptionError(true);
      hasError = true;
    } else {
      setDescriptionError(false);
    }
    if (hasError) {
      const errors = {};

      if (!trimmedSummary) {
        errors.summary = 'Summary';
      }

      if (!trimmedDescription) {
        errors.description = 'Description';
      }

      setDynamicFieldErrors(errors);
      setModalErrors(Object.values(errors));

      setErrorModal(true);
      return;
    }
    try {
       setIsSubmitting(true);
      const payload = await
       preparePayload(
          trimmedSummary,
          trimmedDescription,
          uploadedImages,
        );
      const response = await reportBugApi(payload);
      if (response.success) {
         const bugId = response?.data?.key;
         setShowMessage(`Bug reported successfully!\nID: ${bugId}`);
      } else {
        throw new Error(response.message || 'API error');
      }
      setMessageModalVisible(true);
      setSummary('');
      setDescription('');
      setUploadedImages([]);
      setSummaryError(false);
      setDescriptionError(false);
    } catch (error) {
      const errorMsg = error.message || 'Failed to submit bug report.';
      setShowMessage(errorMsg);
      setMessageModalVisible(true);
    } finally {
    setIsSubmitting(false);
  }
  };
 
const openPreview = async (file, index) => {
  let rawUri = file?.uri;
  const safeType = file?.type || "";

  const isDocument =
    safeType.includes("pdf") ||
    safeType.includes("msword") ||
    safeType.includes("wordprocessingml") ||
    safeType.includes("text/") ||
    safeType.includes("xml") ||
    safeType.includes("zip") ||
    safeType.includes("json") ||
    safeType.includes("csv");

  if (isDocument) {
    try {
      let finalPath = rawUri;

      if (rawUri.startsWith("content://")) {
        const dest = `${RNFS.CachesDirectoryPath}/${file.name}`;
        await RNFS.copyFile(rawUri, dest);
        finalPath = "file://" + dest;
      }

      await FileViewer.open(finalPath, { showOpenWithDialog: true });
      return;
    } catch (err) {
      console.error("Document viewer error:", err);
    }
  }

  // ---------------------------
  // 2. DEFINE WHAT IS ALLOWED IN SWIPER
  // ---------------------------
  const isImage = safeType.startsWith("image/");
  const isVideo = safeType.startsWith("video/");
  const isAudio = safeType.startsWith("audio/"); // OPTIONAL – remove if not needed

  // Anything else → do NOT open swiper
  if (!isImage && !isVideo && !isAudio) {
    return;
  }

  // ---------------------------
  // 3. BUILD SWIPER ATTACHMENTS WITH ONLY ALLOWED TYPES
  // ---------------------------
  const filtered = uploadedImages.filter(x => {
    const t = x?.type || "";
    return (
      t.startsWith("image/") ||
      t.startsWith("video/") ||
      t.startsWith("audio/") // OPTIONAL
    );
  });

  let formattedAttachments = await Promise.all(
    filtered.map(async (x, i) => {
      let validUri = x.uri;

      if (validUri.startsWith("content://")) {
        try {
          const target = `${RNFS.CachesDirectoryPath}/${x.name}`;
          await RNFS.copyFile(validUri, target);
          validUri = "file://" + target;
        } catch (err) {}
      }

      return {
        attachment_name: x.name,
        filename: x.name,
        file_type: x.type || "application/octet-stream",
        original_file_path: validUri,
        thumbnail: validUri,
        id: i + 1,
        attachment_id: i + 1,
        local_id: i + 1,
      };
    })
  );

  const activeIndex = filtered.findIndex(x => x.uri === file.uri);
  const activeObject = formattedAttachments[activeIndex];

  navigation.navigate("WoListImageScreen", {
    activeObject,
    workOrderAttachments: formattedAttachments,
    Index: activeIndex,
    handleImageIndex: () => {},
    // HandleAttachmentDeleteModal: () => {},
    // AttachmentCloseModal: () => {},
    // deleteModal: false,
    // attachmentItem: {},
    deleteAttachment: () => {},
    TotalAttachmentsFilter: () => {},
    screenName: "ReportBugPreview",
    specificStepItem: null,
  });
};
  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Pressable
            testID={utils_shared_test_ids.report_bug_back}
            accessible={true}
            accessibilityLabel={utils_shared_test_ids.report_bug_back}
            onPress={() => navigation.goBack()}>
            <Icon name="close" size={theme.iconSize.base} color={Colors.black} style={{ paddingHorizontal: 10 }} />
          </Pressable>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            style={styles.title}>
            Report Technical Problem
          </Text>
          <Pressable
            testID={utils_shared_test_ids.report_bug_send}
            accessible={true}
            accessibilityLabel={utils_shared_test_ids.report_bug_send}
            onPress={uploadBug}
            disabled={isSubmitting}>
            {isSubmitting ? (
              <ActivityIndicator size="small" color={Colors.blue7} style={{ paddingHorizontal: 10 }} />
            ) : (
              <Icon name="send" size={theme.iconSize.sm} color={Colors.black} style={{ paddingHorizontal: 10 }} />
            )}
          </Pressable>
        </View>
 
        <View style={[styles.form, { width: containerWidth }]}>
          <View style={styles.field}>
            <Text style={styles.label}>
              Summary <Text style={{ color: Colors.red }}>*</Text>
            </Text>
            <TextInput
              testID={utils_shared_test_ids.report_bug_summary_input}
              accessible={true}
              accessibilityLabel={utils_shared_test_ids.report_bug_summary_input}
              style={[
                styles.input,
                { height: inputHeight },
                summaryError && { borderColor: Colors.red2 },
              ]}
              placeholder="Enter Summary"
              placeholderTextColor={Colors.black}
              value={summary}
              onChangeText={text => {
                setSummary(text);
                setSummaryError(false);
              }}
              maxLength={100}
              editable={!isSubmitting}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>
              Description <Text style={{ color: Colors.red }}>*</Text>
            </Text>
            <TextInput
              testID={utils_shared_test_ids.report_bug_description_input}
              accessible={true}
              accessibilityLabel={utils_shared_test_ids.report_bug_description_input}
              style={[
                styles.textarea,
                { height: descHeight },
                descriptionError && { borderColor: Colors.red2 },
              ]}
              placeholder="Enter Description"
              placeholderTextColor={Colors.black}
              value={description}
              onChangeText={text => {
                setDescription(text);
                setDescriptionError(false);
              }}
              multiline
              onContentSizeChange={e =>
                setDescHeight(Math.max(100, e.nativeEvent.contentSize.height))
              }
              editable={!isSubmitting}
            />
          </View>
          <View style={styles.uploadSection}>
            <Text style={styles.label}>Upload Screenshots</Text>
            {uploadError ? <Text style={styles.errorText}>{uploadError}</Text> : null}
            {uploadedImages.length > 0 && (
              <View style={styles.imageList}>
                {uploadedImages.map((file, index) => {
                  let preview;
 
                  if (file.type?.startsWith('image/')) {
                    preview = (
                      <Image
                        source={{ uri: file.uri }}
                        style={styles.thumbImage}
                      />
                    );
                  } else if (file.type?.startsWith('video/')) {
                    preview = (
                      <Image
                        source={require('../assets/Images/videoimage.png')}
                        style={styles.thumbImage}
                      />
                    );
                  } else if (file.type?.startsWith('audio/')) {
                    preview = (
                      <Image
                        source={require('../assets/Images/audio.png')}
                        style={styles.thumbImage}
                      />
                    );
                  } else if (file.type?.includes('pdf')) {
                    preview = (  <Image
                        source={require('../assets/Images/pdf-page.png')}
                        style={styles.thumbImage}
                      />);
                  } else {
                    preview = (  <Image
                        source={require('../assets/Images/Notes.png')}
                        style={styles.thumbImage}
                      />);
                  }

                  return (
                    <View key={index} style={{ margin: 5 }}>
                      <View style={{ position: 'relative', alignItems: 'center' }}>

                        <Pressable
                          testID={utils_shared_test_ids.report_bug_attachment_preview(index)}
                          accessible={true}
                          accessibilityLabel={utils_shared_test_ids.report_bug_attachment_preview(index)}
                          onPress={() => openPreview(file, index)}
                          style={styles.thumbWrapper}>
                          {preview}
                        </Pressable>
                        <Pressable
                          testID={utils_shared_test_ids.report_bug_attachment_remove(index)}
                          accessible={true}
                          accessibilityLabel={utils_shared_test_ids.report_bug_attachment_remove(index)}
                          onPress={() => handleRemoveImage(index)}
                          style={{
                            position: 'absolute',
                            top: -8,
                            right: -8,
                            backgroundColor: 'red',
                            borderRadius: 12,
                            padding: 2,
                          }}>
                          <Icon name="close" size={theme.iconSize.px14} color="white" />
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
            <DynamicButton
              testID={utils_shared_test_ids.report_bug_upload_images}
              accessible={true}
              accessibilityLabel={utils_shared_test_ids.report_bug_upload_images}
              title="Upload Images"
              Icon={AttachIcon}
              btnSizeValue={20}
              style={styles.uploadButton}
              onPress={handleImageUpload}
            />
 
            {uploadedImages.length > 0 && (
              <Pressable
                testID={utils_shared_test_ids.report_bug_remove_all}
                accessible={true}
                accessibilityLabel={utils_shared_test_ids.report_bug_remove_all}
                onPress={handleRemoveAllImages}
                style={styles.clearAllBtn}>
                <Text style={styles.clearAllText}>Remove All</Text>
              </Pressable>
            )}
          </View>
        </View>
        {/* Success Message Modal */}
        <ShowMessageModal
          handleMessageModal={() => {
            setMessageModalVisible(false);
            setShowMessage('');
            navigation.goBack();
          }}
          messageModalVisible={messageModalVisible}
          showMessage={showMessage}
          multipleActions={false}
          primaryResponseButton={Strings.BTNPOSITIVE}
        />
        {/* Dynamic Error Modal */}
        {errorModal && (
          <WorkOrderErrorModal
            errorModal={errorModal}
            HandleCloseErrorModal={HandleCloseErrorModal}
            dynamicFieldErrors={dynamicFieldErrors}
            modalErrors={modalErrors}
            onErrorPress={handleErrorPress}
          />
        )}
      </ScrollView>
      <Modal
        visible={attachPickerVisible}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        animationType={'fade'}>
        <Pressable
          testID={utils_shared_test_ids.report_bug_attach_picker_backdrop}
          accessible={true}
          accessibilityLabel={utils_shared_test_ids.report_bug_attach_picker_backdrop}
          style={styles.pickerModalContainer}
          onPress={() => setAttachPickerVisible(false)}>
          <View style={styles.pickerModalContent}>
            <Pressable
              testID={utils_shared_test_ids.report_bug_attach_picker_camera}
              accessible={true}
              accessibilityLabel={utils_shared_test_ids.report_bug_attach_picker_camera}
              onPress={handleTakePhoto}>
              <View style={styles.pickerIconView}>
                <View style={styles.pickerCircle}>
                  <Icon name={IconNames.CAMERA} size={theme.iconSize.lg} color={Colors.white} />
                </View>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.pickerLabel}>{Strings.CAMERA}</Text>
              </View>
            </Pressable>
            <Pressable
              testID={utils_shared_test_ids.report_bug_attach_picker_video}
              accessible={true}
              accessibilityLabel={utils_shared_test_ids.report_bug_attach_picker_video}
              onPress={handleTakeVideo}>
              <View style={styles.pickerIconView}>
                <View style={styles.pickerCircle}>
                  <Icon name={IconNames.YOUTUBE} size={theme.iconSize.base} color={Colors.PICKERVIDEO} />
                </View>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.pickerLabel}>{Strings.VIDEO}</Text>
              </View>
            </Pressable>
            <Pressable
              testID={utils_shared_test_ids.report_bug_attach_picker_gallery}
              accessible={true}
              accessibilityLabel={utils_shared_test_ids.report_bug_attach_picker_gallery}
              onPress={handlePickFromGallery}>
              <View style={styles.pickerIconView}>
                <View style={styles.pickerCircle}>
                  <Icon name={IconNames.DOCUMENT} size={theme.iconSize.lg} color={Colors.white} />
                </View>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.pickerLabel}>{Strings.GALLERY}</Text>
              </View>
            </Pressable>
            <Pressable
              testID={utils_shared_test_ids.report_bug_attach_picker_files}
              accessible={true}
              accessibilityLabel={utils_shared_test_ids.report_bug_attach_picker_files}
              onPress={handlePickFiles}>
              <View style={styles.pickerIconView}>
                <View style={styles.pickerCircle}>
                  <Icon name={IconNames.FOLDER} size={theme.iconSize.lg} color={Colors.white} />
                </View>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.pickerLabel}>{Strings.FILES}</Text>
              </View>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};
export default ReportBug;
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white },
  scrollContent: { flexGrow: 1, },
  header: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: Colors.blue7,
    width: '100%',
  },
  title: {flexShrink: 1, fontSize: theme.fontSize.lg,fontWeight: '600',color:Colors.black},
  form: {marginTop: 20,alignSelf: 'center'},
  field: {marginBottom: 16},
  label: {fontSize: theme.fontSize.sm, fontWeight: '600', color: Colors.black, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: Colors.gray3,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: Colors.white,
    width:'100%',
  },
  textarea: {
    borderWidth: 1,
    borderColor: Colors.gray3,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: Colors.white,
    textAlignVertical: 'top',
  },
  uploadSection: { marginTop: 16 },
  imageList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  // Matches WoListAttachments' imageShadow card look exactly (border + elevation).
  thumbWrapper: {
    backgroundColor: Colors.white,
    borderRadius: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 2,
    elevation: 4,
  },
  thumbImage: { width: 44, height: 44, borderRadius: 2 },
  uploadButton: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    width: '100%',
    minHeight: 44,
    borderWidth: 1,
    // borderColor: Colors.gray3,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    // DynamicButton paints the tenant's button colour, as on web.
    // backgroundColor: Colors.white,
    marginTop: 12,
  },
  clearAllBtn: { marginTop: 8, alignSelf: 'flex-end' },
  clearAllText: { fontSize: theme.fontSize.xs, color: Colors.gray5, textDecorationLine: 'underline' },
  errorText: { color: Colors.red2, fontSize: theme.fontSize.xs, marginTop: 4 },
  pickerModalContainer: {
    flex: 1,
    justifyContent: JustifyContentProps.FLEXEND,
    backgroundColor: Colors.modalbgColor,
  },
  pickerModalContent: {
    backgroundColor: Colors.PickerbgColor,
    minHeight: 150,
    width: '100%',
    paddingHorizontal: 20,
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: 'center',
  },
  pickerIconView: { alignItems: 'center', width: 100, minHeight: 100 },
  pickerCircle: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 30,
    height: 50,
    width: 50,
    backgroundColor: Colors.black3,
    borderRadius: 25,
  },
  pickerLabel: { color: Colors.white, textAlign: alignProps.ITEMSCENTER },
});
 