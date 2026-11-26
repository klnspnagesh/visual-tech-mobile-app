import React, { useRef, useState, useEffect } from 'react';
import { Modal, View, Text, TextInput, StyleSheet, Alert, Image, KeyboardAvoidingView, Platform } from 'react-native';
import SignatureCanvas from 'react-native-signature-canvas';
import EditPencilIcon from '../../assets/Images/EditPencil.svg';
import CloseXIcon from '../../assets/Images/CloseX.svg';
import CloseOverlayIcon from '../../assets/Images/CloseOverlay.svg';
import SaveXIcon from '../../assets/Images/SaveX.svg';
import ClearIcon from '../../assets/Images/Refresh.svg';
import DynamicButton from '../DynamicButton';
import Colors from '../../utils/Colors';
import { theme, SvgTint } from '../../theme';
import { scale } from '../../utils/Responsive';
import { WINDOWWIDTH } from '../../utils/constants';
import { reusable_component_test_ids } from '../../utils/AutomationTestId';
import { signatureWebStyle } from './signature';
import Strings from '../../utils/Strings';
import ModalHeader from '../molecules/ModalHeader';
import DynamicButtonGroup from '../molecules/DynamicButtonGroup';
import { sanitizeDisplayName } from '../../services/AttachmentServices';

const CustomerSignatureModal = ({
  isVisible,
  onClose,
  onSave,
  isLoading = false,
  fieldLabel = 'Pre-work Signature',
  signedByName,
  existingSignatureUri,
  viewOnly = false,
  nameError = '',
  onNameChange,
}) => {
  const ref = useRef();
  // Same defer-until-Modal-shows fix as SignatureScreen: mounting the canvas
  // before the Modal finishes presenting mis-sizes it and drops touches.
  const [canvasReady, setCanvasReady] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [mode, setMode] = useState(existingSignatureUri ? 'view' : 'draw');
  // Set the instant Save is tapped, not when onSave resolves — readSignature()
  // is a fire-and-forget WebView postMessage round trip, so isLoading (driven by
  // the caller's onSave promise) alone would leave a beat where nothing looks disabled.
  const [isSaving, setIsSaving] = useState(false);
  const [signedBy, setSignedBy] = useState(signedByName || '');
  const [requiredError, setRequiredError] = useState('');
  const [signedBySelection, setSignedBySelection] = useState(undefined);
  const saving = isLoading || isSaving;
  const signedByError = requiredError || nameError;

  useEffect(() => {
    if (isVisible) {
      // Fresh default each time the modal opens — e.g. switching from the
      // pre-work to the post-work stage may carry a different default name.
      setSignedBy(signedByName || '');
      setRequiredError('');
      setMode(existingSignatureUri ? 'view' : 'draw');
    } else {
      setCanvasReady(false);
      setHasSignature(false);
      setMode(existingSignatureUri ? 'view' : 'draw');
      setIsSaving(false);
    }
  }, [isVisible, existingSignatureUri, signedByName]);

  const handleOK = async signature => {
    if (!signature || signature === 'data:,') {
      setIsSaving(false);
      return;
    }
    try {
      await onSave(signature, sanitizeDisplayName(signedBy));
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
    if (!sanitizeDisplayName(signedBy)) {
      setRequiredError(Strings.SIGNED_BY_REQUIRED);
      return;
    }
    setIsSaving(true);
    ref.current?.readSignature();
  };

  const handleSignedByFocus = () => {
    const end = signedBy.length;
    setSignedBySelection({ start: end, end });
    setTimeout(() => setSignedBySelection(undefined), 0);
  };

  const handleSignedByChange = text => {
    setSignedBy(text);
    if (requiredError) setRequiredError('');
    if (nameError) onNameChange?.();
  };

  const handleClear = () => {
    if (mode === 'view') {
      setMode('draw');
    } else {
      ref.current?.clearSignature();
    }
    setHasSignature(false);
  };

  const isViewMode = mode === 'view';

  return (
    <Modal
      supportedOrientations={['portrait', 'landscape']}
      animationType="fade"
      transparent
      visible={isVisible}
      onShow={() => setCanvasReady(true)}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.card}>
        
          <ModalHeader
            title="Signatures"
            radius={theme.radius.lg}
            right={
              <SvgTint color={null}>
                <DynamicButton
                  testID={reusable_component_test_ids.customer_signature_close_button}
                  accessible={true}
                  accessibilityLabel={reusable_component_test_ids.customer_signature_close_button}
                  Icon={CloseOverlayIcon}
                  btnSizeValue={22}
                  onPress={onClose}
                  disabled={saving}
                  hitSlop={10}
                  style={styles.headerCloseButton}
                  textStyle={styles.iconOnlyText}
                />
              </SvgTint>
            }
          />

          <View style={styles.body}>
            <View style={styles.labelRow}>
              <Text style={styles.fieldLabel} testID={reusable_component_test_ids.customer_signature_field_label}>
                {fieldLabel} <Text style={styles.required}>*</Text>
              </Text>
              {hasSignature && (
                <DynamicButton
                  testID={reusable_component_test_ids.customer_signature_edit_button}
                  accessible={true}
                  accessibilityLabel={reusable_component_test_ids.customer_signature_edit_button}
                  Icon={EditPencilIcon}
                  btnSizeValue={14}
                  onPress={handleClear}
                  disabled={saving}
                  hitSlop={10}
                  style={styles.editBadge}
                  textStyle={styles.iconOnlyText}
                />
              )}
            </View>

            <View
              style={styles.padContainer}
              testID={reusable_component_test_ids.customer_signature_pad_container}
              accessible={true}
              accessibilityLabel={reusable_component_test_ids.customer_signature_pad_container}
            >
              {isViewMode && (
                <Image
                  source={{ uri: existingSignatureUri }}
                  style={styles.viewImage}
                  resizeMode="center"
                  testID={reusable_component_test_ids.customer_signature_view_image}
                  accessible={true}
                  accessibilityLabel={reusable_component_test_ids.customer_signature_view_image}
                />
              )}
              {!isViewMode && canvasReady && (
                <SignatureCanvas
                  ref={ref}
                  onOK={handleOK}
                  onEmpty={handleEmpty}
                  onBegin={() => setHasSignature(true)}
                  autoClear={false}
                  webStyle={signatureWebStyle}
                  penColor="black"
                  dataURL=""
                  testID={reusable_component_test_ids.customer_signature_canvas}
                  accessible={true}
                  accessibilityLabel={reusable_component_test_ids.customer_signature_canvas}
                />
              )}
            </View>

            {!!signedByError && (
              <Text
                style={styles.signedByError}
                testID={reusable_component_test_ids.customer_signature_signed_by_error}
              >
                {signedByError}
              </Text>
            )}
            <View style={[styles.signedByRow, !!signedByError && styles.signedByRowWithError]}>
              <Text style={styles.signedByLabel}>{Strings.SIGNED_BY}</Text>
              <TextInput
                testID={reusable_component_test_ids.customer_signature_signed_by_input}
                accessible={true}
                accessibilityLabel={reusable_component_test_ids.customer_signature_signed_by_input}
                style={[styles.signedByInput, !!signedByError && styles.signedByInputError]}
                value={signedBy}
                onChangeText={handleSignedByChange}
                onFocus={handleSignedByFocus}
                selection={signedBySelection}
                multiline
                submitBehavior="blurAndSubmit"
                editable={!isViewMode && !saving}
                placeholder={Strings.SIGNED_BY_PLACEHOLDER}
                placeholderTextColor={Colors.gray4}
                maxLength={60}
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="done"
              />
            </View>
          </View>

          <DynamicButtonGroup
            style={styles.footer}
            // A lone Close button fills the row inside DynamicButtonGroup, so centring has no effect.
            // style={[styles.footer, isViewMode && viewOnly && styles.footerSingle]}
          >
            {!(isViewMode && viewOnly) && (
              <DynamicButton
                testID={reusable_component_test_ids.customer_signature_clear_button}
                accessible={true}
                accessibilityLabel={reusable_component_test_ids.customer_signature_clear_button}
                title="Clear"
                // Reset arrow, as on the app's other Reset/Discard buttons, so Clear
                // doesn't share Close's X.
                // Icon={CloseXIcon}
                Icon={ClearIcon}
                btnSizeValue={20}
                disabled={saving}
                onPress={!saving ? handleClear : undefined}
                iconStyle={styles.footerButtonIcon}
              />
            )}
            {isViewMode ? (
              <DynamicButton
                testID={reusable_component_test_ids.customer_signature_footer_close_button}
                accessible={true}
                accessibilityLabel={reusable_component_test_ids.customer_signature_footer_close_button}
                title={Strings.CLOSE}
                // CloseOverlay is the header's grey-circle X with a fixed thin stroke; in a
                // filled footer button it renders small and faint next to Clear's CloseX.
                // Icon={CloseOverlayIcon}
                Icon={CloseXIcon}
                btnSizeValue={20}
                onPress={onClose}
                iconStyle={styles.footerButtonIcon}
              />
            ) : (
              <DynamicButton
                testID={reusable_component_test_ids.customer_signature_save_button}
                accessible={true}
                accessibilityLabel={reusable_component_test_ids.customer_signature_save_button}
                title="Save"
                Icon={SaveXIcon}
                btnSizeValue={20}
                onPress={handleSave}
                disabled={saving}
                loading={saving}
                iconStyle={styles.footerButtonIcon}
              />
            )}
          </DynamicButtonGroup>
        </View>
      </KeyboardAvoidingView>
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
    // backgroundColor: Colors.blue_6,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    paddingHorizontal: scale(16),
    paddingTop: scale(12),
    paddingBottom: scale(6),
  },
  headerText: {
    flexShrink: 1,
    color: Colors.black,
    // color: Colors.modalHeaderText,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.lg,
  },
  closeCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: Colors.black,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Icon-only DynamicButtons: strip the shared component's default
  // bordered/white-button chrome down to a bare tap target.
  headerCloseButton: {
    width: 'auto',
    minWidth: 0,
    minHeight: 'auto',
    backgroundColor: 'transparent',
    borderWidth: 0,
    borderBottomWidth: 0,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  iconOnlyText: {
    marginRight: 0,
  },
  body: {
    paddingHorizontal: scale(16),
    paddingTop: scale(6),
    paddingBottom: scale(14),
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: scale(8),
  },
  fieldLabel: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
    fontSize: theme.fontSize.sm,
  },
  required: {
    color: Colors.requiredRed,
  },
  editBadge: {
    width: 'auto',
    minWidth: 0,
    minHeight: 'auto',
    backgroundColor: 'transparent',
    borderWidth: 0,
    borderBottomWidth: 0,
    padding: scale(4),
  },
  padContainer: {
    height: 180,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: theme.radius.sm,
    overflow: 'hidden',
  },
  viewImage: {
    width: '100%',
    height: '100%',
    backgroundColor: Colors.white,
  },
  signedByRow: {
    flexDirection: 'row',
    // A long name drops below "Signed By:" instead of running off the card.
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: scale(12),
  },
  signedByRowWithError: {
    marginTop: scale(4),
  },
  signedByLabel: {
    flexShrink: 0,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
    fontSize: theme.fontSize.sm,
    marginRight: scale(8),
  },
  signedByInput: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: scale(120),
    minHeight: scale(32),
    fontFamily: theme.fontFamily.regular,
    color: Colors.black3,
    fontSize: theme.fontSize.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray4,
    paddingVertical: scale(2),
    paddingHorizontal: 0,
    textAlignVertical: 'center',
  },
  signedByInputError: {
    borderBottomColor: Colors.requiredRed,
  },
  signedByError: {
    marginTop: scale(10),
    fontFamily: theme.fontFamily.regular,
    color: Colors.requiredRed,
    fontSize: theme.fontSize.xs,
  },
  // The card has no padding of its own; body's bottom padding is the gap above.
  footer: {
    paddingHorizontal: 10,
    paddingBottom: 10,
  },
  // footerSingle: {
  //   justifyContent: 'center',
  // },
  footerButtonIcon: {
    // CloseX/SaveX are currentColor-based SVGs, not react-native-vector-icons —
    // color has to come through style to match DynamicButton's default text color.
    color: Colors.black3,
  },
});
