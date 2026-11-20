import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  Clipboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import ShareIcon from '../../../assets/Images/share.svg';
import QrCodeIcon from '../../../assets/Images/QrCode.svg';
import DynamicButton from '../../../components/DynamicButton';
import DynamicButtonGroup from '../../../components/molecules/DynamicButtonGroup';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import { WINDOWWIDTH } from '../../../utils/constants';
import IncurredExpensesQRModal from './IncurredExpensesQRModal';
import { payments_test_ids } from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';

const SendPaymentRequestModal = ({
  visible,
  onClose,
  invoiceId,
  customerName,
  balanceDue,
  paymentLink,
  workOrderName,
  availableCredit,
  customerId,
}) => {
  const displayInvoiceId = invoiceId ?? '12345678';
  const displayCustomer = customerName ?? 'Authorized Commercial Equipment';
  const displayBalance = balanceDue ?? '$1,685.75';
  const displayLink = paymentLink ?? 'https://www.9packsoftware/paymentsecurelink.com';

  const defaultMessage = `Your service invoice #${displayInvoiceId} for ${displayBalance} is ready. Please complete payment using the secure link below.`;
  const [message, setMessage] = useState(defaultMessage);
  const [editingMessage, setEditingMessage] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showQRSheet, setShowQRSheet] = useState(false);

  const handleCopyLink = () => {
    Clipboard.setString(displayLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      onShow={() => console.log('[SendPaymentRequestModal] onShow fired — native modal is visible')}
      onDismiss={() => console.log('[SendPaymentRequestModal] onDismiss fired — native modal dismissed')}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.container}>
          {/* Header */}
          <ModalHeader
            title="Send payment request"
            onClose={onClose}
            closeTestID={payments_test_ids.send_payment_request_modal_close}
            radius={10}
            style={styles.headerBar}
          />

          <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
          {/* Invoice card */}
          <View style={styles.invoiceCard}>
            <View style={styles.invoiceTopRow}>
              <Text style={styles.invoiceIdText}>Invoice ID #{displayInvoiceId}</Text>
              <View style={styles.pendingBadge}>
                <Text style={styles.pendingBadgeText}>Pending Payment</Text>
              </View>
            </View>
            <Text style={styles.customerText}>{displayCustomer}</Text>
            <Text style={styles.balanceText}>Balance due {displayBalance}</Text>
          </View>

          {/* Request Message */}
          <Text style={styles.sectionLabel}>Request Message</Text>
          <View style={styles.messageBox}>
            {editingMessage ? (
              <TextInput
                style={styles.messageInput}
                value={message}
                onChangeText={setMessage}
                multiline
                autoFocus
                onBlur={() => setEditingMessage(false)}
                testID={payments_test_ids.send_payment_request_modal_message_input}
                accessible={true}
                accessibilityLabel={payments_test_ids.send_payment_request_modal_message_input}
              />
            ) : (
              <Text style={styles.messageText}>{message}</Text>
            )}
            <Pressable
              onPress={() => setEditingMessage(true)}
              style={styles.editIcon}
              testID={payments_test_ids.send_payment_request_modal_message_edit}
              accessible={true}
              accessibilityLabel={payments_test_ids.send_payment_request_modal_message_edit}
            >
              <Icon name="pencil-outline" size={theme.iconSize.px18} color={Colors.gray6} />
            </Pressable>
          </View>

          {/* Payment Link */}
          <Text style={styles.sectionLabel}>Payment Link</Text>
          <View style={styles.linkRow}>
            <Text style={styles.linkText} numberOfLines={2}>{displayLink}</Text>
            <Pressable
              onPress={handleCopyLink}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              testID={payments_test_ids.send_payment_request_modal_copy_link}
              accessible={true}
              accessibilityLabel={payments_test_ids.send_payment_request_modal_copy_link}
            >
              <Icon
                name={copied ? 'checkmark-outline' : 'copy-outline'}
                size={theme.iconSize.sm}
                color={copied ? Colors.green : Colors.gray6}
              />
            </Pressable>
          </View>
    <Text style={styles.sectionLabel}>Send secure Payment Link via</Text>
          {/* QR Buttons */}
          <DynamicButtonGroup style={styles.qrRow}>
            <DynamicButton
              title="Share QR Code"
              Icon={ShareIcon}
              onPress={() => {}}
              testID={payments_test_ids.send_payment_request_modal_share_qr}
            />
            <DynamicButton
              title="Scan QR Code"
              Icon={QrCodeIcon}
              onPress={() => setShowQRSheet(true)}
              testID={payments_test_ids.send_payment_request_modal_scan_qr}
            />
          </DynamicButtonGroup>

          <IncurredExpensesQRModal
            visible={showQRSheet}
            onClose={() => setShowQRSheet(false)}
            workOrderName={workOrderName}
            availableCredit={availableCredit}
            balanceDue={displayBalance}
            customerId={customerId}
            paymentLink={displayLink}
          />

         
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default SendPaymentRequestModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: WINDOWWIDTH * 0.9,
    backgroundColor: Colors.white,
    borderRadius: 10,
    overflow: 'hidden',
    maxHeight: '90%',
  },
  body: {
    flexGrow: 0,
  },
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    // backgroundColor: Colors.modalHeaderBg,
  },
  // ModalHeader override: keep the old header's padding, no gap below.
  headerBar: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 0,
  },
  headerTitle: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    color: Colors.black,
    // color: Colors.modalHeaderText,
  },
  // Invoice card
  invoiceCard: {
    margin: 12,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    padding: 12,
  },
  invoiceTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    rowGap: 4,
    columnGap: 8,
    marginBottom: 4,
  },
  invoiceIdText: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
  },
  pendingBadge: {
    borderWidth: 1,
    borderColor: '#F6A609',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  pendingBadgeText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: '#F6A609',
  },
  customerText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    marginBottom: 4,
  },
  balanceText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  // Sections
  sectionLabel: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    marginHorizontal: 12,
    marginTop: 4,
    marginBottom: 6,
  },
  // Message box
  messageBox: {
    marginHorizontal: 12,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 6,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  messageText: {
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: Colors.black3,
    lineHeight: 20,
  },
  messageInput: {
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: Colors.black3,
    lineHeight: 20,
    padding: 0,
  },
  editIcon: {
    marginLeft: 8,
    marginTop: 2,
  },
  // Link row
  linkRow: {
    marginHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  linkText: {
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.blue7,
    textDecorationLine: 'underline',
  },
  qrRow: {
    marginHorizontal: 10,
    marginBottom: 10,
  },
  // Send row
  sendRow: {
    flexDirection: 'row',
    marginHorizontal: 12,
    marginBottom: 16,
    gap: 10,
  },
  sendButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 40,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    borderBottomWidth: 3,
  },
  sendButtonText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: Colors.black3,
  },
});
