import React, { useRef, useState, useEffect } from 'react';
import { Modal, View, Text, Pressable, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import SignatureCanvas from 'react-native-signature-canvas';
import Icon from 'react-native-vector-icons/Ionicons';
import EditPencilIcon from '../../assets/Images/EditPencil.svg';
import Colors from '../../utils/Colors';
import { theme } from '../../theme';
import { scale } from '../../utils/Responsive';
import { WINDOWWIDTH } from '../../utils/constants';
import { reusable_component_test_ids } from '../../utils/AutomationTestId';
import { signatureWebStyle } from './signature';

const CustomerSignatureModal = ({
  isVisible,
  onClose,
  onSave,
  isLoading = false,
  fieldLabel = 'Pre-work Signature',
  signedByName,
  existingSignatureUri,
}) => {
  const ref = useRef();
  // Same defer-until-Modal-shows fix as SignatureScreen: mounting the canvas
  // before the Modal finishes presenting mis-sizes it and drops touches.
  const [canvasReady, setCanvasReady] = useState(false);
  const [hasSignature, setHasSignature] = useState(!!existingSignatureUri);
  // Set the instant Save is tapped, not when onSave resolves — readSignature()
  // is a fire-and-forget WebView postMessage round trip, so isLoading (driven by
  // the caller's onSave promise) alone would leave a beat where nothing looks disabled.
  const [isSaving, setIsSaving] = useState(false);
  const saving = isLoading || isSaving;

  useEffect(() => {
    if (!isVisible) {
      setCanvasReady(false);
      setHasSignature(!!existingSignatureUri);
      setIsSaving(false);
    }
  }, [isVisible, existingSignatureUri]);

  const handleOK = async signature => {
    if (!signature || signature === 'data:,') {
      setIsSaving(false);
      return;
    }
    try {
      await onSave(signature);
    } catch (e) {
      console.error('Save failed', e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleEmpty = () => {
    setIsSaving(false);
    Alert.alert('Signature Required', 'Please provide a signature before saving.');
  };

  const handleSave = () => {
    setIsSaving(true);
    ref.current?.readSignature();
  };

  const handleClear = () => {
    ref.current?.clearSignature();
    setHasSignature(false);
  };

  return (
    <Modal
      supportedOrientations={['portrait', 'landscape']}
      animationType="fade"
      transparent
      visible={isVisible}
      onShow={() => setCanvasReady(true)}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.headerText}>Signatures</Text>
            <Pressable
              onPress={onClose}
              disabled={saving}
              style={styles.closeCircle}
              testID={reusable_component_test_ids.customer_signature_close_button}
              accessible={true}
              accessibilityLabel={reusable_component_test_ids.customer_signature_close_button}
            >
              <Icon name="close" size={16} color={Colors.white} />
            </Pressable>
          </View>

          <View style={styles.body}>
            <View style={styles.labelRow}>
              <Text style={styles.fieldLabel}>
                {fieldLabel} <Text style={styles.required}>*</Text>
              </Text>
              {hasSignature && (
                <Pressable
                  onPress={handleClear}
                  disabled={saving}
                  style={styles.editBadge}
                  hitSlop={10}
                  testID={reusable_component_test_ids.customer_signature_edit_button}
                  accessible={true}
                  accessibilityLabel={reusable_component_test_ids.customer_signature_edit_button}
                >
                  <EditPencilIcon width={14} height={14} />
                </Pressable>
              )}
            </View>

            <View
              style={styles.padContainer}
              testID={reusable_component_test_ids.customer_signature_pad_container}
              accessible={true}
              accessibilityLabel={reusable_component_test_ids.customer_signature_pad_container}
            >
              {canvasReady && (
                <SignatureCanvas
                  ref={ref}
                  onOK={handleOK}
                  onEmpty={handleEmpty}
                  onBegin={() => setHasSignature(true)}
                  autoClear={false}
                  webStyle={signatureWebStyle}
                  penColor="black"
                  dataURL={existingSignatureUri || ''}
                  testID={reusable_component_test_ids.customer_signature_canvas}
                  accessible={true}
                  accessibilityLabel={reusable_component_test_ids.customer_signature_canvas}
                />
              )}
            </View>

            <Text style={styles.signedByText}>
              Signed By: <Text style={styles.signedByValue}>{signedByName}</Text>
            </Text>
          </View>

          <View style={styles.footer}>
            <Pressable
              style={[styles.pillButton, saving && styles.pillButtonDisabled]}
              onPress={handleClear}
              disabled={saving}
              testID={reusable_component_test_ids.customer_signature_clear_button}
              accessible={true}
              accessibilityLabel={reusable_component_test_ids.customer_signature_clear_button}
            >
              <Text style={styles.pillButtonText}>Clear</Text>
              <Icon name="close" size={16} color={Colors.white} style={styles.pillIcon} />
            </Pressable>
            <Pressable
              style={[styles.pillButton, saving && styles.pillButtonDisabled]}
              onPress={handleSave}
              disabled={saving}
              testID={reusable_component_test_ids.customer_signature_save_button}
              accessible={true}
              accessibilityLabel={reusable_component_test_ids.customer_signature_save_button}
            >
              {saving ? (
                <ActivityIndicator size="small" color={Colors.white} />
              ) : (
                <>
                  <Text style={styles.pillButtonText}>Save</Text>
                  <Icon name="save-outline" size={16} color={Colors.white} style={styles.pillIcon} />
                </>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default CustomerSignatureModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.modalbgColor,
  },
  card: {
    width: (WINDOWWIDTH * 90) / 100,
    maxWidth: 420,
    backgroundColor: Colors.white,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.blue_6,
    paddingHorizontal: scale(16),
    paddingVertical: scale(12),
  },
  headerText: {
    color: Colors.white,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.lg,
  },
  closeCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  body: {
    paddingHorizontal: scale(16),
    paddingVertical: scale(14),
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: scale(8),
  },
  fieldLabel: {
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
    fontSize: theme.fontSize.sm,
  },
  required: {
    color: Colors.requiredRed,
  },
  editBadge: {
    padding: scale(4),
  },
  padContainer: {
    height: 180,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: theme.radius.sm,
    overflow: 'hidden',
  },
  signedByText: {
    marginTop: scale(12),
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
    fontSize: theme.fontSize.sm,
  },
  signedByValue: {
    fontFamily: theme.fontFamily.regular,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: scale(12),
    paddingHorizontal: scale(16),
    paddingBottom: scale(16),
    paddingTop: scale(4),
  },
  pillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blue_6,
    borderRadius: theme.radius.pill,
    minHeight: theme.control.height.md,
    paddingHorizontal: scale(20),
    flex: 1,
  },
  pillButtonDisabled: {
    opacity: 0.6,
  },
  pillButtonText: {
    color: Colors.white,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
  },
  pillIcon: {
    marginLeft: 6,
  },
});
