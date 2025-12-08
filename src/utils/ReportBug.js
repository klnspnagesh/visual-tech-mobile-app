import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import Colors from '../utils/Colors';
import Icon from 'react-native-vector-icons/Ionicons';
import { HandleModeChange } from '../utils/OrientationChange';
import { SafeAreaView } from 'react-native-safe-area-context';
import { reportBugApi } from '../services/AuthService';
import ShowMessageModal from '../screens/workflow/WorkFlowModals/ShowMessageModal';
import { alignProps, FlexProps, FontsFamily, JustifyContentProps } from './Values';
import { pick, types, isCancel } from '@react-native-documents/picker';
import RNFS from 'react-native-fs';
import Workorderstyles from '../screens/workorder/workorder/WorkorderStyles';
import Strings from './Strings';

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
    const [reportId, setreportId] = useState({});

  const isLandscape = orientation === 'LANDSCAPE';
  const containerWidth = isLandscape ? '70%' : '95%';
  const inputHeight = isLandscape ? 40 : 50;

async function uriToAttachment(uri, name, index) {
  try {
    let ext = '';
    if (name && name.includes('.')) {
      ext = name.substring(name.lastIndexOf('.')).toLowerCase();
    } else {
      ext = '.bin'; // fallback for unknown files
    }

    // Build filename
    const filename = `attachment_${index + 1}${ext}`;

    // Convert to base64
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

const handleImageUpload = async () => {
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
      type: res.type || 'unknown',
    }));

    setUploadedImages(prev => [...prev, ...files]);
    setUploadError('');
  } catch (err) {
    if (isCancel(err)) {
      console.log('User cancelled picker');
    } else {
      console.error('DocumentPicker Error:', err);
      setUploadError('Failed to upload files.');
    }
  }
};



  const handleRemoveImage = index => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  // Remove all images
  const handleRemoveAllImages = () => {
    setUploadedImages([]);
    setUploadError('');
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
      setShowMessage('Please fill all required fields.');
      setMessageModalVisible(true);
      return;
    }
    try {
       setIsSubmitting(true);
      const payload = await preparePayload(trimmedSummary, trimmedDescription, uploadedImages);
      const response = await reportBugApi(payload);
      if (response.success) {
         const bugId = response?.data?.key; 
         setShowMessage(`Bug reported successfully!\nID: ${bugId}`);
      } 
      else {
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
    }
    finally {
    setIsSubmitting(false);
  }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="close" size={24} color={Colors.black} style={{ paddingHorizontal: 10 }} />
          </TouchableOpacity>
          <Text style={styles.title}>Report Technical Problem</Text>
          <TouchableOpacity onPress={uploadBug} disabled={isSubmitting}>
            {isSubmitting ? (
              <ActivityIndicator size="small" color={Colors.blue7} style={{ paddingHorizontal: 10 }} />
            ) : (
              <Icon name="send" size={20} color={Colors.black} style={{ paddingHorizontal: 10 }} />
            )}
          </TouchableOpacity>
        </View>

        <View style={[styles.form, { width: containerWidth }]}>
          <View style={styles.field}>
            <View style={{ flexDirection: 'row' }}>
              <Text style={styles.label}>
                Summary
                <Text style={{ color: Colors.red }}> *</Text>
              </Text>
            </View>

           
            <TextInput
              style={[
                styles.input,
                { height: inputHeight },
                summaryError && { borderColor: Colors.red2 },
              ]}
              placeholder="Enter Summary"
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
              <View style={{ flexDirection: 'row' }}>
              <Text style={styles.label}>
                Description
                <Text style={{ color: Colors.red }}> *</Text>
              </Text>
            </View>
            <TextInput
              style={[
                styles.textarea,
                { height: descHeight },
                descriptionError && { borderColor: Colors.red2 },
              ]}
              placeholder="Enter Description"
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
                      <Image source={{ uri: file.uri }} style={{ width: 60, height: 60, borderRadius: 8 }} />
                    );
                  } else if (file.type?.startsWith('video/')) {
                    preview = (
                      <Image
                        source={require('../assets/Images/videoimage.png')}
                        style={{ width: 60, height: 60, borderRadius: 8 }}
                      />
                    );
                  } else if (file.type?.startsWith('audio/')) {
                    preview = (
                      <Image
                        source={require('../assets/Images/audio.png')}
                        style={{ width: 60, height: 60, borderRadius: 8 }}
                      />
                    );
                  } else if (file.type?.includes('pdf')) {
                    preview = (  <Image
                        source={require('../assets/Images/pdf-page.png')}
                        style={{ width: 60, height: 60, borderRadius: 8 }}
                      />);
                  } else {
                    preview = <Text style={{ fontSize: 28 }}>📎</Text>;
                  }

                  return (
                    <View key={index} style={{ margin: 5 }}>
                      <View style={{ position: 'relative', alignItems: 'center', justifyContent: 'center' }}>
                        {preview}
                        <TouchableOpacity
                          onPress={() => handleRemoveImage(index)}
                          style={{
                            position: 'absolute',
                            top: -8,
                            right: -8,
                            backgroundColor: 'red',
                            borderRadius: 12,
                            padding: 2,
                          }}>
                          <Icon name="close" size={14} color="white" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}


              </View>
            )}
            <TouchableOpacity style={styles.uploadButton} onPress={handleImageUpload}>
              <Text style={styles.uploadButtonText}>Upload Images</Text>
              <Icon name="attach" size={16} color={Colors.black} />
            </TouchableOpacity>

            {uploadedImages.length > 0 && (
              <TouchableOpacity onPress={handleRemoveAllImages} style={styles.clearAllBtn}>
                <Text style={styles.clearAllText}>Remove All</Text>
              </TouchableOpacity>
            )}
          </View>


          {/* <TouchableOpacity style={styles.submitButton} onPress={uploadBug}>
            <Text style={styles.submitButtonText}>Submit</Text>
          </TouchableOpacity> */}
        </View>
        <ShowMessageModal
          handleMessageModal={() => {
            setMessageModalVisible(false);
            setShowMessage('');
          }}
          messageModalVisible={messageModalVisible}
          showMessage={showMessage}
          multipleActions={false}
          primaryResponseButton={Strings.BTNPOSITIVE}
        />
      </ScrollView>
    </SafeAreaView>
  );
};
export default ReportBug;
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white },
  scrollContent: { flexGrow: 1,  },
  header: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: Colors.blue7,
    width: '100%',
  },
  title: {fontSize: 18,fontWeight: '600',color:Colors.black},
  form: {marginTop: 20,alignSelf: 'center'},
  field: {marginBottom: 16},
  label: {fontSize: 14, fontWeight: '600', color: Colors.black, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: Colors.gray3,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: Colors.white,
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
  imageContainer: { position: 'relative', width: 100, height: 100 },
  previewImage: { width: '100%', height: '100%', borderRadius: 8, backgroundColor: Colors.gray1 },
  removeBtn: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.red2,
    justifyContent:JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    elevation: 3,
  },
  uploadButton: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    borderWidth: 1,
    borderColor: Colors.gray3,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: Colors.white,
    marginTop: 12,
  },
  uploadButtonText: { marginRight: 6, fontSize: 14, color: Colors.black },
  clearAllBtn: { marginTop: 8, alignSelf: 'flex-end' },
  clearAllText: { fontSize: 12, color: Colors.gray5, textDecorationLine: 'underline' },
  errorText: { color: Colors.red2, fontSize: 12, marginTop: 4 },
  submitButton: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems:  alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    borderWidth: 1,
    borderColor: Colors.blue7,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: Colors.blue7,
    marginTop: 16,
  },
  submitButtonText: { fontSize: 16, fontWeight: '600', color: Colors.white },
});