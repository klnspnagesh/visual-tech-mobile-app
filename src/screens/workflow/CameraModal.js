import React, {useRef,useState} from 'react';
import {View, Modal, TouchableOpacity,StyleSheet} from 'react-native';
import {
  Camera,
  useCameraDevices,
  useCameraPermission,
  useCameraFormat,
} from 'react-native-vision-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
import Loader from '../../utils/Loader';
import { useFontSize } from '../../components/FontSizeContext';
import Exif from 'react-native-exif';
import ImageResizer from 'react-native-image-resizer';
import {
  ModalPositions,
} from '../../utils/Values';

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
  const [cameraDevice, setCameraDevice] = useState(null);
  const [zoom, setZoom] = useState(1);

  // // Dynamic selection of correct camera to avoid zoom issues on iPhone Pro/Pro Max
  // React.useEffect(() => {
  //   if (devices.back?.devices?.length) {
  //     const wideCamera = devices.back.devices.find(
  //       d => d.deviceType === 'wide-angle-camera',
  //     );

  //     const selectedDevice =
  //       wideCamera ||
  //       devices.back.devices.reduce((prev, curr) => {
  //         return prev.minZoom < curr.minZoom ? prev : curr;
  //       });

  //     setCameraDevice(selectedDevice);
  //     setZoom(selectedDevice.minZoom ?? 1);
  //   }
  //   return () => setcameraSwitch(false);
  // }, [devices, cameraFlip]);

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
              cameraFlip ? -90 : 0,
            ) // 0 = no forced rotation
              .then(async resizedImage => {
                const imageData = {
                  path: resizedImage?.uri,
                  name: resizedImage?.name,
                  size: resizedImage?.size,
                };
                await takePicture(imageData);
              })
              .catch(err => { });
          })
          .catch(error => {});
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
            zoom={zoom}
          />
         <TouchableOpacity
    style={styles.closeButton}
    onPress={() => {
      setcameraSwitch(false);
      handleCameraModal();
    }}>
    <Icon name="close" size={28} color={Colors.white} />
  </TouchableOpacity>
 

  <TouchableOpacity style={styles.captureButton} onPress={capturePhoto} testID='Capture'>
    <View style={styles.innerCircle} />
  </TouchableOpacity>
 

  <TouchableOpacity style={styles.switchButton} onPress={switchCameraFun}>
    <Icon name="camera-reverse" size={30} color={Colors.white} />
    </TouchableOpacity>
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
  // resizeMode: 'contain',  // ensures the preview keeps its sensor aspect ratio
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