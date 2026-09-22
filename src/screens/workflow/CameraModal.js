import React, {useRef, useState} from 'react';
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
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
import Loader from '../../utils/Loader';
import ImageResizer from 'react-native-image-resizer';
import RNFS from 'react-native-fs';
import {ModalPositions} from '../../utils/Values';
import {scale, scaleControl} from '../../utils/Responsive';
import { openPhotoEditor as openNativeEditor } from '../../utils/PhotoEditor';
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
}) => {
  const cameraRef = useRef(null);
  const devices = useCameraDevices();
  const {hasPermission} = useCameraPermission();
  const [capturedPhotos, setCapturedPhotos] = useState([]);
  const [isCapturing, setIsCapturing] = useState(false);
  const flashOpacity = useRef(new Animated.Value(0)).current;
  const [editingPhotoIndex, setEditingPhotoIndex] = useState(null);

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

  const backCamera = getCameraByPosition('back');
  const frontCamera = getCameraByPosition('front');
  const device = cameraFlip ? frontCamera : backCamera;

  const format = useCameraFormat(device, [
    {fps: 60},
    {autoFocusSystem: 'phase-detection'},
    {photoResolution: 'max'},
    {videoResolution: 'max'},
  ]);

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
      // Use takePhoto on both platforms to capture at full sensor resolution
      // Important for marked images: ensures high quality capture for annotations
      const photo = await cameraRef.current.takePhoto({
        qualityPrioritization: 'quality',
        flash: 'off',
        enableShutterSound: true,
      });

      // Store original path for high-quality capture in editor.
      // vision-camera's photo.path may already be a file:// URI on iOS, so guard
      // against double-prefixing (`file://file:///...`).
      const originalPhotoUri = photo.path.startsWith('file://')
        ? photo.path
        : `file://${photo.path}`;

      // Canvas has max texture limit (~2048 safe max to avoid crashes)
      const MAX_SAFE_CANVAS = 2048;

      let displayWidth = photo.width;
      let displayHeight = photo.height;

      if (photo.width > MAX_SAFE_CANVAS || photo.height > MAX_SAFE_CANVAS) {
        const aspectRatio = photo.width / photo.height;
        if (photo.width >= photo.height) {
          displayWidth = MAX_SAFE_CANVAS;
          displayHeight = Math.round(MAX_SAFE_CANVAS / aspectRatio);
        } else {
          displayHeight = MAX_SAFE_CANVAS;
          displayWidth = Math.round(MAX_SAFE_CANVAS * aspectRatio);
        }
      }

      // Create scaled display version for canvas safety, keep original for editing
      const resized = await ImageResizer.createResizedImage(
        photo.path,
        displayWidth,
        displayHeight,
        'JPEG',
        98,
        0,
      );

      const displayUri = `file://${resized.path}`;
      const captured = {
        path: displayUri,
        originalPath: originalPhotoUri,
        name: `${Date.now()}.jpg`,
        size: 0,
      };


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

  const openPhotoEditor = async index => {
    try {
      const photo = capturedPhotos[index];
      // Re-edit from current PNG if already edited, otherwise use original high-res
      const photoPath = photo.edited
        ? photo.path
        : (photo.originalPath || photo.path);

      const result = await openNativeEditor(photoPath);

      // Handle the result - pass index directly to avoid state timing issues
      handlePhotoEdit(index, {
        imagePath: result.imagePath,
        strokes: result.strokes || [],
        hasMarkup: result.strokes && result.strokes.length > 0,
        isCropped: result.isCropped || false,
        cropWidth: result.cropWidth || 0,
        cropHeight: result.cropHeight || 0,
        imageSize: { width: 600, height: 900 },
        scaleFactors: { scaleX: 1, scaleY: 1 },
      });
    } catch (error) {
      // User closed the editor — not an error, just ignore it
      if (error?.message?.toLowerCase().includes('cancel')) return;
      console.error('Error opening photo editor:', error);
      Alert.alert('Error', 'Failed to open photo editor: ' + error.message);
    }
  };

  const handlePhotoEdit = async (photoIndex, result) => {
    if (photoIndex === null || photoIndex === undefined) return;

    try {
      const editedImagePath = `file://${result.imagePath}`;

      const editedPhoto = {
        ...capturedPhotos[photoIndex],
        path: editedImagePath,
        edited: result.hasMarkup || result.isCropped ? true : false,
        strokes: result.strokes || [],
        hasMarkup: result.hasMarkup || false,
        isCropped: result.isCropped || false,
        cropWidth: result.cropWidth || 0,
        cropHeight: result.cropHeight || 0,
        editTime: Date.now().toString(),
      };

      // Replace photo in list
      setCapturedPhotos(prev => {
        const updated = [...prev];
        updated[photoIndex] = editedPhoto;
        return updated;
      });

    } catch (error) {
      console.error('Error saving edited photo:', error);
      Alert.alert('Error', 'Failed to save edited photo');
    }
  };

  const removePhoto = index => {
    setCapturedPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const handleDone = async () => {
    if (capturedPhotos.length === 0) return;
    setcameraSwitch(false);

    const photosWithMarkup = await Promise.all(
      capturedPhotos.map(async (photo) => {
        let uploadPath = (photo.hasMarkup || photo.isCropped)
          ? photo.path
          : (photo.originalPath || photo.path);

        return {
          ...photo,
          markup: photo.hasMarkup ? { strokes: photo.strokes, hasMarkup: true } : null,
          uploadPath,
        };
      })
    );

    takePicture(photosWithMarkup);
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
                  <View key={`thumb-${index}-${photo.editTime}`} style={styles.thumbnailWrapper}>
                    <Pressable
                      onPress={() => openPhotoEditor(index)}
                      style={styles.thumbnailButton}>
                      <Image
                        key={`img-${photo.path}-${photo.editTime}`}
                        source={{uri: photo.path + '?time=' + (photo.editTime || Date.now())}}
                        style={styles.thumbnail}
                        onError={(e) => console.log('Image load error:', e)}
                        defaultSource={null}
                      />
                      {photo.hasMarkup && (
                        <View style={styles.editedBadge}>
                          <Icon name="checkmark" size={scale(12)} color={Colors.white} />
                        </View>
                      )}
                      {photo.edited && !photo.hasMarkup && (
                        <View style={styles.editedBadge}>
                          <Icon name="checkmark" size={scale(12)} color={Colors.white} />
                        </View>
                      )}
                    </Pressable>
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

        {/* Using native photo editor - no modal needed */}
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
  thumbnailButton: {
    width: THUMB,
    height: THUMB,
    position: 'relative',
  },
  thumbnail: {
    width: THUMB,
    height: THUMB,
    borderRadius: scale(6),
    borderWidth: 1.5,
    borderColor: Colors.white,
  },
  editedBadge: {
    position: 'absolute',
    bottom: scale(2),
    right: scale(2),
    backgroundColor: '#4CAF50',
    borderRadius: scale(10),
    width: scale(18),
    height: scale(18),
    justifyContent: 'center',
    alignItems: 'center',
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
