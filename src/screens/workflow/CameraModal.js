import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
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
  NativeModules,
} from 'react-native';
import RNFS from 'react-native-fs';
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
const LIVE_DETECT_INTERVAL_MS = 450;
const LIVE_MIN_AREA = 0.05;
const LIVE_STABLE_CENTER = 0.04;
const LIVE_STABLE_SIZE = 0.12;
const LIVE_STABLE_FRAMES = 3;
const LIVE_OUTLINE_ANIMATION_MS = 250;

const quadBox = quad => {
  const xs = [quad[0], quad[2], quad[4], quad[6]];
  const ys = [quad[1], quad[3], quad[5], quad[7]];
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  return {
    centerX: Math.min(...xs) + width / 2,
    centerY: Math.min(...ys) + height / 2,
    width,
    height,
  };
};

const isSameQuad = (a, b) => {
  if (!a || !b || a.length !== 8 || b.length !== 8) return false;
  const prev = quadBox(a);
  const next = quadBox(b);
  const centerShift = Math.max(
    Math.abs(prev.centerX - next.centerX),
    Math.abs(prev.centerY - next.centerY),
  );
  const sizeChange = Math.max(
    Math.abs(prev.width - next.width) / Math.max(prev.width, next.width, 0.01),
    Math.abs(prev.height - next.height) / Math.max(prev.height, next.height, 0.01),
  );
  return centerShift < LIVE_STABLE_CENTER && sizeChange < LIVE_STABLE_SIZE;
};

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
  autoCapture = false,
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
  const [selectedFactor, setSelectedFactor] = useState(1);
  const pinchStartZoom = useRef(neutralZoom);

  useEffect(() => {
    setZoom(device?.neutralZoom ?? 1);
    setSelectedFactor(1);
  }, [device?.id, device?.neutralZoom]);

  const clampZoom = value =>
    Math.min(
      Math.max(value, device?.minZoom ?? 1),
      Math.min(device?.maxZoom ?? 1, neutralZoom * 4),
    );

  // Same chips on every phone. .5x is left out because Android (CameraX) only
  // exposes the ultra-wide lens on some phones, and 8x because budget phones
  // (e.g. Galaxy A15) top out at 4x.
  const zoomPresets = device
    ? [1, 2, 4].map(factor => ({factor, value: clampZoom(neutralZoom * factor)}))
    : [];

  // Tapped chip wins, so chips clamped to the same zoom don't swap
  // highlights; after a pinch the nearest chip is highlighted.
  const activePreset =
    zoomPresets.find(preset => preset.factor === selectedFactor) ||
    zoomPresets.reduce(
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
      setSelectedFactor(null);
    })
    .onUpdate(event => {
      setZoom(clampZoom(pinchStartZoom.current * event.scale));
    });

  const {DocumentEdgeDetector} = NativeModules;
  const liveDetectionEnabled =
    autoCapture &&
    !cameraFlip &&
    typeof DocumentEdgeDetector?.detectQuad === 'function';
  const enableVideoForSnapshot = Platform.OS === 'ios' && liveDetectionEnabled;
  const [liveQuad, setLiveQuad] = useState(null);
  const [stableCount, setStableCount] = useState(0);
  const [autoOn, setAutoOn] = useState(true);
  const [viewSize, setViewSize] = useState({width: 0, height: 0});
  const lastQuadRef = useRef(null);
  const stableRef = useRef(0);
  const detectingRef = useRef(false);
  const capturingRef = useRef(false);
  const viewAspectRef = useRef(0);
  const autoOnRef = useRef(true);
  const captureRef = useRef(null);
  autoOnRef.current = autoOn;

  const resetLiveDetection = () => {
    lastQuadRef.current = null;
    stableRef.current = 0;
    setLiveQuad(null);
    setStableCount(0);
  };

  useEffect(() => {
    if (!liveDetectionEnabled || !hasPermission || !device) return undefined;
    let cancelled = false;
    const timer = setInterval(async () => {
      if (cancelled || detectingRef.current || capturingRef.current || !cameraRef.current) return;
      detectingRef.current = true;
      let snapshotPath = null;
      try {
        const snapshot = await cameraRef.current.takeSnapshot({quality: 40});
        snapshotPath = snapshot.path;
        const result = Platform.OS === 'ios'
          ? await DocumentEdgeDetector.detectQuad(snapshot.path, viewAspectRef.current)
          : await DocumentEdgeDetector.detectQuad(snapshot.path);
        if (cancelled) return;
        const corners =
          result?.found && result.areaFraction >= LIVE_MIN_AREA ? result.corners : null;
        if (corners && isSameQuad(corners, lastQuadRef.current)) {
          stableRef.current += 1;
        } else {
          stableRef.current = corners ? 1 : 0;
        }
        lastQuadRef.current = corners;
        setLiveQuad(corners);
        setStableCount(stableRef.current);
        if (corners && stableRef.current >= LIVE_STABLE_FRAMES && autoOnRef.current) {
          stableRef.current = 0;
          captureRef.current?.(corners);
        }
      } catch (_) {
        if (!cancelled) resetLiveDetection();
      } finally {
        detectingRef.current = false;
        if (snapshotPath) {
          RNFS.unlink(snapshotPath.replace('file://', '')).catch(() => {});
        }
      }
    }, LIVE_DETECT_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
      resetLiveDetection();
    };
  }, [liveDetectionEnabled, hasPermission, device, DocumentEdgeDetector]);

  const liveStatusText = !liveQuad
    ? 'Fit the dataplate inside the frame'
    : stableCount >= LIVE_STABLE_FRAMES - 1
      ? 'Hold steady…'
      : 'Dataplate detected';

  const outlineLeft = useRef(new Animated.Value(0)).current;
  const outlineTop = useRef(new Animated.Value(0)).current;
  const outlineWidth = useRef(new Animated.Value(0)).current;
  const outlineHeight = useRef(new Animated.Value(0)).current;
  const outlineShownRef = useRef(false);

  useLayoutEffect(() => {
    if (!liveQuad || viewSize.width <= 0) {
      outlineShownRef.current = false;
      return;
    }
    const box = quadBox(liveQuad);
    const targets = [
      [outlineLeft, (box.centerX - box.width / 2) * viewSize.width],
      [outlineTop, (box.centerY - box.height / 2) * viewSize.height],
      [outlineWidth, box.width * viewSize.width],
      [outlineHeight, box.height * viewSize.height],
    ];
    if (!outlineShownRef.current) {
      targets.forEach(([value, to]) => value.setValue(to));
      outlineShownRef.current = true;
      return;
    }
    Animated.parallel(
      targets.map(([value, to]) =>
        Animated.timing(value, {
          toValue: to,
          duration: LIVE_OUTLINE_ANIMATION_MS,
          useNativeDriver: false,
        }),
      ),
    ).start();
  }, [liveQuad, viewSize.width, viewSize.height, outlineLeft, outlineTop, outlineWidth, outlineHeight]);

  const liveOutlineSteady = stableCount >= LIVE_STABLE_FRAMES - 1;

  const triggerFlash = () => {
    flashOpacity.setValue(1);
    Animated.timing(flashOpacity, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const capturePhoto = async detectedQuad => {
    if (!cameraRef.current || isCapturing || capturingRef.current) return;
    const quadForCrop = !liveDetectionEnabled
      ? null
      : Array.isArray(detectedQuad)
        ? detectedQuad
        : autoOnRef.current
          ? lastQuadRef.current
          : null;
    if (capturedPhotos.length >= MAX_PHOTOS) {
      Alert.alert('Limit reached', `Maximum ${MAX_PHOTOS} photos allowed.`);
      return;
    }

    capturingRef.current = true;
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
        takePicture({
          path: fullPath,
          width: photo.width,
          height: photo.height,
          quad: quadForCrop,
          viewAspect: viewSize.height > 0 ? viewSize.width / viewSize.height : 0,
        });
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
      capturingRef.current = false;
      setIsCapturing(false);
    }
  };
  captureRef.current = capturePhoto;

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
        <View
          style={styles.container}
          onLayout={event => {
            const {width, height} = event.nativeEvent.layout;
            viewAspectRef.current = height > 0 ? width / height : 0;
            setViewSize({width, height});
          }}>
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
                  video={enableVideoForSnapshot}
                  enableZoomGesture={false}
                  // Depth delivery on iOS multi-lens cameras locks videoZoomFactor,
                  // so the zoom presets and pinch would do nothing.
                  enableDepthData={false}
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
              video={enableVideoForSnapshot}
              enableZoomGesture={true}
              enableDepthData={true}
              enableHighQualityPhotos={true}
              photoQualityBalance="quality"
              outputOrientation="preview"
              zoom={1}
            />
          )}

          {liveDetectionEnabled && liveQuad && viewSize.width > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.liveOutline,
                liveOutlineSteady && styles.liveOutlineSteady,
                {left: outlineLeft, top: outlineTop, width: outlineWidth, height: outlineHeight},
              ]}
            />
          )}

          {liveDetectionEnabled && (
            <View style={styles.liveStatusRow} pointerEvents="box-none">
              <Pressable
                style={[styles.autoChip, autoOn && styles.autoChipOn]}
                onPress={() => setAutoOn(prev => !prev)}>
                <Text style={[styles.autoChipText, autoOn && styles.autoChipTextOn]}>
                  {autoOn ? 'AUTO ON' : 'AUTO OFF'}
                </Text>
              </Pressable>
              <Text style={styles.liveStatusText} numberOfLines={1}>
                {liveStatusText}
              </Text>
            </View>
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

            {zoomEnabled && zoomPresets.length > 0 && (
              <View style={styles.zoomRow}>
                {zoomPresets.map(preset => {
                  const selected = activePreset?.factor === preset.factor;
                  return (
                    <Pressable
                      key={preset.factor}
                      style={[styles.zoomChip, selected && styles.zoomChipSelected]}
                      onPress={() => {
                        setSelectedFactor(preset.factor);
                        setZoom(preset.value);
                      }}>
                      <Text style={[styles.zoomChipText, selected && styles.zoomChipTextSelected]}>
                        {preset.factor}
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
  liveOutline: {
    position: 'absolute',
    borderWidth: 4,
    borderRadius: scale(6),
    borderColor: '#facc15',
    backgroundColor: 'rgba(250,204,21,0.12)',
  },
  liveOutlineSteady: {
    borderColor: '#22c55e',
    backgroundColor: 'rgba(34,197,94,0.18)',
  },
  liveStatusRow: {
    position: 'absolute',
    top: scale(40),
    left: scale(16),
    right: scale(72),
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
  },
  autoChip: {
    paddingHorizontal: scale(10),
    minHeight: scaleControl(32),
    borderRadius: scaleControl(16),
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    marginRight: scale(8),
  },
  autoChipOn: {
    backgroundColor: '#22c55e',
  },
  autoChipText: {
    color: Colors.white,
    fontWeight: '700',
    fontSize: theme.fontSize.xs,
  },
  autoChipTextOn: {
    color: '#0b2e13',
  },
  liveStatusText: {
    flex: 1,
    color: Colors.white,
    fontWeight: '600',
    fontSize: theme.fontSize.sm,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowRadius: 3,
  },
  zoomRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: scale(10),
  },
  zoomChip: {
    minWidth: scaleControl(36),
    minHeight: scaleControl(36),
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
