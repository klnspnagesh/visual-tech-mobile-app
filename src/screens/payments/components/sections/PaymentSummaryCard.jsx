import React from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, Platform } from 'react-native';
import Colors from '../../../../utils/Colors';
import { theme } from '../../../../theme';
import useInputFocusScroll from '../../../../Hooks/useInputFocusScroll';
import { payments_test_ids } from '../../../../utils/AutomationTestId';
import { showKeyboardDone, hideKeyboardDone } from '../../../../components/KeyboardDoneOverlay';
import { renameText } from '../../../../Hooks/usePageNames';

// Three-column cells: shrink to fit at large text instead of clipping.
const FIT_CELL = { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.5 };

const parseAmount = val => parseFloat(String(val).replace(/[$,]/g, '')) || 0;
const formatAmount = val => parseAmount(val).toFixed(2);

const AmountCell = ({ label, value, children }) => (
  <View style={styles.cell}>
    <Text style={styles.cellLabel} {...FIT_CELL}>{label}</Text>
    {children ?? (
      <View style={styles.cellValueRow}>
        <Text style={styles.dollarSign}>$</Text>
        <Text style={styles.cellValue} {...FIT_CELL}>{formatAmount(value)}</Text>
      </View>
    )}
  </View>
);

const PaymentSummaryCard = ({
  totalDue = '0.00',
  previousTotal = '0.00',
  remainingAmount = '0.00',
  currentAmount = '0',
  onCurrentAmountChange,
  partsAmt = '0.00',
  laborAmt = '0.00',
  additionalAmt = '0.00',
  taxAmt = '0.00',
  totalDeposits = '0.00',
  netAmount = '0.00',
  itemsVisible = false,
  onToggleItems,
  onInputFocus,
  // Invoice lines shown under Show Items; kept mounted while hidden so they load once.
  children,
}) => {
  const { containerRef, handleFocus } = useInputFocusScroll(onInputFocus);
  const isExceedingRemaining = parseAmount(remainingAmount) < 0;
  const maxAllowedAmount = (parseAmount(remainingAmount) + parseAmount(currentAmount)).toFixed(2);
  const displayRemainingAmount = isExceedingRemaining ? '0.00' : remainingAmount;

  return (
    <View style={styles.card}>
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total Due</Text>
        <Text style={styles.totalValue} {...FIT_CELL}>${formatAmount(totalDue)}</Text>
      </View>
      <Pressable
        onPress={onToggleItems}
        hitSlop={8}
        style={styles.showItems}
        testID={payments_test_ids.show_items_toggle}
        accessible={true}
        accessibilityLabel={payments_test_ids.show_items_toggle}
      >
        <Text style={styles.showItemsText} {...FIT_CELL}>{itemsVisible ? 'Hide Items' : 'Show Items'}</Text>
      </Pressable>

      <View style={itemsVisible ? styles.items : styles.hidden}>{children}</View>

      <Text style={styles.sectionTitle}>Balances</Text>
      <View style={styles.row}>
        <AmountCell label="Previous Total:" value={previousTotal} />
        <AmountCell label="Remaining:" value={displayRemainingAmount} />
        <AmountCell label="Current:">
          <View ref={containerRef} style={styles.currentInputWrap} onTouchStart={handleFocus}>
            <Text style={styles.dollarSign}>$</Text>
            <TextInput
              testID={payments_test_ids.balance_current_amount_input}
              accessible={true}
              accessibilityLabel={payments_test_ids.balance_current_amount_input}
              style={styles.currentInput}
              value={currentAmount}
              onChangeText={onCurrentAmountChange}
              onFocus={() => {
                handleFocus();
                if (currentAmount === '0') onCurrentAmountChange?.('');
                if (Platform.OS === 'ios') showKeyboardDone();
              }}
              onBlur={() => {
                if (Platform.OS === 'ios') hideKeyboardDone();
              }}
              placeholder="0.00"
              placeholderTextColor={Colors.gray4}
              keyboardType="decimal-pad"
            />
          </View>
        </AmountCell>
      </View>
      {isExceedingRemaining && (
        <Text style={styles.errorText}>Amount cannot exceed $ {maxAllowedAmount}</Text>
      )}

      <View style={styles.divider} />

      <View style={styles.row}>
        <AmountCell label={renameText('Parts:')} value={partsAmt} />
        <AmountCell label={renameText('Labors:')} value={laborAmt} />
        <AmountCell label="Additional:" value={additionalAmt} />
      </View>
      <View style={styles.row}>
        <AmountCell label="Tax Total:" value={taxAmt} />
        <AmountCell label="Total Deposits:" value={totalDeposits} />
        <AmountCell label="Net Amount:" value={netAmount} />
      </View>
    </View>
  );
};

export default PaymentSummaryCard;

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    backgroundColor: Colors.white,
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginHorizontal: 6,
    marginTop: 6,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  // The label wraps at a large text size; the amount beside it stays whole.
  totalLabel: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
  },
  totalValue: {
    flexShrink: 0,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
  },
  showItems: {
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  showItemsText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    textDecorationLine: 'underline',
  },
  items: {
    marginTop: 4,
  },
  hidden: {
    display: 'none',
  },
  sectionTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    marginTop: 14,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  cell: {
    flex: 1,
    minWidth: 0,
  },
  cellLabel: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    marginBottom: 4,
  },
  cellValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dollarSign: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    marginRight: 2,
  },
  cellValue: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  currentInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray4,
  },
  currentInput: {
    flex: 1,
    minWidth: 0,
    padding: 0,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.gray5,
    marginBottom: 10,
  },
  errorText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.red,
    textAlign: 'right',
    marginBottom: 6,
  },
});
