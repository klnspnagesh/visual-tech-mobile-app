import React, {useState, useRef} from 'react';
import {View, Modal, TouchableOpacity, Text, StyleSheet} from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCameraDevices,
  useCameraFormat,
  useCameraPermission,
} from 'react-native-vision-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {WINDOWWIDTH} from '../../utils/constants';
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
import {Orientation} from 'react-native-video';

export const DEFAULT_PHOTO_HEIGHT = 960;
export const DEFAULT_PHOTO_WIDTH = 1280;

const CameraModal = ({
  handleCameraModal,
  handleCameraCloseModal,
  takePicture,
  switchCameraFun,
  cameraFlip,
  scandata,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const cameraRef = useRef(null);
  const [loading, setLoading] = useState(false);

  // const devices = useCameraDevices();
  const {hasPermission} = useCameraPermission();
  const device = cameraFlip
    ? useCameraDevice('back')
    : useCameraDevice('front');
  //Photo

  let devices = useCameraDevice();

  // if (bestDevice) {
  //   devices = bestDevice;
  // }

  const deviceFormat = devices?.formats[0];

  // const supportsFlash = devices?.hasFlash ?? false;

  const height = deviceFormat?.photoHeight ?? 0;
  const width = deviceFormat?.photoWidth ?? 0;

  // const maxFps = deviceFormat?.maxFps ?? 1;
  // const supports60Fps = maxFps >= 60;
  // const targetFps = supports60Fps ? 60 : 30;
  // const fps = Math.min(maxFps, targetFps);

  const screenAspectRatio = width / height;

  const format = useCameraFormat(device, [
    {fps: 60},
    {autoFocusSystem: 'phase-detection'},
    {photoAspectRatio: screenAspectRatio},
    {
      photoResolution: 'max',
    },
    {videoAspectRatio: screenAspectRatio},
    {
      videoResolution: 'max',
    },
  ]);

  const capturePhoto = async () => {
    if (cameraRef.current) {
      try {
        setLoading(true);

        const photo = await cameraRef.current.takePhoto({
          qualityPrioritization: 'quality',
          flash: 'off',
          enableShutterSound: false,
        });
        await takePicture(photo);
        console.log('cameraRef.current.takePhoto', photo);
      } catch (error) {
        console.log('cameraRef.current.takePhoto', error);
      } finally {
        setLoading(false);
      }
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
          <Camera
            ref={cameraRef}
            style={styles.preview}
            device={device}
            isActive={true}
            format={format}
            photo={true}
            enableZoomGesture
            enableHighQualityPhotos={true}
            photoQualityBalance="quality"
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
              onPress={handleCameraModal}>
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
  preview: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: JustifyContentProps.FLEXEND,
    alignItems: alignProps.ITEMSCENTER,
  },
  mainSub: {width: '100%'},
  container: {
    flex: 1,
    justifyContent: JustifyContentProps.FLEXEND,
    width: WINDOWWIDTH,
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
