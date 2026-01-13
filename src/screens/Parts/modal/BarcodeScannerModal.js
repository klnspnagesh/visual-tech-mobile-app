import React, {useRef, useState, useEffect, useCallback} from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import {
  Camera,
  useCameraDevices,
  useCameraPermission,
  useCameraFormat,
} from 'react-native-vision-camera';
import BarcodeScanning from '@react-native-ml-kit/barcode-scanning';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  increaseFontSize,
  ModalPositions,
} from '../../../utils/Values';
import {useFontSize} from '../../../components/FontSizeContext';

const BarcodeScannerModal = ({visible, onClose, onBarcodeScanned}) => {
  const cameraRef = useRef(null);
  const devices = useCameraDevices();
  const {hasPermission, requestPermission} = useCameraPermission();
  const {fontSize} = useFontSize();
  const [isScanning, setIsScanning] = useState(false);
  const [scannedCode, setScannedCode] = useState(null);
  const scanIntervalRef = useRef(null);
const scanningRef = useRef(false);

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
    if (!camera) {
      camera = allDevices.find(d => d.position === position && d.minZoom <= 1);
    }
    if (!camera) {
      camera = allDevices.find(d => d.position === position);
    }
    return camera || null;
  };

  const backCamera = getCameraByPosition('back');
  const device = backCamera;

const format = useCameraFormat(device, [
  { fps: 30 },
  { videoResolution: 'max' },
  { photoResolution: 'max' },
  { autoFocusSystem: 'phase-detection' },
]);

if (!device || !hasPermission || !format) {
  return <LoadingView />;
}

  useEffect(() => {
    const checkPermission = async () => {
      if (visible && !hasPermission) {
        await requestPermission();
      }
    };
    checkPermission();

    if (visible) {
      setScannedCode(null);
      setIsScanning(false);
    }

    return () => {
      if (scanIntervalRef?.current) {
        clearInterval(scanIntervalRef?.current);
        scanIntervalRef.current = null;
      }
    };
  }, [visible, hasPermission]);

  const scanBarcode = useCallback(async () => {
    if (cameraRef.current && !isScanning && device) {
      try {
        setIsScanning(true);
        const photo = await cameraRef.current.takePhoto({
          qualityPrioritization: 'quality',
          flash: 'off',
          enableShutterSound: false,
        });

        const imagePath = photo.path;
        console.log('Scanning image at path:', imagePath);

        // Remove file:// prefix if present for ML Kit
        const cleanPath = Platform.OS==='ios' ? imagePath : imagePath.replace('file://', '');
        console.log(cleanPath,'cleanPathcleanPath')

        try {
          const barcodes = await BarcodeScanning.scan(imagePath);
          console.log('Barcode scan result:', barcodes);
          console.log('Number of barcodes found:', barcodes?.length || 0);

          if (barcodes && barcodes.length > 0) {
            const barcode = barcodes[0];
            const barcodeValue = barcode.value || '';
            console.log('Barcode value extracted:', barcodeValue);

            setScannedCode(barcodeValue);
            if (onBarcodeScanned) {
              onBarcodeScanned(barcodeValue);
            }

            // Stop scanning and close after delay
            setIsScanning(false);
            if (scanIntervalRef?.current) {
              clearInterval(scanIntervalRef?.current);
              scanIntervalRef.current = null;
            }

            setTimeout(() => {
              onClose();
            }, 1500);
            return true; // Found barcode
          }
        } catch (scanError) {
          console.error('Barcode scanning error:', scanError);
          // Try with file:// prefix as fallback
          try {
            const barcodes = await BarcodeScanning.scan(`file://${cleanPath}`);
            if (barcodes && barcodes.length > 0) {
              const barcode = barcodes[0];
              const barcodeValue = barcode.value || '';
              setScannedCode(barcodeValue);
              if (onBarcodeScanned) {
                onBarcodeScanned(barcodeValue);
              }
              setIsScanning(false);
              if (scanIntervalRef?.current) {
                clearInterval(scanIntervalRef?.current);
                scanIntervalRef.current = null;
              }
              setTimeout(() => {
                onClose();
              }, 1500);
              return true;
            }
          } catch (fallbackError) {
            console.error('Fallback scan also failed:', fallbackError);
          }
        }
      } catch (error) {
        console.error('Photo capture error:', error);
      } finally {
        setIsScanning(false);
      }
    }
    return false;
  }, [device, isScanning, onBarcodeScanned, onClose]);


