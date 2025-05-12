import React, {useState, useRef} from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Text,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import {
  Camera,
  useCameraDevices,
  useCameraPermission,
  useCameraFormat,
} from 'react-native-vision-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import Loader from '../../utils/Loader';
import {useFontSize} from '../../components/FontSizeContext';
import {
  FlexProps,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  ModalPositions,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import ImageResizer from 'react-native-image-resizer';
import Exif from 'react-native-exif';
import PhotoManipulator from 'react-native-photo-manipulator';

const CameraModal = ({
  handleCameraModal,
  handleCameraCloseModal,
  takePicture,
  switchCameraFun,
  cameraFlip,
  scandata,
  setcameraSwitch,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const cameraRef = useRef(null);
  const [loading, setLoading] = useState(false);

  const devices = useCameraDevices();
  const device = cameraFlip ? devices[1] : devices[0];
  const {hasPermission} = useCameraPermission();
  const format = useCameraFormat(device, [
    {fps: 60},
    {autoFocusSystem: 'phase-detection'},
    {photoResolution: 'max'}, // Max resolution for sharp photos
    {videoResolution: 'max'},
  ]);

  // Capture photo with high resolution and auto focus
  const capturePhoto = async () => {
    if (cameraRef.current) {
      try {
        setLoading(true);

        // Capture photo
        const photo = await cameraRef.current.takePhoto({
          qualityPrioritization: 'quality',
          flash: 'off',
          enableShutterSound: false,
        });

        // Get EXIF data to handle rotation and orientation
        Exif.getExif(photo.path)
          .then(exifData => {
            console.log(exifData, 'kasdjflksdjfl');
            // Resize the image if needed
            ImageResizer.createResizedImage(
              photo.path,
              exifData?.ImageWidth,
              exifData?.ImageHeight,
              'JPEG',
              100, // Quality
              0, // No forced rotation
            )
              .then(async resizedImage => {
                const imageData = {
                  path: resizedImage?.uri,
                  name: resizedImage?.name,
                  size: resizedImage?.size,
                };
                await takePicture(imageData);
              })
              .catch(err => {
                console.error('Error resizing image:', err);
              });
          })
          .catch(error => {
            console.error('Error reading EXIF data:', error);
          });
      } catch (error) {
        console.error('Error capturing photo:', error);
      } finally {
        setLoading(false);
        setcameraSwitch(false);
      }
    }
  };

  // Handle touch to focus behavior
  const handleFocus = event => {
    const {locationX, locationY} = event.nativeEvent;
    const x = locationX / window.innerWidth; // Normalize the x-coordinate
    const y = locationY / window.innerHeight; // Normalize the y-coordinate

    // Simulate touch-to-focus by enabling auto-focus system for the camera
    if (cameraRef.current) {
      cameraRef.current.setAutoFocus({x, y}); // This triggers focus on the given touch point
      console.log(`Focusing at: ${x}, ${y}`);
    }
  };

  if (device == null && !hasPermission) return <View />;

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleCameraCloseModal}>
        <View style={styles.container}>
          {/* TouchableWithoutFeedback captures touch events */}
          <TouchableWithoutFeedback onPress={handleFocus}>
            <View style={styles.previewContainer}>
              <Camera
                ref={cameraRef}
                style={styles.preview}
                device={device}
                isActive={true}
                format={format}
                photo={true}
                enableZoomGesture={true}
                lowLightBoost={device.supportsLowLightBoost}
                enableDepthData={true}
                enableHighQualityPhotos={true}
                photoQualityBalance="quality"
                outputOrientation="preview"
              />
            </View>
          </TouchableWithoutFeedback>

          <View style={styles.flipIconView}>
            <Icon
              name="sync"
              size={increaseIconSize(IconSizes.SIZE30, iconSize)}
              onPress={switchCameraFun}
              color={Colors.white}
            />
          </View>

          <View style={styles.buttonsView}>
            <TouchableOpacity style={styles.capture} onPress={capturePhoto}>
              <Text style={styles.cancelbutton(fontSize)}>
                {scandata === true ? Strings.SCANDATA : Strings.CAPTURE}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.capture}
              onPress={() => {
                setcameraSwitch(false);
                handleCameraModal();
              }}>
              <Text style={styles.cancelbutton(fontSize)}>
                {Strings.CANCEL}
              </Text>
            </TouchableOpacity>
          </View>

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
  previewContainer: {
    flex: 1,
    justifyContent: JustifyContentProps.FLEXEND,
    alignItems: alignProps.ITEMSCENTER,
  },
  preview: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: JustifyContentProps.FLEXEND,
    alignItems: alignProps.ITEMSCENTER,
  },
  container: {
    flex: 1,
    justifyContent: JustifyContentProps.FLEXEND,
  },
  capture: {
    borderRadius: 10,
    height: 40,
    width: '30%',
    marginBottom: 20,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.blue7,
    alignSelf: alignProps.ITEMSCENTER,
  },
  cancelbutton: fontSize => ({
    color: Colors.white,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontWeight: 'bold',
    letterSpacing: 0.5,
  }),
  buttonsView: {
    position: 'absolute',
    bottom: 20,
    width: '100%',
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
  },
  flipIconView: {
    alignItems: alignProps.ITEMSCENTER,
    alignSelf: alignProps.FLEXEND,
    width: '9%',
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-start',
    position: ModalPositions.ABSOLUTE,
    top: '8%',
    right: '2%',
    borderRadius: 50,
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
