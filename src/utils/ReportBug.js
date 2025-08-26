import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
} from 'react-native';
 
import Colors from '../utils/Colors';
import Icon from 'react-native-vector-icons/Ionicons';
import { HandleModeChange } from '../utils/OrientationChange';
import { SafeAreaView } from 'react-native-safe-area-context';
import { reportBugApi } from '../services/AuthService';
import ShowMessageModal from '../screens/workflow/WorkFlowModals/ShowMessageModal';
import { alignProps, FlexProps, FontsFamily, JustifyContentProps } from './Values';
import Strings from './Strings';
 
 
const ReportBug = ({ navigation }) => {
  const orientation = HandleModeChange();
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [uploadedImage, setUploadedImage] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
 
  // error states
  const [summaryError, setSummaryError] = useState(false);
  const [descriptionError, setDescriptionError] = useState(false);
  const [descHeight, setDescHeight] = useState(100);
 
  const handleImageUpload = () => {
    Alert.alert('Upload', 'Select an image from gallery');
  };
 
  const handleRemoveImage = () => {
    setUploadedImage(null);
    setUploadError('');
  };
 
  const handleSubmit = async () => {
    let hasError = false;
 
    if (!summary.trim()) {
      setSummaryError(true);
      hasError = true;
    } else {
      setSummaryError(false);
    }
 
    if (!description.trim()) {
      setDescriptionError(true);
      hasError = true;
    } else {
      setDescriptionError(false);
    }
 
    if (hasError) return;
 
    try {
      const response = await reportBugApi(summary, description, 'MOBILE');
      if(response?.success){
        setShowMessage(
          <Text>
          {Strings.REPORTBUGMSG}
            <Text style={styles.textStyle}>#{response?.data?.key}</Text>{Strings.HASCREATED}
          </Text>
        );
        setMessageModalVisible(true);
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to report bug.');
      console.error('API Error:', error);
    }
  };
 
  const isLandscape = orientation === 'LANDSCAPE';
  const containerWidth = isLandscape ? '70%' : '95%';
  const inputHeight = isLandscape ? 40 : 50;
 
  return (
    <SafeAreaView style={styles.container}>
      <View>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="close" size={24} color={Colors.black} style={{ paddingHorizontal: 10 }} />
          </TouchableOpacity>
          <Text style={styles.title}>Report technical Problem</Text>
          <TouchableOpacity onPress={handleSubmit}>
            <Icon name="send" size={20} color={Colors.black} style={{ paddingHorizontal: 10 }} />
          </TouchableOpacity>
        </View>
 
        {/* Form */}
        <View style={[styles.form, { width: containerWidth }]}>
          {/* Summary */}
          <View style={styles.field}>
            <Text style={styles.label}>Summary</Text>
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
            />
          </View>
 
          {/* Description */}
          <View style={styles.field}>
            <Text style={styles.label}>Description</Text>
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
              multiline={true}
              onContentSizeChange={(e) =>
                setDescHeight(Math.max(100, e.nativeEvent.contentSize.height))
              }
            />
          </View>
 
          {/* Upload Section */}
          <View style={styles.uploadSection}>
            <Text style={styles.label}>Upload Screenshot</Text>
 
            {uploadError && <Text style={styles.errorText}>{uploadError}</Text>}
 
            {uploadedImage ? (
              <View style={styles.imageContainer}>
                <Image source={{ uri: uploadedImage }} style={styles.previewImage} />
                <TouchableOpacity onPress={handleRemoveImage} style={styles.removeBtn}>
                  <Icon name="close-circle" size={16} color={Colors.red2} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.uploadButton} onPress={handleImageUpload}>
                <Text style={styles.uploadButtonText}>Upload</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        <ShowMessageModal
          handleMessageModal={() => {
            setMessageModalVisible(false);
            setShowMessage('');
          }}
          messageModalVisible={messageModalVisible}
          showMessage={showMessage}
        />
      </View>
    </SafeAreaView>
  );
};
 
 
export default ReportBug;
 
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent:JustifyContentProps.SPACEBETWEEN,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: Colors.blue7,
    width:'100%'
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.black,
  },
  form: {
    marginTop: 20,
    alignSelf: 'center',
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.black,
    marginBottom: 6,
  },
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
  uploadSection: {
    marginTop: 16,
  },
  imageContainer: {
    position: 'relative',
    marginTop: 8,
  },
  previewImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
    backgroundColor: Colors.gray1,
  },
  removeBtn: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.red2,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems:  alignProps.ITEMSCENTER,
  },
  uploadButton: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    borderWidth: 1,
    borderColor: Colors.gray3,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: Colors.white,
    marginTop: 8,
  },
  uploadButtonText: {
    marginRight: 6,
    fontSize: 14,
    color: Colors.black,
  },
  errorText: {
    color: Colors.red2,
    fontSize: 12,
    marginTop: 4,
  },
  textStyle:{ fontFamily: FontsFamily?.SOFIAPROBOLD, color: Colors?.blue7 }
});