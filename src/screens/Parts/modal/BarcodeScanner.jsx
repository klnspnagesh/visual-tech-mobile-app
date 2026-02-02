import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Camera, useCameraDevice, useCodeScanner } from 'react-native-vision-camera';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  increaseFontSize,
  ModalPositions,
} from '../../../utils/Values';
import { useFontSize } from '../../../components/FontSizeContext';

const BarcodeScanner = ({ visible, onClose, onBarcodeScanned }) => {
  const { fontSize } = useFontSize();
  const device = useCameraDevice('back');
  const [scannedCode, setScannedCode] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Setup native barcode scanner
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

      // Close modal after 1.2s
      setTimeout(() => {
        setIsProcessing(false);
        onClose?.();
      }, 1200);
    },
  });

  // Reset scanned code when modal opens
  useEffect(() => {
    if (visible) {
      setScannedCode(null);
      setIsProcessing(false);
    }
  }, [visible]);

  if (!device) {
    return (
      <Modal visible={visible} transparent>
        <View style={styles.loadingView}>
          <ActivityIndicator size="large" color={Colors.blue7} />
          <Text style={styles.loadingText(fontSize)}>Loading camera...</Text>
        </View>
      </Modal>
    );
  }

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

        {/* Close button */}
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Icon name="close" size={28} color={Colors.white} />
        </TouchableOpacity>

        {/* Scan area overlay */}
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

        {/* Show scanned code */}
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
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 10,
    zIndex: 10,
  },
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
    borderRadius: 10,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: Colors.blue7,
  },
  topLeft: {
    top: -2,
    left: -2,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 10,
  },
  topRight: {
    top: -2,
    right: -2,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 10,
  },
  bottomLeft: {
    bottom: -2,
    left: -2,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 10,
  },
  bottomRight: {
    bottom: -2,
    right: -2,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 10,
  },
  scanHint: fontSize => ({
    marginTop: 20,
    color: Colors.white,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 8,
    borderRadius: 8,
    textAlign: 'center',
  }),
  resultContainer: {
    position: 'absolute',
    bottom: 140,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 15,
    borderRadius: 10,
  },
  resultLabel: fontSize => ({
    color: Colors.white,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginBottom: 4,
  }),
  resultCode: fontSize => ({
    color: Colors.blue7,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  loadingView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.85)',
  },
  loadingText: fontSize => ({
    color: Colors.white,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginTop: 10,
  }),
});
