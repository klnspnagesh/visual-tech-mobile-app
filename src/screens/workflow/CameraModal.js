import React, {useRef} from 'react';
import {View, Modal,StyleSheet, Platform, Pressable} from 'react-native';
import {
  Camera,
  useCameraDevices,
  useCameraPermission,
  useCameraFormat,
} from 'react-native-vision-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
import Loader from '../../utils/Loader';
import Exif from 'react-native-exif';
import ImageResizer from 'react-native-image-resizer';
import {
  ModalPositions,
} from '../../utils/Values';
import { isTablet } from 'react-native-device-info';
import { update_modal_test_ids, workflows_test_ids } from '../../utils/AutomationTestId';

const CameraModal = ({
  handleCameraModal,
  handleCameraCloseModal,
  takePicture,
  switchCameraFun,
  cameraFlip,
  scandata,
  setcameraSwitch,
  loading,
  setloading,
}) => {
  const cameraRef = useRef(null);
  const devices = useCameraDevices();
  const {hasPermission} = useCameraPermission();

const getCameraByPosition = (position) => {
  if (!devices) return null;

  // Convert devices object to array
  const allDevices = Object.values(devices).flatMap(d => d?.devices ? d.devices : [d]);

  // Try to find wide-angle camera
let camera = allDevices.find(
  d =>
    d.position === position &&
    d.physicalDevices?.length === 1 &&  // only 1 lens
    d.physicalDevices[0] === 'wide-angle-camera' &&
    d.minZoom <= 1
);

  // Fallback: pick first camera with minZoom <= 1
  if (!camera) {
    camera = allDevices.find(d => d.position === position && d.minZoom <= 1);
  }

  // Last fallback: pick first camera with matching position
  if (!camera) {
    camera = allDevices.find(d => d.position === position);
  }

  return camera || null;
};

// Usage
const backCamera = getCameraByPosition('back');
const frontCamera = getCameraByPosition('front');
const device = cameraFlip ? frontCamera : backCamera;
  const format = useCameraFormat(device, [
    { fps: 60 },
    { autoFocusSystem: 'phase-detection' },
    { photoResolution: 'max' }, // Max resolution for sharp photos
    { videoResolution: 'max' },
  ]);

  // Capture photo with high resolution and auto focus
  const capturePhoto = async () => {
    if (cameraRef.current) {
      try {
        setloading(true);
        const photo = await cameraRef.current.takePhoto({
          qualityPrioritization: 'quality',
          flash: 'off',
          enableShutterSound: true,
        });
        Exif.getExif(photo.path)
          .then(exifData => {

            ImageResizer.createResizedImage(
              photo.path,
              exifData?.ImageWidth,
              exifData?.ImageHeight,
              'JPEG',
              80,
              cameraFlip ? (Platform.OS === 'ios' || isTablet() ? 0 : exifData?.Orientation >= 5 ? -90 : 0) : 0,
            ) // 0 = no forced rotation
              .then(async resizedImage => {
                const imageData = {
                  path: resizedImage?.uri,
                  name: resizedImage?.name,
                  size: resizedImage?.size,
                };
                await takePicture(imageData);
              })
              .catch(() => { setloading(false); });
          })
          .catch(() => { setloading(false); });
      } catch (error) {
        console.error('Error capturing photo:', error);
      } finally {
        setcameraSwitch(false);
      }
    }
  };
  if (device == null || !hasPermission) return <View />;

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleCameraCloseModal}>
        <View style={styles.container}>
          <Camera
            ref={cameraRef}
            style={styles.preview}
            format={format}
            device={device}
            isActive={true}
            photo={true}
            enableZoomGesture={true}
            enableDepthData={true}
            enableHighQualityPhotos={true}
            photoQualityBalance="quality"
            outputOrientation="preview"
            zoom={1}
          />
         <Pressable 
         testID={update_modal_test_ids.cancel} accessible={true} accessibilityLabel={update_modal_test_ids.cancel}
    style={styles.closeButton}
    onPress={() => {
      setcameraSwitch(false);
      handleCameraModal();
    }}>
    <Icon name="close" size={28} color={Colors.white} />
  </Pressable>
 

  <Pressable testID={workflows_test_ids.workflow_camera_capture} accessible={true} accessibilityLabel={workflows_test_ids.workflow_camera_capture} style={styles.captureButton} onPress={capturePhoto}>
    <View style={styles.innerCircle} />
  </Pressable>
 

  <Pressable style={styles.switchButton} onPress={switchCameraFun}>
    <Icon name="camera-reverse" size={30} color={Colors.white} />
    </Pressable>
          {loading && (
            <View style={styles.loaderContainer}>
              <Loader />
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
};

export default CameraModal;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  preview: {
  flex: 1,
  width: '100%',
  height: '100%',
  resizeMode: 'contain',  // ensures the preview keeps its sensor aspect ratio
},
  // Close button at top-right
  closeButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 20,
    padding: 8,
    zIndex: 10,
  },
  captureButton: {
    position: 'absolute',
    bottom: 30,
    alignSelf: 'center',
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 5,
    borderColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  innerCircle: {
    width: 55,
    height: 55,
    borderRadius: 27.5,
    backgroundColor: Colors.white,
  },
  // Switch button at bottom-right corner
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