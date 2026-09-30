import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  Modal,
  StyleSheet,
  Platform,
  Pressable,
  ScrollView,
  Image,
  Text,
  Alert,
  Animated,
} from 'react-native';
import {
  Camera,
  useCameraDevices,
  useCameraPermission,
  useCameraFormat,
} from 'react-native-vision-camera';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
import Loader from '../../utils/Loader';
import ImageResizer from 'react-native-image-resizer';
import {ModalPositions} from '../../utils/Values';
import {isTablet} from 'react-native-device-info';
import {scale, scaleControl} from '../../utils/Responsive';
import {theme} from '../../theme';
import {
  update_modal_test_ids,
  workflows_test_ids,
} from '../../utils/AutomationTestId';

const MAX_PHOTOS = 10;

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
  singleCapture = false,
  fullResolution = false,
  showZoomPresets = false,
}) => {
  const cameraRef = useRef(null);
  const devices = useCameraDevices();
  const {hasPermission} = useCameraPermission();
  const [capturedPhotos, setCapturedPhotos] = useState([]);
  const [isCapturing, setIsCapturing] = useState(false);
  const flashOpacity = useRef(new Animated.Value(0)).current;

  const getCameraByPosition = position => {
    if (!devices) return null;
    const allDevices = Object.values(devices).flatMap(d =>
      d?.devices ? d.devices : [d],
    );
    let camera = allDevices.find(
      d =>
        d.position === position &&
        d.physicalDevices?.length === 1 &&
        d.physicalDevices[0] === 'wide-angle-camera' &&
        d.minZoom <= 1,
    );
    if (!camera)
      camera = allDevices.find(d => d.position === position && d.minZoom <= 1);
    if (!camera) camera = allDevices.find(d => d.position === position);
    return camera || null;
  };

  const getMultiLensBackCamera = () => {
    if (!devices) return null;
    const allDevices = Object.values(devices).flatMap(d =>
      d?.devices ? d.devices : [d],
    );
    const candidates = allDevices
      .filter(d => d.position === 'back' && d.physicalDevices?.includes('wide-angle-camera'))
      .sort((a, b) => (b.physicalDevices?.length || 0) - (a.physicalDevices?.length || 0));
    return candidates[0] || null;
  };

  const backCamera = (showZoomPresets && getMultiLensBackCamera()) || getCameraByPosition('back');
  const frontCamera = getCameraByPosition('front');
  const device = cameraFlip ? frontCamera : backCamera;

  const format = useCameraFormat(device, [
    {fps: 60},
    {autoFocusSystem: 'phase-detection'},
    {photoResolution: 'max'},
    {videoResolution: 'max'},
  ]);

  const zoomEnabled = showZoomPresets && !cameraFlip;
  const neutralZoom = device?.neutralZoom ?? 1;
  const [zoom, setZoom] = useState(neutralZoom);
  const pinchStartZoom = useRef(neutralZoom);

  useEffect(() => {
    setZoom(device?.neutralZoom ?? 1);
  }, [device?.id, device?.neutralZoom]);

  const clampZoom = value =>
    Math.min(
      Math.max(value, device?.minZoom ?? 1),
      Math.min(device?.maxZoom ?? 1, neutralZoom * 8),
    );

  const zoomPresets = device
    ? [0.5, 1, 2, 4, 8]
        .map(factor => ({
          factor,
          value: factor < 1 ? device.minZoom : neutralZoom * factor,
        }))
        .filter(preset =>
          preset.factor < 1
            ? device.minZoom < neutralZoom * 0.95
            : preset.value <= device.maxZoom + 0.01,
        )
    : [];

  const activePreset = zoomPresets.reduce(
    (closest, preset) =>
      !closest || Math.abs(preset.value - zoom) < Math.abs(closest.value - zoom)
        ? preset
        : closest,
    null,
  );

  const pinchGesture = Gesture.Pinch()
    .runOnJS(true)
    .onBegin(() => {
      pinchStartZoom.current = zoom;
    })
    .onUpdate(event => {
      setZoom(clampZoom(pinchStartZoom.current * event.scale));
    });

  const triggerFlash = () => {
    flashOpacity.setValue(1);
    Animated.timing(flashOpacity, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const capturePhoto = async () => {
    if (!cameraRef.current || isCapturing) return;
    if (capturedPhotos.length >= MAX_PHOTOS) {
      Alert.alert('Limit reached', `Maximum ${MAX_PHOTOS} photos allowed.`);
      return;
    }

    setIsCapturing(true);
    triggerFlash();

    try {
      // Android: takeSnapshot grabs the live preview frame instantly (zero
      // sensor-pipeline delay). iOS: takeSnapshot is unsupported, so we fall
      // back to takePhoto with 'balanced' priority to reduce latency.
      const photo = Platform.OS === 'android' && !fullResolution
        ? await cameraRef.current.takeSnapshot({quality: 85})
        : await cameraRef.current.takePhoto({
            qualityPrioritization: fullResolution ? 'quality' : 'balanced',
            flash: 'off',
            enableShutterSound: true,
          });

      if (fullResolution) {
        const fullPath = photo.path.startsWith('file://') ? photo.path : `file://${photo.path}`;
        setcameraSwitch(false);
        takePicture({path: fullPath, width: photo.width, height: photo.height});
        return;
      }

      const resized = await ImageResizer.createResizedImage(
        photo.path,
        photo.width  || 4000,
        photo.height || 3000,
        'JPEG',
        85,
        // outputOrientation="preview" on <Camera> corrects iOS orientation.
        // Android front camera still needs the -90 mirror fix.
        cameraFlip && Platform.OS === 'android' && !isTablet() ? -90 : 0,
      );

      const captured = {path: resized.uri, name: resized.name, size: resized.size};


      if (singleCapture) {
        setcameraSwitch(false);
        takePicture(captured);
      } else {
        setCapturedPhotos(prev => [...prev, captured]);
      }
    } catch (error) {
      console.error('Capture error:', error);
    } finally {
      setIsCapturing(false);
    }
  };

  const removePhoto = index => {
    setCapturedPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const handleDone = () => {
    if (capturedPhotos.length === 0) return;
    setcameraSwitch(false);
    takePicture(capturedPhotos);
  };

  const handleClose = () => {
    if (capturedPhotos.length > 0) {
      Alert.alert(
        'Discard Photos',
        `Discard ${capturedPhotos.length} captured photo${capturedPhotos.length > 1 ? 's' : ''}?`,
        [
          {text: 'Cancel', style: 'cancel'},
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              setCapturedPhotos([]);
              setcameraSwitch(false);
              handleCameraModal();
            },
          },
        ],
      );
    } else {
      setcameraSwitch(false);
      handleCameraModal();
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
          {zoomEnabled ? (
            <GestureHandlerRootView style={styles.preview}>
              <GestureDetector gesture={pinchGesture}>
                <Camera
                  ref={cameraRef}
                  style={StyleSheet.absoluteFill}
                  format={format}
                  device={device}
                  isActive={true}
                  photo={true}
                  enableZoomGesture={false}
                  enableDepthData={true}
                  enableHighQualityPhotos={true}
                  photoQualityBalance="quality"
                  outputOrientation="preview"
                  zoom={zoom}
                />
              </GestureDetector>
            </GestureHandlerRootView>
          ) : (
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
          )}

          {/* Shutter flash overlay */}
          <Animated.View
            pointerEvents="none"
            style={[styles.flashOverlay, {opacity: flashOpacity}]}
          />

          {/* Close button */}
          <Pressable
            testID={update_modal_test_ids.cancel}
            accessible={true}
            accessibilityLabel={update_modal_test_ids.cancel}
            style={styles.closeButton}
            onPress={handleClose}>
            <Icon name="close" size={theme.iconSize.lg} color={Colors.white} />
          </Pressable>

          {/* Bottom bar */}
          <View style={styles.bottomArea}>
            {/* Thumbnail strip */}
            {capturedPhotos.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.thumbnailStrip}
                contentContainerStyle={styles.thumbnailContent}>
                {capturedPhotos.map((photo, index) => (
                  <View key={index} style={styles.thumbnailWrapper}>
                    <Image
                      source={{uri: photo.path}}
                      style={styles.thumbnail}
                    />
                    <Pressable
                      testID={workflows_test_ids.workflow_camera_remove_photo(index)}
                      accessible={true}
                      accessibilityLabel={workflows_test_ids.workflow_camera_remove_photo(index)}
                      style={styles.removeButton}
                      onPress={() => removePhoto(index)}
                      hitSlop={{top: scale(4), bottom: scale(4), left: scale(4), right: scale(4)}}>
                      <Icon name="close-circle" size={theme.iconSize.px18} color={Colors.white} />
                    </Pressable>
                  </View>
                ))}
              </ScrollView>
            )}

            {zoomEnabled && zoomPresets.length > 1 && (
              <View style={styles.zoomRow}>
                {zoomPresets.map(preset => {
                  const selected = activePreset?.factor === preset.factor;
                  return (
                    <Pressable
                      key={preset.factor}
                      style={[styles.zoomChip, selected && styles.zoomChipSelected]}
                      onPress={() => setZoom(clampZoom(preset.value))}>
                      <Text style={[styles.zoomChipText, selected && styles.zoomChipTextSelected]}>
                        {preset.factor < 1 ? '.5' : preset.factor}
                        {selected ? '×' : ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {/* Controls row: [flip] [capture] [done] */}
            <View style={styles.controlsRow}>
              <View style={styles.sideControl}>
                <Pressable
                  testID={workflows_test_ids.workflow_camera_flip}
                  accessible={true}
                  accessibilityLabel={workflows_test_ids.workflow_camera_flip}
                  style={styles.flipButton} onPress={switchCameraFun}>
                  <Icon name="camera-reverse" size={theme.iconSize.lg} color={Colors.white} />
                </Pressable>
              </View>

              <Pressable
                testID={workflows_test_ids.workflow_camera_capture}
                accessible={true}
                accessibilityLabel={workflows_test_ids.workflow_camera_capture}
                style={[
                  styles.captureButton,
                  isCapturing && styles.captureDisabled,
                ]}
                onPress={capturePhoto}>
                <View style={styles.innerCircle} />
              </Pressable>

              <View style={styles.sideControl}>
                {capturedPhotos.length > 0 && (
                  <Pressable
                    testID={workflows_test_ids.workflow_camera_done}
                    accessible={true}
                    accessibilityLabel={workflows_test_ids.workflow_camera_done}
                    style={styles.doneButton} onPress={handleDone}>
                    <Text style={styles.doneText} numberOfLines={1}>
                      Done ({capturedPhotos.length})
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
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

// These are controls sized to a thumb, not to the screen. scale() is linear in
// screen width, which made the shutter 147pt on an iPad and 186pt on an iPad
// Pro against 68pt on a phone. scaleControl lets them grow for comfort on a
// bigger device and then stops. Phone sizes are unchanged.
const THUMB = scaleControl(60);
const CAPTURE_OUTER = scaleControl(58);
const CAPTURE_INNER = scaleControl(44);

// The ring has to be a proportion of the button, not of the screen. scale(5)
// grew the border linearly - 11pt on an iPad, 14pt on an iPad Pro - while the
// button itself stopped at 85pt, so the inner disc ended up wider than the
// space left inside the ring and painted over it: the shutter rendered as one
// solid white circle. 5/68 is the ratio the phone was drawn at, so phone sizes
// are unchanged.
const CAPTURE_BORDER = Math.round(CAPTURE_OUTER * (5 / 68));

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  preview: {
    flex: 1,
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  flashOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'white',
    zIndex: 5,
  },
  closeButton: {
    position: 'absolute',
    top: scale(40),
    right: scale(16),
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: scale(20),
    padding: scaleControl(8),
    zIndex: 10,
  },
  bottomArea: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: Platform.OS === 'ios' ? scale(30) : scale(18),
    backgroundColor: 'rgba(0,0,0,0.45)',
    zIndex: 10,
  },
  thumbnailStrip: {
    height: THUMB + scale(10),
    marginBottom: scale(8),
  },
  thumbnailContent: {
    paddingHorizontal: scale(12),
    paddingVertical: scale(5),
    gap: scale(8),
    alignItems: 'center',
  },
  thumbnailWrapper: {
    width: THUMB,
    height: THUMB,
  },
  thumbnail: {
    width: THUMB,
    height: THUMB,
    borderRadius: scale(6),
    borderWidth: 1.5,
    borderColor: Colors.white,
  },
  // Badge stays inside the thumbnail so the ScrollView never clips it
  removeButton: {
    position: 'absolute',
    top: scale(2),
    right: scale(2),
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: scale(10),
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scale(20),
  },
  sideControl: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButton: {
    width: CAPTURE_OUTER,
    height: CAPTURE_OUTER,
    borderRadius: CAPTURE_OUTER / 2,
    borderWidth: CAPTURE_BORDER,
    borderColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureDisabled: {
    opacity: 0.45,
  },
  innerCircle: {
    width: CAPTURE_INNER,
    height: CAPTURE_INNER,
    borderRadius: CAPTURE_INNER / 2,
    backgroundColor: Colors.white,
  },
  flipButton: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: scaleControl(30),
    padding: scaleControl(10),
  },
  doneButton: {
    backgroundColor: Colors.white,
    borderRadius: scale(18),
    padding: scaleControl(8),
  },
  doneText: {
    color: '#1a1a1a',
    fontWeight: '700',
    fontSize: theme.fontSize.md,
    },
  zoomRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: scale(10),
  },
  zoomChip: {
    minWidth: scaleControl(36),
    height: scaleControl(36),
    borderRadius: scaleControl(18),
    marginHorizontal: scale(5),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  zoomChipSelected: {
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  zoomChipText: {
    color: Colors.white,
    fontWeight: '600',
    fontSize: theme.fontSize.sm,
  },
  zoomChipTextSelected: {
    color: '#1a1a1a',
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
