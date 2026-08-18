import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  Linking,
  Platform,
  Animated,
  Easing,
  Pressable,
} from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCodeScanner,
  useCameraPermission,
} from 'react-native-vision-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  increaseFontSize,
  ModalPositions,
} from '../../../utils/Values';
import { useFontSize } from '../../../components/FontSizeContext';
import { parts_test_ids } from '../../../utils/AutomationTestId';

const TRACK_WIDTH = 48;
const TRACK_HEIGHT = 28;
const THUMB_SIZE = 22;
const THUMB_MARGIN = 3;

const ToggleSwitch = ({ value, onValueChange, testID }) => {
  const translateX = useRef(new Animated.Value(value ? TRACK_WIDTH - THUMB_SIZE - THUMB_MARGIN : THUMB_MARGIN)).current;
  const colorAnim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(translateX, {
        toValue: value ? TRACK_WIDTH - THUMB_SIZE - THUMB_MARGIN : THUMB_MARGIN,
        useNativeDriver: true,
        bounciness: 4,
      }),
      Animated.timing(colorAnim, {
        toValue: value ? 1 : 0,
        duration: 200,
        useNativeDriver: false,
      }),
    ]).start();
  }, [value]);

  const trackColor = colorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#D1D1D6', Colors.blue7],
  });

  return (
    <Pressable
      testID={testID}
      accessible={true}
      accessibilityLabel={testID}
      onPress={() => onValueChange?.(!value)}
      hitSlop={8}>
      <Animated.View style={[toggleStyles.track, { backgroundColor: trackColor }]}>
        <Animated.View style={[toggleStyles.thumb, { transform: [{ translateX }] }]} />
      </Animated.View>
    </Pressable>
  );
};

const toggleStyles = StyleSheet.create({
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    justifyContent: 'center',
  },
  thumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
});

