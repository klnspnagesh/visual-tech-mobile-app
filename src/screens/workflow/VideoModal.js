import React, {useRef} from 'react';
import {View, Modal, StyleSheet, Pressable, Alert, ActivityIndicator} from 'react-native';
import {
  Camera,
  useCameraDevices,
  useCameraPermission,
} from 'react-native-vision-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import {useFontSize} from '../../components/FontSizeContext';
import {
  IconSizes,
  ModalPositions,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Loader from '../../utils/Loader';

const VideoModal = ({
  handleVideoModal,
  handleVideoCloseModal,
  switchCameraFun,
  takeVideo,
  stopRecording,
  RecVideo,
  cameraFlip,
  isSaving
}) => {
  const cameraRef = useRef(null);
  const {iconSize} = useFontSize();

  const devices = useCameraDevices();
  const {hasPermission} = useCameraPermission();
  const allDevices = Object.values(devices);

  const backCamera = allDevices.find(
    d =>
      d.position === 'back' && d.physicalDevices?.includes('wide-angle-camera'),
  );
  const frontCamera = allDevices.find(d => d.position === 'front');
  const device = cameraFlip ? frontCamera : backCamera;

  if (device == null || !hasPermission) return <View />; // Return empty view if device is not yet loaded

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleVideoCloseModal}>
        <View style={styles.container}>
          <View style={styles.camMainView}>
            <Camera
              ref={cameraRef}
              style={styles.preview}
              device={device}
              isActive={true}
              video={true}
              audio={true}
              videoStabilizationMode="standard"
              enableZoomGesture
              onRecordingFinished={video => stopRecording(cameraRef, video)}
              onRecordingError={error => {
                Alert.alert(
                  'Recording Error',
                  'An error occurred while recording the video.',
                  [{text: 'OK'}],
                );
              }}
            />
          </View>
         {/* Close Button */}
         <Pressable
            style={[styles.closeButton,{display: RecVideo || isSaving ? 'none' : 'flex'}]}
            onPress={() => {
              handleVideoModal();
            }}>
            <Icon name="close" size={28} color={Colors.white} />
          </Pressable>
          {/* Record Button */}
          <Pressable
            testID='Record'
            style={styles.recordButton}
            disabled={isSaving}
            onPress={() =>
              RecVideo ? stopRecording(cameraRef) : takeVideo(cameraRef)
            }>
            <View
              style={[
                styles.innerCircle,
                RecVideo && { backgroundColor: 'red' }, // red while recording
              ]}
            />
          </Pressable>
          {/* Switch Camera Button */}
          <Pressable style={[styles.switchButton,{display: RecVideo || isSaving ? 'none' : 'flex'}]} onPress={switchCameraFun}>
            <Icon
              name="camera-reverse"
              size={increaseIconSize(IconSizes.SIZE30, iconSize)}
              color={Colors.white}
            />
          </Pressable>
          {isSaving && (
            <View style={styles.loaderContainer}>
              <Loader />
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
};

export default VideoModal;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    backgroundColor: '#fff',
  },
  preview: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  camMainView: {
    flexDirection: 'row',
    height: '100%',
  },
  closeButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 20,
    padding: 8,
    zIndex: 10,
  },
  recordButton: {
    position: 'absolute',
    bottom: 30,
    alignSelf: 'center',
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 5,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  innerCircle: {
    width: 55,
    height: 55,
    borderRadius: 27.5,
    backgroundColor: '#fff',
  },
  switchButton: {
    position: 'absolute',
    bottom: 40,
    right: 30,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 30,
    padding: 10,
  },
   loaderContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
});
 
