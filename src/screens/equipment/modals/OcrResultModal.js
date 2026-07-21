import React from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
} from '../../../utils/Values';
import { useFontSize } from '../../../components/FontSizeContext';

const FIELD_LABELS = {
  // Dataplate OCR parsed fields
  productName: 'Product Name',
  model: 'Model',
  capacity: 'Capacity',
  volts: 'Volts',
  serialNumber: 'Serial Number',
  manufacturerName: 'Manufacturer',
  manufactureDate: 'Manufacture Date',
  // API result fields
  'Serial Number': 'Serial Number',
  Manufacturer: 'Manufacturer',
  Type: 'Equipment Type',
  'Model Number': 'Model Number',
  Note: 'Note',
  Location: 'Location',
  'Warranty Date': 'Warranty Date',
};

const OcrResultModal = ({
  visible,
  data,
  rawOcrText,
  debugRawText,
  debugImageBase64,
  debugEdgeCropBase64,
  edgeDetectorCropped,
  onConfirm,
  onCancel,
}) => {
  const { fontSize } = useFontSize();

  const isRawMode = rawOcrText !== null && rawOcrText !== undefined;

  const fields = !isRawMode
    ? Object.entries(FIELD_LABELS)
        .map(([key, label]) => ({ key, label, value: data?.[key] || '' }))
        .filter(f => f.value)
    : [];

  const hasContent = isRawMode ? !!rawOcrText?.trim() : fields.length > 0;

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTapArea} onPress={onCancel} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title(fontSize)}>OCR Results</Text>
            <Text style={styles.subtitle(fontSize)}>
              Review extracted data before applying
            </Text>
          </View>

          <ScrollView
            style={styles.scroll}
            keyboardShouldPersistTaps="handled">
            {!hasContent ? (
              <Text style={styles.emptyText(fontSize)}>
                No data could be extracted from the image.
              </Text>
            ) : isRawMode ? (
              <View style={styles.row}>
                <Text style={styles.label(fontSize)}>Extracted Text</Text>
                <Text style={styles.value(fontSize)}>{rawOcrText}</Text>
              </View>
            ) : (
              fields.map(({ key, label, value }) => (
                <View key={key} style={styles.row}>
                  <Text style={styles.label(fontSize)}>{label}</Text>
                  <Text style={styles.value(fontSize)}>{value}</Text>
                </View>
              ))
            )}
            {!isRawMode && !!debugEdgeCropBase64 && (
              <View style={styles.row}>
                <Text style={styles.label(fontSize)}>
                  OpenCV edge detection (debug) — {edgeDetectorCropped ? 'cropped a quad' : 'no confident quad found, used full scan'}
                </Text>
                <Image
                  source={{ uri: `data:image/jpeg;base64,${debugEdgeCropBase64}` }}
                  style={styles.debugImage}
                  resizeMode="contain"
                />
              </View>
            )}
            {!isRawMode && !!debugImageBase64 && (
              <View style={styles.row}>
                <Text style={styles.label(fontSize)}>Image sent to OCR (debug)</Text>
                <Image
                  source={{ uri: `data:image/jpeg;base64,${debugImageBase64}` }}
                  style={styles.debugImage}
                  resizeMode="contain"
                />
              </View>
            )}
            {!isRawMode && !!debugRawText?.trim() && (
              <View style={styles.row}>
                <Text style={styles.label(fontSize)}>Raw OCR Text (debug)</Text>
                <Text style={styles.value(fontSize)}>{debugRawText}</Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.buttons}>
            <Pressable style={styles.cancelBtn} onPress={onCancel}>
              <Text style={styles.cancelText(fontSize)}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.confirmBtn, !hasContent && styles.disabledBtn]}
              onPress={hasContent ? onConfirm : undefined}>
              <Text style={styles.confirmText(fontSize)}>Apply</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default OcrResultModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  backdropTapArea: {
    flex: 1,
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
    maxHeight: '75%',
    overflow: 'hidden',
  },
  header: {
    marginBottom: 12,
  },
  title: fontSize => ({
    fontSize: increaseFontSize(FontsValues.LARGE || 18, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
  }),
  subtitle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL || 13, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.gray4 || '#888',
    marginTop: 2,
  }),
  scroll: {
    flexShrink: 1,
    marginBottom: 16,
  },
  debugImage: {
    width: '100%',
    height: 220,
    marginTop: 6,
    backgroundColor: '#eee',
  },
  row: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  label: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL || 12, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.gray4 || '#888',
    marginBottom: 2,
  }),
  value: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM || 14, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.black,
  }),
  emptyText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM || 14, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.gray4 || '#888',
    textAlign: alignProps.ITEMSCENTER,
    paddingVertical: 20,
  }),
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.gray4 || '#ccc',
    alignItems: alignProps.ITEMSCENTER,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: Colors.blue_6,
    alignItems: alignProps.ITEMSCENTER,
  },
  disabledBtn: {
    opacity: 0.4,
  },
  cancelText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM || 14, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
  }),
  confirmText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM || 14, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.white,
  }),
});
