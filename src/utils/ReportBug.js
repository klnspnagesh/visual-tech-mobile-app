import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';

import Colors from '../utils/Colors';
import Strings from '../utils/Strings';
import Icon from 'react-native-vector-icons/Ionicons';
import { HandleModeChange } from '../utils/OrientationChange';
import { useFontSize } from '../components/FontSizeContext';
import { SafeAreaView } from 'react-native-safe-area-context';

const ReportBug = ({ navigation }) => {
  const { fontSize } = useFontSize();
  const orientation = HandleModeChange();

  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [uploadedImage, setUploadedImage] = useState(null);
  const [uploadError, setUploadError] = useState('');

  const handleImageUpload = () => {
    // Simulate file pick (in real app, use react-native-image-picker or camera-roll)
    Alert.alert('Upload', 'Select an image from gallery');
    // In real app:
    // pickImage().then(image => setUploadedImage(image.uri));
  };

  const handleRemoveImage = () => {
    setUploadedImage(null);
    setUploadError('');
  };

  const handleSubmit = () => {
    if (!summary.trim()) {
      Alert.alert('Error', 'Please enter a summary.');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Error', 'Please enter a description.');
      return;
    }

    // Submit logic here
    Alert.alert('Success', 'Bug reported successfully!');
  };

  const isLandscape = orientation === 'LANDSCAPE';
  const containerWidth = isLandscape ? '70%' : '95%';
  const inputHeight = isLandscape ? 40 : 50;

  return (
    <SafeAreaView style={styles.container}>
    <View >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="close" size={24} color={Colors.black}  style={{paddingHorizontal:10}}/>
        </TouchableOpacity>
        <Text style={styles.title}>Report technical Problem</Text>
        <TouchableOpacity onPress={handleSubmit}>
          <Icon name="send" size={20} color={Colors.black} style={{paddingHorizontal:10}}/>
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
          
            ]}
            placeholder="Input Value"
            value={summary}
            onChangeText={setSummary}
            maxLength={100}
          />
        </View>

        {/* Description */}
        <View style={styles.field}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[
              styles.textarea,
           
            ]}
            placeholder="Input Value"
            value={description}
            onChangeText={setDescription}
            multiline={true}
            numberOfLines={4}
            maxLength={1000}
          />
        </View>

        {/* Upload Section */}
        <View style={styles.uploadSection}>
          <Text style={styles.label}>Upload Screenshot</Text>

          {uploadError && (
            <Text style={styles.errorText}>{uploadError}</Text>
          )}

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
              {/* <Icon name="upload" size={16} color={Colors.black} /> */}
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
    </SafeAreaView>
  );
};

export default ReportBug;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
    // paddingHorizontal:10,
    //  paddingHorizontal: 10,
    // paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    // alignItems: 'center',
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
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
});