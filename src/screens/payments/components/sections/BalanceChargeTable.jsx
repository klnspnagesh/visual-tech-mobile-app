import React from 'react';
import { View, Text, StyleSheet, TextInput, ActivityIndicator, Platform } from 'react-native';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import useInputFocusScroll from '../../../../Hooks/useInputFocusScroll';
import { payments_test_ids } from '../../../../utils/AutomationTestId';
import { showKeyboardDone, hideKeyboardDone } from '../../../../components/KeyboardDoneOverlay';

// Fixed-width amount cell: shrink to fit at large text instead of clipping.
const FIT_CELL = {numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.5};

const BalanceChargeTable = ({
  previousAmount = '0.00',
  currentAmount = '0',
  remainingAmount = '0.00',
  onCurrentAmountChange,
  loading = false,
  readOnly = false,
  onInputFocus,
}) => {
  const { containerRef, handleFocus } = useInputFocusScroll(onInputFocus);
  const parseAmount = val => parseFloat(String(val).replace(/[$,]/g, '')) || 0;
  const isExceedingRemaining = !readOnly && parseFloat(remainingAmount) < 0;
  const maxAllowedAmount = (parseFloat(remainingAmount) + parseAmount(currentAmount)).toFixed(2);
  const displayRemainingAmount = parseFloat(remainingAmount) < 0 ? '0.00' : remainingAmount;

  return (
    <View style={styles.balancesTable}>
      <View style={styles.tableHeader}>
        <Text style={[styles.tableHeaderLeft, styles.colDesc]}>Balances</Text>
        <Text style={[styles.tableHeaderRight, styles.colAmountHeader]}>Amount</Text>
      </View>

      <View>
        {loading ? (
          <ActivityIndicator style={styles.loader} size="small" color={Colors.blue7} />
        ) : null}
        <View style={styles.chargeRow}>
          <Text style={[styles.chargeLabel, styles.colDesc]}>Previous Amount</Text>
          <View style={[styles.amountInputWrap, styles.colAmount, styles.amountInputOffset]}>
            <Text style={styles.dollarSign}>$</Text>
            <Text style={[styles.amountInput, styles.readOnlyAmount]} {...FIT_CELL}>{previousAmount}</Text>
          </View>
        </View>
        <View style={styles.chargeRowWrap}>
          <View ref={containerRef} style={styles.chargeRowInner} onTouchStart={handleFocus}>
            <Text style={[styles.chargeLabel, styles.colDesc]}>Current Amount</Text>
            <View style={[styles.amountInputWrap, styles.colAmount, styles.amountInputOffset]}>
              <Text style={styles.dollarSign}>$</Text>
              {readOnly ? (
                <Text style={[styles.amountInput, styles.readOnlyAmount]} {...FIT_CELL}>{currentAmount}</Text>
              ) : (
                <TextInput
                  testID={payments_test_ids.balance_current_amount_input}
                   accessible={true}
                  accessibilityLabel={payments_test_ids.balance_current_amount_input}
                  style={styles.amountInput}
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
                  placeholder="Input Value"
                  placeholderTextColor={Colors.gray3}
                  keyboardType="decimal-pad"
                />
              )}
            </View>
          </View>
          {isExceedingRemaining ? (
            <Text style={styles.errorText}>Amount cannot exceed $ {maxAllowedAmount}</Text>
          ) : null}
        </View>
        <View style={styles.chargeRow}>
          <Text style={[styles.chargeLabel, styles.colDesc]}>Remaining Amount</Text>
          <View style={[styles.amountInputWrap, styles.colAmount, styles.amountInputOffset]}>
            <Text style={styles.dollarSign}>$</Text>
            <Text style={[styles.amountInput, styles.readOnlyAmount]} {...FIT_CELL}>{displayRemainingAmount}</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

export default BalanceChargeTable;

const styles = StyleSheet.create({
  balancesTable: {
    marginTop:5,
    borderWidth: 1.5,
    borderColor: "#ccc",
    borderRadius: 8,
    backgroundColor: "#fff",
    marginBottom: 10,
    marginHorizontal: 14,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: Colors.gray6_5,
    borderBottomWidth: 1,
    borderColor: Colors.gray5,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  tableHeaderLeft: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    paddingVertical: 8,
  },
  tableHeaderRight: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    paddingVertical: 8,
    textAlign: 'center',
  },
  colDesc: {
    flex: 1,
    paddingLeft: 14,
    paddingRight: 8,
  },
  colAmount: {
    width: 130,
    paddingRight: 14,
    paddingLeft: 8,
  },
  colAmountHeader: {
    width: 130,
    marginRight: 20,
  },
  chargeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
    paddingVertical: 6,
  },
  chargeRowWrap: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
    paddingVertical: 6,
  },
  chargeRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chargeLabel: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  dollarSign: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    marginRight: 4,
  },
  amountInputOffset: {
    marginRight: 20,
  },
  amountInput: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    flex: 1,
    padding: 0,
  },
  readOnlyAmount: {
    color: Colors.black3,
  },
  errorText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.red,
    textAlign: 'right',
    paddingRight: 34,
    paddingTop: 4,
  },
  loader: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },
});
