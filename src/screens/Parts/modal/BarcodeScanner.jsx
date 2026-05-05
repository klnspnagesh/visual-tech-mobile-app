import React, { useState, useEffect } from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  Linking,
  Platform,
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

const BarcodeScanner = ({ visible, onClose, onBarcodeScanned }) => {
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
});
