import React, {useRef, useState, useEffect} from 'react';
import {View, Modal, StyleSheet, Pressable, Alert, ActivityIndicator, Text} from 'react-native';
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
import { workflows_test_ids } from '../../utils/AutomationTestId';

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
  const [recordSeconds, setRecordSeconds] = useState(0);

  useEffect(() => {
    let interval;
    if (RecVideo) {
      setRecordSeconds(0);
      interval = setInterval(() => setRecordSeconds(s => s + 1), 1000);
    } else {
      setRecordSeconds(0);
    }
    return () => clearInterval(interval);
  }, [RecVideo]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const devices = useCameraDevices();
  const {hasPermission} = useCameraPermission();

  const getCameraByPosition = (position) => {
    if (!devices) return null;
    const allDevices = Object.values(devices).flatMap(d => d?.devices ? d.devices : [d]);
    let camera = allDevices.find(
      d =>
        d.position === position &&
        d.physicalDevices?.length === 1 &&
        d.physicalDevices[0] === 'wide-angle-camera' &&
        d.minZoom <= 1,
    );
    if (!camera) camera = allDevices.find(d => d.position === position && d.minZoom <= 1);
    if (!camera) camera = allDevices.find(d => d.position === position);
    return camera || null;
  };

  const backCamera = getCameraByPosition('back');
  const frontCamera = getCameraByPosition('front');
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
              onRecordingError={error => {
                Alert.alert(
                  'Recording Error',
                  'An error occurred while recording the video.',
                  [{text: 'OK'}],
                );
              }}
            />
          </View>
          {/* Recording Timer */}
          {RecVideo && (
            <View style={styles.timerContainer}>
              <View style={styles.recDot} />
              <Text style={styles.timerText}>{formatTime(recordSeconds)}</Text>
            </View>
          )}
         {/* Close Button */}
         <Pressable
            testID={workflows_test_ids.workflow_video_close}
            accessible={true}
            accessibilityLabel={workflows_test_ids.workflow_video_close}
            style={[styles.closeButton,{display: RecVideo || isSaving ? 'none' : 'flex'}]}
            onPress={() => {
              handleVideoModal();
            }}>
            <Icon name="close" size={28} color={Colors.white} />
          </Pressable>
          {/* Record Button */}
          <Pressable
            testID={workflows_test_ids.workflow_video_record}
            accessible={true}
            accessibilityLabel={workflows_test_ids.workflow_video_record}
            style={[styles.recordButton, RecVideo && styles.recordingButton]}
            disabled={isSaving}
            onPress={() =>
              RecVideo ? stopRecording(cameraRef) : takeVideo(cameraRef)
            }>
            {RecVideo ? (
              <Text style={styles.recText}>REC</Text>
            ) : (
              <View style={styles.innerCircle} />
            )}
          </Pressable>
          {/* Switch Camera Button */}
          <Pressable
            testID={workflows_test_ids.workflow_video_switch}
            accessible={true}
            accessibilityLabel={workflows_test_ids.workflow_video_switch}
            style={[styles.switchButton,{display: RecVideo || isSaving ? 'none' : 'flex'}]} onPress={switchCameraFun}>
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
  recordingButton: {
    backgroundColor: 'red',
    borderColor: '#fff',
  },
  recText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
    letterSpacing: 1,
  },
  switchButton: {
    position: 'absolute',
    bottom: 40,
    right: 30,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 30,
    padding: 10,
  },
  timerContainer: {
    position: 'absolute',
    top: 40,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    zIndex: 10,
  },
  recDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'red',
    marginRight: 6,
  },
  timerText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 1,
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
 
 