const startContinuousScanning = useCallback(() => {
  scanningRef.current = true;

  const scanLoop = async () => {
    if (!scanningRef?.current) return;

    const found = await scanBarcode();

    if (!found && scanningRef?.current) {
      setTimeout(scanLoop, 1500); // controlled loop
    }
  };

  scanLoop();
}, [scanBarcode]);

const stopContinuousScanning = useCallback(() => {
  scanningRef.current = false;
  setIsScanning(false);
}, []);

  useEffect(() => {
    if (visible && device && hasPermission && format) {
      // Start continuous scanning when modal opens
      const timer = setTimeout(() => {
        startContinuousScanning();
      }, 1000); // Wait 1 second for camera to initialize

      return () => {
        clearTimeout(timer);
        stopContinuousScanning();
      };
    }
  }, [visible, device, hasPermission, format, startContinuousScanning, stopContinuousScanning]);

  if (device == null || !hasPermission || !format) {
    return (
      <Modal
        visible={visible}
        transparent
        animationType={ModalPositions.FADE}
        onRequestClose={onClose}>
        <View style={styles.container}>
          <View style={styles.permissionView}>
            <Text style={styles.permissionText(fontSize)}>
              Camera permission is required to scan barcodes
            </Text>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Text style={styles.closeButtonText(fontSize)}>Close</Text>
            </TouchableOpacity>
          </View>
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
          ref={cameraRef}
          style={styles.preview}
          format={format}
          device={device}
          isActive={visible}
          photo={true}
          enableZoomGesture={true}
          enableHighQualityPhotos={true}
          enableAutoFocus={true}
            photoQualityBalance="quality"
            outputOrientation="preview"
            zoom={1}
        />

        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Icon name="close" size={28} color={Colors.white} />
        </TouchableOpacity>

        <View style={styles.scanArea}>
          <View style={styles.scanFrame}>
            {/* Corner indicators */}
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>
          <Text style={styles.scanHint(fontSize)}>
            Position barcode within the frame
          </Text>
          {isScanning && (
            <ActivityIndicator 
              size="small" 
              color={Colors.blue7} 
              style={styles.scanningIndicator}
            />
          )}
        </View>

        {scannedCode && (
          <View style={styles.resultContainer}>
            <Text style={styles.resultLabel(fontSize)}>Scanned Code:</Text>
            <Text style={styles.resultCode(fontSize)}>{scannedCode}</Text>
          </View>
        )}
      </View>
    </Modal>
  );
};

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
    zIndex: 5,
  },
  scanFrame: {
    width: '80%',
    height: 200,
    borderWidth: 2,
    borderColor: Colors.blue7,
    borderRadius: 10,
    backgroundColor: 'transparent',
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
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 8,
    borderRadius: 8,
  }),
  scanningIndicator: {
    marginTop: 10,
  },
  resultContainer: {
    position: 'absolute',
    bottom: 140,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 15,
    borderRadius: 10,
    zIndex: 10,
  },
  resultLabel: fontSize => ({
    color: Colors.white,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginBottom: 5,
  }),
  resultCode: fontSize => ({
    color: Colors.blue7,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  permissionView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 20,
  },
  permissionText: fontSize => ({
    color: Colors.white,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    textAlign: 'center',
    marginBottom: 20,
  }),
  closeButtonText: fontSize => ({
    color: Colors.white,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    padding: 10,
    backgroundColor: Colors.blue7,
    borderRadius: 8,
  }),
});

export default BarcodeScannerModal;