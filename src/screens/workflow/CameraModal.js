import React, {useRef} from 'react';
import {View, Modal, TouchableOpacity,StyleSheet} from 'react-native';
import {
  Camera,
  useCameraDevices,
  useCameraPermission,
} from 'react-native-vision-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
import Loader from '../../utils/Loader';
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

  const device = cameraFlip ? devices[1] : devices[0];

  const capturePhoto = async () => {
    if (cameraRef.current) {
      try {
        setloading(true);
        const photo = await cameraRef.current.takePhoto({
          qualityPrioritization: 'quality',
          flash: 'off',
          enableShutterSound: false,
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
              .catch(err => {});
          })
          .catch(error => {});
      } catch (error) {
        console.error('Error capturing photo:', error);
      } finally {
        setcameraSwitch(false);
      }
    }
  };

  if (device == null && !hasPermission) return <View />;

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleCameraCloseModal}>
        <View style={styles.container}>
          <Camera
            ref={cameraRef}
            style={styles.preview}
            device={device}
            isActive={true}
            photo={true}
            enableZoomGesture={true}
            enableDepthData={true}
            enableHighQualityPhotos={true}
            photoQualityBalance="quality"
            outputOrientation="preview"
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
    ...StyleSheet.absoluteFillObject,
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
