import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ActivityIndicator, Platform } from 'react-native';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import { getAdditionalChargeFields } from '../../../../services/PaymentService';
import { payments_test_ids } from '../../../../utils/AutomationTestId';
import { showKeyboardDone, hideKeyboardDone } from '../../../../components/KeyboardDoneOverlay';
import EmptyListView from '../../../../components/molecules/EmptyListView';
import Strings from '../../../../utils/Strings';
import InputPlaceholder, { showsPlaceholderOverlay } from '../../../../components/atoms/InputPlaceholder';

// Fixed-width amount cell: shrink to fit at large text instead of clipping.
const FIT_CELL = {numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.5};
const AMOUNT_PLACEHOLDER = 'Input Value';

// const buildChargesList = data =>
export const buildChargesList = data =>
  Array.from({ length: 10 }, (_, i) => {
    const n = i + 1;
    return {
      id: String(n),
      label: data?.[`AddDesc${n}`] ?? '',
      amount: data?.[`AddCharge${n}`] != null ? String(data[`AddCharge${n}`]) : '',
    };
  });

// A labor charge line ("Total Labor", "Labor", "Labour Charges", ...): counted under Labors, not Additional.
export const isLaborCharge = label => /\blabou?rs?\b/i.test(String(label ?? ''));

// onLoadingChange(loading): told when the charges start and stop loading
// (success or not), e.g. so the page tour waits for them.
const AdditionalChargesTable = ({ interfacenumber, readOnly = false, onChargesChange, onDataLoaded, onLoadingChange }) => {
  const [loading, setLoading] = useState(true);
  const [charges, setCharges] = useState([]);

  useEffect(() => {
    if (!interfacenumber) {
      setLoading(false);
      onLoadingChange?.(false);
      return;
    }
    setLoading(true);
    onLoadingChange?.(true);
    getAdditionalChargeFields(interfacenumber)
      .then(data => {
        const list = buildChargesList(data);
        setCharges(list);
        onChargesChange?.(list);
        onDataLoaded?.(data);
      })
      .catch(err => console.error('getAdditionalChargeFields error:', err))
      .finally(() => {
        setLoading(false);
        onLoadingChange?.(false);
      });
  }, [interfacenumber]);

  const updateAmount = (id, value) => {
    const amount = String(value ?? '').replace(/[^0-9.]/g, '');
    setCharges(prev => {
      const next = prev.map(c => (c.id === id ? { ...c, amount } : c));
      onChargesChange?.(next);
      return next;
    });
  };

  return (
    <View style={styles.table}>
      <View style={styles.tableHeader}>
        <Text style={[styles.tableHeaderLeft, styles.colDesc]}>Additional Charges</Text>
        <Text style={[styles.tableHeaderRight, styles.colAmountHeader]}>Amount</Text>
      </View>

      <View style={styles.scrollWrapper}>
        {loading ? (
          <ActivityIndicator style={styles.loader} size="small" color={Colors.blue7} />
        ) : null}
        {!loading && charges?.filter(item => item?.label !== '').length === 0 ? (
          <EmptyListView message={Strings.NO_ADDITIONAL_CHARGES} />
        ) : null}
        {charges?.filter(item => item?.label !== '').map(item => {
          // See atoms/InputPlaceholder: in this narrow cell Android wraps and clips the native hint.
          const showAmountOverlay = showsPlaceholderOverlay({
            placeholder: AMOUNT_PLACEHOLDER,
            isEmpty: (item?.amount ?? '') === '',
          });
          return (
            <View key={item?.id} style={styles.chargeRow}>
              <Text style={[styles.chargeLabel, styles.colDesc]}>{item?.label}</Text>
              <View style={[styles.amountInputWrap, styles.colAmount, styles.amountInputOffset]}>
                <Text style={styles.dollarSign}>$</Text>
                {readOnly || item?.label === 'Total Labor' ? (
                  <Text style={[styles.amountInput, styles.readOnlyAmount]} {...FIT_CELL}>{item?.amount}</Text>
                ) : (
                  <View style={styles.amountInputSlot}>
                    <TextInput
                      testID={payments_test_ids.additional_charge_amount_input(item?.id)}
                      accessible={true}
                      accessibilityLabel={payments_test_ids.additional_charge_amount_input(item?.id)}
                      style={[styles.amountInput, styles.amountInputInSlot]}
                      value={item?.amount}
                      onChangeText={val => updateAmount(item?.id, val)}
                      onFocus={() => {
                        if (item?.amount === '0') updateAmount(item?.id, '');
                        if (Platform.OS === 'ios') showKeyboardDone();
                      }}
                      onBlur={() => {
                        if (Platform.OS === 'ios') hideKeyboardDone();
                      }}
                      placeholder={showAmountOverlay ? undefined : AMOUNT_PLACEHOLDER}
                      placeholderTextColor={Colors.gray3}
                      keyboardType="decimal-pad"
                    />
                    {showAmountOverlay && (
                      <InputPlaceholder
                        text={AMOUNT_PLACEHOLDER}
                        style={[styles.amountInput, styles.placeholderNoInset]}
                        color={Colors.gray3}
                      />
                    )}
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

export default AdditionalChargesTable;

const styles = StyleSheet.create({
  table: {
    borderWidth: 1.5,
    borderColor: "#ccc",
    borderRadius: 8,
    backgroundColor: "#fff",
    marginBottom: 5,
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
  scrollWrapper: {
    minHeight: 60,
    overflow: 'hidden',
  },
  chargeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
    paddingVertical: 6,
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
  // Holds the input and its Android placeholder overlay; takes the input's old flex: 1 share of the row.
  amountInputSlot: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    justifyContent: 'center',
  },
  amountInputInSlot: {
    flex: 0,
  },
  // The input has no text inset (padding: 0), so drop InputPlaceholder's EditText one.
  placeholderNoInset: {
    paddingLeft: 0,
    paddingRight: 0,
  },
  readOnlyAmount: {
    color: Colors.black3,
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
