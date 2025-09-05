import React, { useState, useRef } from 'react';
import { View, Modal, TouchableOpacity, Text, StyleSheet } from 'react-native';
import {
  Camera,
  useCameraDevices,
  useCameraPermission,
  useCameraFormat,
} from 'react-native-vision-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import { WINDOWWIDTH } from '../../utils/constants';
import Loader from '../../utils/Loader';
import { useFontSize } from '../../components/FontSizeContext';
import Exif from 'react-native-exif';
import ImageResizer from 'react-native-image-resizer';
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
import { Orientation } from 'react-native-video';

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
  const { fontSize, iconSize } = useFontSize();
  const cameraRef = useRef(null);

  const devices = useCameraDevices();
  const { hasPermission } = useCameraPermission();
  const allDevices = Object.values(devices);

  const backCamera = allDevices.find(
    d =>
      d.position === 'back' && d.physicalDevices?.includes('wide-angle-camera'),
  );
  const frontCamera = allDevices.find(d => d.position === 'front');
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
              0,
            ) // 0 = no forced rotation
              .then(async resizedImage => {
                const imageData = {
                  path: resizedImage?.uri,
                  name: resizedImage?.name,
                  size: resizedImage?.size,
                };
                await takePicture(imageData);
                setcameraSwitch(false);
                // use resizedImage.uri which has correct orientation
              })
              .catch(err => { });
          })
          .catch(error => { });
      } catch (error) { }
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