const BarcodeScanner = ({ visible, onClose, onBarcodeScanned, warehouseChecked = false, onWarehouseToggle }) => {
  const { fontSize } = useFontSize();
  const device = useCameraDevice('back');
  const { hasPermission, requestPermission } = useCameraPermission();
  const [scannedCode, setScannedCode] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Request permission when modal opens
  useEffect(() => {
    if (visible && !hasPermission) {
      requestPermission();
    }
  }, [visible, hasPermission, requestPermission]);

  // Reset state when modal opens
  useEffect(() => {
    if (visible) {
      setScannedCode(null);
      setIsProcessing(false);
    }
  }, [visible]);

  // Barcode scanner
  const codeScanner = useCodeScanner({
    codeTypes: [
      'qr',
      'ean-13',
      'ean-8',
      'upc-a',
      'upc-e',
      'code-39',
      'code-128',
    ],
    onCodeScanned: (codes) => {
      if (!codes.length || scannedCode) return;

      const value = codes[0]?.value;
      if (!value) return;

      setScannedCode(value);
      onBarcodeScanned?.(value);
      setIsProcessing(true);

      setTimeout(() => {
        setIsProcessing(false);
        onClose?.();
      }, 1200);
    },
  });

  // ─────────────────────────────────────────────
  // iOS Simulator guard
  // ─────────────────────────────────────────────
  if (
    Platform.OS === 'ios' &&
    device &&
    device.isPhysicalDevice === false
  ) {
    return (
      <Modal visible={visible} transparent>
        <View style={styles.loadingView}>
          <Text style={styles.loadingText(fontSize)}>
            Camera is not available on iOS Simulator.
            Please use a real device.
          </Text>

          <TouchableOpacity
          testID={parts_test_ids.barcode_scanner_sim_close}
          accessible={true}
          accessibilityLabel={parts_test_ids.barcode_scanner_sim_close}
            onPress={onClose}
            style={{ marginTop: 20 }}>
            <Text style={styles.secondaryButtonText(fontSize)}>
              Close
            </Text>
          </TouchableOpacity>
        </View>
      </Modal>
    );
  }

  // ─────────────────────────────────────────────
  // Permission not granted
  // ─────────────────────────────────────────────
  if (!hasPermission) {
    return (
      <Modal visible={visible} transparent>
        <View style={styles.loadingView}>
          <Text style={styles.loadingText(fontSize)}>
            Camera permission is required to scan barcodes
          </Text>

          <TouchableOpacity
          testID={parts_test_ids.barcode_scanner_open_settings}
          accessible={true}
          accessibilityLabel={parts_test_ids.barcode_scanner_open_settings}
            style={styles.actionButton}
            onPress={() => Linking.openSettings()}>
            <Text style={styles.actionButtonText(fontSize)}>
              Open Settings
            </Text>
          </TouchableOpacity>

          <TouchableOpacity testID={parts_test_ids.barcode_scanner_cancel} accessible={true} accessibilityLabel={parts_test_ids.barcode_scanner_cancel} onPress={onClose}>
            <Text style={styles.secondaryButtonText(fontSize)}>
              Cancel
            </Text>
          </TouchableOpacity>
        </View>
      </Modal>
    );
  }

  // ─────────────────────────────────────────────
  // Device not ready
  // ─────────────────────────────────────────────
  if (!device) {
    return (
      <Modal visible={visible} transparent>
        <View style={styles.loadingView}>
          <ActivityIndicator size="large" color={Colors.blue7} />
          <Text style={styles.loadingText(fontSize)}>Initializing camera...</Text>
        </View>
      </Modal>
    );
  }

  // ─────────────────────────────────────────────
  // Camera UI
  // ─────────────────────────────────────────────
  return (
    <Modal
      visible={visible}
      transparent
      animationType={ModalPositions.FADE}
      onRequestClose={onClose}>
      <View style={styles.container}>
        <Camera
          style={styles.preview}
          device={device}
          isActive={visible}
          enableZoomGesture
          codeScanner={scannedCode ? undefined : codeScanner} // disable after first scan
        />

        <TouchableOpacity testID={parts_test_ids.barcode_scanner_close} accessible={true} accessibilityLabel={parts_test_ids.barcode_scanner_close} style={styles.closeButton} onPress={onClose}>
          <Icon name="close" size={28} color={Colors.white} />
        </TouchableOpacity>

        <View style={styles.scanArea}>
          <View style={styles.scanFrame}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>

          <Text style={styles.scanHint(fontSize)}>
            Position barcode within the frame
          </Text>

          {isProcessing && (
            <ActivityIndicator
              size="small"
              color={Colors.blue7}
              style={{ marginTop: 10 }}
            />
          )}
        </View>

        {scannedCode && (
          <View style={styles.resultContainer}>
            <Text style={styles.resultLabel(fontSize)}>Scanned Code</Text>
            <Text style={styles.resultCode(fontSize)}>{scannedCode}</Text>
          </View>
        )}

        <View style={styles.bottomBar}>
          <View style={styles.warehouseBox}>
            <Icon name="business-outline" size={18} color={Colors.white} />
            <Text style={styles.warehouseLabel(fontSize)}>Warehouse</Text>
            <ToggleSwitch
              testID={parts_test_ids.barcode_scanner_warehouse_toggle}
              value={warehouseChecked}
              onValueChange={onWarehouseToggle}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default BarcodeScanner;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  preview: {
    flex: 1,
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 22,
    padding: 10,
    zIndex: 10,
  },
  loadingView: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  loadingText: fontSize => ({
    marginTop: 14,
    color: Colors.white,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    textAlign: 'center',
  }),
  actionButton: {
    marginTop: 22,
    paddingVertical: 12,
    paddingHorizontal: 28,
    // backgroundColor: Colors.blue7,
    borderRadius: 10,
  },
  actionButtonText: fontSize => ({
    color: Colors.white,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  secondaryButtonText: fontSize => ({
    marginTop: 18,
    color: Colors.white,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
  scanArea: {
    position: 'absolute',
    top: '30%',
    left: '10%',
    right: '10%',
    alignItems: 'center',
  },
  scanFrame: {
    width: '80%',
    height: 200,
    borderWidth: 2,
    borderColor: Colors.blue7,
    borderRadius: 12,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: Colors.blue7,
  },
  topLeft: {
    top: -2,
    left: -2,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 12,
  },
  topRight: {
    top: -2,
    right: -2,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 12,
  },
  bottomLeft: {
    bottom: -2,
    left: -2,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 12,
  },
  bottomRight: {
    bottom: -2,
    right: -2,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 12,
  },
  scanHint: fontSize => ({
    marginTop: 18,
    color: Colors.white,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    textAlign: 'center',
  }),
  resultContainer: {
    position: 'absolute',
    bottom: 140,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.85)',
    padding: 16,
    borderRadius: 12,
  },
  resultLabel: fontSize => ({
    color: Colors.white,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginBottom: 6,
  }),
  resultCode: fontSize => ({
    color: Colors.blue7,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
  },
  warehouseBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  warehouseLabel: fontSize => ({
    color: Colors.white,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
});
