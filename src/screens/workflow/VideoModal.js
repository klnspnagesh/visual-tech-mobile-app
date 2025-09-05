import React, {useRef} from 'react';
import {View, Modal, Text, StyleSheet, Pressable, Alert} from 'react-native';
import {
  Camera,
  useCameraDevices,
  useCameraPermission,
} from 'react-native-vision-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import {useFontSize} from '../../components/FontSizeContext';
import {
  FontsValues,
  IconSizes,
  ModalPositions,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';

const VideoModal = ({
  handleVideoModal,
  handleVideoCloseModal,
  switchCameraFun,
  takeVideo,
  stopRecording,
  RecVideo,
  cameraFlip,
}) => {
  const cameraRef = useRef(null);
  const {fontSize, iconSize} = useFontSize();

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
          <View style={styles.flipView}>
            <Icon
              name="sync"
              size={increaseIconSize(IconSizes.SIZE30, iconSize)}
              onPress={switchCameraFun}
              color={'#fff'}
            />
          </View>
          <View style={styles.RecBtnView}>
            <Pressable
              onPress={() =>
                RecVideo ? stopRecording(cameraRef) : takeVideo(cameraRef)
              }
              style={{
                height: 30,
                backgroundColor: RecVideo ? 'red' : '#1A60A3',
                width: 100,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 30,
                borderRadius: 4,
              }}>
              <Text style={styles.RecTxtView(fontSize)}>
                {RecVideo ? 'Recording' : 'Record'}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleVideoModal}
              style={{
                height: 30,
                backgroundColor: '#1A60A3',
                borderRadius: 4,
                width: 100,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 30,
              }}>
              <Text style={styles.RecTxtView(fontSize)}>Cancel</Text>
            </Pressable>
          </View>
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
  RecBtnView: {
    flexDirection: 'row',
    alignSelf: 'center',
    justifyContent: 'space-around',
    width: '95%',
    alignItems: 'flex-end',
    flex: 0.95,
  },
  RecTxtView: fontSize => ({
    fontWeight: 'bold',
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    color: 'white',
    letterSpacing: 0.5,
  }),
  flipView: {
    alignItems: 'center',
    alignSelf: 'flex-end',
    width: '9%',
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-start',
    position: 'absolute',
    top: '8%',
    right: '2%',
    borderRadius: 50,
  },
  camMainView: {flexDirection: 'row', height: '100%'},
  mainSub: {width: '100%'},
});
