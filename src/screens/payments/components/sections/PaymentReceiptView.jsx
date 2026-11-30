import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import Colors from '../../../../utils/Colors';
import { theme } from '../../../../theme';
import DynamicButton from '../../../../components/DynamicButton';
import { payments_test_ids } from '../../../../utils/AutomationTestId';
import { useRenamedText } from '../../../../Hooks/usePageNames';

const formatUsd = n => `$ ${(Number(n) || 0).toFixed(2)}`;

const ATTACH_STATUS_TEXT = {
  generating: 'Preparing receipt…',
  saving: 'Saving receipt to work order…',
  saved: 'Receipt saved to work order.',
  pending: 'Receipt will be saved to the work order when back online.',
  failed: 'Receipt could not be saved to the work order.',
};

const PaymentReceiptView = ({ receipt, receiptFile, attachStatus, onViewReceipt, onDone }) => {
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();
  const rows = [
    ['Work Order #', receipt?.workOrderNumber],
    ['Customer', receipt?.customerName],
    ['Payment Method', receipt?.methodLabel],
    ['Transaction ID', receipt?.transactionId],
    ['Paid By', receipt?.payerName],
    ['Date', receipt?.paidAt ? moment(receipt.paidAt).format('MM/DD/YYYY h:mm A') : null],
    ['Remaining Balance', receipt?.remainingAmount != null ? formatUsd(receipt.remainingAmount) : null],
  ].filter(([, value]) => value != null && String(value).trim() !== '');

  return (
    <View
      style={styles.container}
      testID={payments_test_ids.payment_receipt_view}
      // Wraps the View Receipt / Done buttons, so it must not be one accessibility element.
      accessible={false}
      accessibilityLabel={payments_test_ids.payment_receipt_view}
    >
      <Icon name="checkmark-circle" size={theme.iconSize.xxl} color={Colors.green} />
      <Text style={styles.title}>Payment successful</Text>
      <Text
        style={styles.amount}
        testID={payments_test_ids.payment_receipt_amount}
        accessibilityLabel={payments_test_ids.payment_receipt_amount}
      >
        {formatUsd(receipt?.amount)}
      </Text>

      <View style={styles.table}>
        {rows.map(([label, value]) => (
          <View key={label} style={styles.row}>
            <Text style={styles.label}>{rt(label)}</Text>
            <Text style={styles.value} numberOfLines={2}>
              {String(value)}
            </Text>
          </View>
        ))}
      </View>

      {!!attachStatus && (
        <Text
          style={attachStatus === 'failed' ? styles.errorText : styles.statusText}
          testID={payments_test_ids.payment_receipt_attach_status}
          accessibilityLabel={payments_test_ids.payment_receipt_attach_status}
        >
          {rt(ATTACH_STATUS_TEXT[attachStatus])}
        </Text>
      )}

      <DynamicButton
        title="View Receipt"
        onPress={onViewReceipt}
        disabled={!receiptFile}
        loading={!receiptFile && attachStatus === 'generating'}
        testID={payments_test_ids.payment_receipt_view_button}
        style={styles.button}
      />
      <DynamicButton
        title="Done"
        onPress={onDone}
        testID={payments_test_ids.payment_receipt_done_button}
        style={styles.button}
      />
    </View>
  );
};

export default PaymentReceiptView;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  title: {
    textAlign: 'center',
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    color: Colors.black3,
  },
  amount: {
    textAlign: 'center',
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xxl,
    color: Colors.black3,
  },
  table: {
    width: '100%',
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    marginVertical: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.gray5,
  },
  label: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray6,
  },
  value: {
    flexShrink: 1,
    textAlign: 'right',
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  statusText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: Colors.gray6,
  },
  errorText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: Colors.red,
  },
  button: {
    width: '100%',
  },
});
