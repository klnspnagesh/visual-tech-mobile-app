import React, { useEffect, useState } from 'react';
// import {
  // Modal,
  // View,
  // Text,
  // StyleSheet,
  // Pressable,
  // KeyboardAvoidingView,
  // ScrollView,
  // Platform,
// } from 'react-native';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from 'react-native';
import Colors from '../../../utils/Colors';
import { theme } from '../../../theme';
import CustomTextInputField from '../../../components/CustomTextInputField';
import DynamicButton from '../../../components/DynamicButton';
// import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import CloseSVGIcon from '../../../assets/Images/CloseMain.svg';
import SaveIcon from '../../../assets/Images/save.svg';
import { REASON_FOR_DELAY } from '../utils/WarrantyFields';
import { reason_for_delay_modal_test_ids } from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';

// Welbilt won't pass its Service Details step when the servicer was late
// without a reason, so CreateWarrantyScreen asks for one here before posting.
// delays: the "<later> is N days after <earlier>." lines from getWelbiltServiceDelays.
const ReasonForDelayModal = ({ visible, delays, onCancel, onContinue }) => {
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState(false);

  useEffect(() => {
    if (visible) {
      setReason('');
      setReasonError(false);
    }
  }, [visible]);

  const handleContinue = () => {
    const trimmed = reason.trim();
    if (!trimmed) {
      setReasonError(true);
      return;
    }
    onContinue(trimmed);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={styles.container}>
          <ModalHeader
            title={REASON_FOR_DELAY.TITLE}
            onClose={onCancel}
            closeTestID={reason_for_delay_modal_test_ids.close_button}
            radius={10}
          />
          {/* <View style={styles.header}> */}
            {/* <Text style={styles.headerText}>{REASON_FOR_DELAY.TITLE}</Text> */}
            {/* <Pressable */}
              {/* onPress={onCancel} */}
              {/* hitSlop={8} */}
              {/* testID={reason_for_delay_modal_test_ids.close_button} */}
              {/* accessible={true} */}
              {/* accessibilityLabel={reason_for_delay_modal_test_ids.close_button} */}
            {/* > */}
              {/* <CloseIcon width={24} height={24} /> */}
            {/* </Pressable> */}
          {/* </View> */}

          <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
            <Text style={styles.hintText}>{REASON_FOR_DELAY.HINT}</Text>
            {(delays || []).map((delay, index) => (
              <Text
                key={delay}
                style={styles.delayText}
                testID={reason_for_delay_modal_test_ids.delay_item(index)}
                accessibilityLabel={reason_for_delay_modal_test_ids.delay_item(index)}
              >
                {`• ${delay}`}
              </Text>
            ))}
            <View style={styles.inputWrapper}>
              <CustomTextInputField
                label={REASON_FOR_DELAY.LABEL}
                required
                placeholder={REASON_FOR_DELAY.PLACEHOLDER}
                value={reason}
                onChangeText={text => {
                  setReason(text);
                  setReasonError(false);
                }}
                multiline={false}
                errorBorder={reasonError}
                testID={reason_for_delay_modal_test_ids.reason_input}
              />
              {reasonError && (
                <Text
                  style={styles.errorText}
                  testID={reason_for_delay_modal_test_ids.reason_error}
                  accessibilityLabel={reason_for_delay_modal_test_ids.reason_error}
                >
                  {REASON_FOR_DELAY.REQUIRED}
                </Text>
              )}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <DynamicButton
              title="Cancel"
              Icon={CloseSVGIcon}
              btnSizeValue={16}
              onPress={onCancel}
              style={styles.footerButton}
              testID={reason_for_delay_modal_test_ids.cancel_button}
            />
            <DynamicButton
              title={REASON_FOR_DELAY.CONTINUE}
              Icon={SaveIcon}
              btnSizeValue={16}
              onPress={handleContinue}
              style={styles.footerButton}
              testID={reason_for_delay_modal_test_ids.continue_button}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default ReasonForDelayModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  container: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '85%',
    backgroundColor: Colors.white,
    borderRadius: 10,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    // backgroundColor: Colors.modalHeaderBg,
  },
  headerText: {
    flexShrink: 1,
    color: Colors.black,
    // color: Colors.modalHeaderText,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
  },
  body: {
    flexGrow: 0,
    flexShrink: 1,
    paddingHorizontal: 10,
  },
  hintText: {
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.base,
    marginBottom: 8,
  },
  delayText: {
    color: Colors.black,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.base,
    marginBottom: 4,
  },
  inputWrapper: {
    paddingVertical: 10,
  },
  errorText: {
    color: Colors.red,
    fontSize: theme.fontSize.px13,
    marginTop: 2,
    marginLeft: 4,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  footerButton: {
    flex: 1,
    width: undefined,
    paddingHorizontal: 16,
  },
});
