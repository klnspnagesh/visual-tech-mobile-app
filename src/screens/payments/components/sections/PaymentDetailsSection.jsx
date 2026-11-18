import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, TextInput } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../utils/Colors';
import { theme } from '../../../../theme';
import CreditCardIcon from '../../../../assets/Images/Creditcard.svg';
import { getWorkOrderPaymentContext } from '../../../../services/PaymentGatewayService';
import { payments_test_ids } from '../../../../utils/AutomationTestId';
import InputPlaceholder, { showsPlaceholderOverlay } from '../../../../components/atoms/InputPlaceholder';

// Chrome labels (buttons, toggles): shrink to fit at a large text size instead of wrapping.
const FIT_LABEL = { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.5 };
const AMOUNT_PLACEHOLDER = 'Input Value';

const METHOD_TYPE_LABELS = { card: 'Credit Card', cash: 'Cash', check: 'Check' };

const cardLabel = card => `${card.card_type || 'Credit Card'} ****${card.last_four ?? ''}`;

// Same default PaymentMethodsCard picks when the payment sheet opens: the first saved card,
// otherwise the first cash/check/card method type the ERP returned.
const preferredMethodFrom = context => {
  const card = context?.cards?.[0];
  if (card) return { isCard: true, label: cardLabel(card) };
  const type = (context?.method_types ?? []).find(t => METHOD_TYPE_LABELS[t.category]);
  if (type) return { isCard: type.category === 'card', label: type.name ?? METHOD_TYPE_LABELS[type.category] };
  return null;
};

// Options for an Apply Multiple row: every saved card, then the cash/check method types.
const methodOptionsFrom = context => [
  ...(context?.cards ?? []).map(card => ({ key: `card_${card.token_id}`, label: cardLabel(card), isCard: true })),
  ...['cash', 'check']
    .map(category => (context?.method_types ?? []).find(t => t.category === category))
    .filter(Boolean)
    .map(type => ({ key: type.category, label: type.name ?? METHOD_TYPE_LABELS[type.category], isCard: false })),
];

const PaymentDetailsSection = ({
  workOrderId,
  previousAmount = '0.00',
  onChangeMethod,
  applyMultiple = false,
  onApplyMultipleChange,
  onSplitsChange,
}) => {
  const [loading, setLoading] = useState(false);
  const [preferredMethod, setPreferredMethod] = useState(null);
  const [methodOptions, setMethodOptions] = useState([]);
  const nextSplitId = useRef(1);
  const [splits, setSplits] = useState([{ id: 0, method: null, amount: '' }]);
  const [openSplitId, setOpenSplitId] = useState(null);

  useEffect(() => {
    if (!workOrderId) return undefined;
    let cancelled = false;
    setLoading(true);
    getWorkOrderPaymentContext(workOrderId)
      .then(res => {
        if (cancelled) return;
        setPreferredMethod(res?.ok ? preferredMethodFrom(res.data) : null);
        setMethodOptions(res?.ok ? methodOptionsFrom(res.data) : []);
      })
      .catch(err => console.warn('[PaymentDetailsSection] payment context error:', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [workOrderId]);

  useEffect(() => {
    onSplitsChange?.(applyMultiple ? splits : []);
  }, [applyMultiple, splits, onSplitsChange]);

  const updateSplit = (id, changes) =>
    setSplits(prev => prev.map(split => (split.id === id ? { ...split, ...changes } : split)));

  const addSplit = () => {
    setSplits(prev => [...prev, { id: nextSplitId.current++, method: null, amount: '' }]);
    setOpenSplitId(null);
  };

  const removeSplit = id => {
    setSplits(prev => prev.filter(split => split.id !== id));
    if (openSplitId === id) setOpenSplitId(null);
  };

  const selectMethod = (id, option) => {
    updateSplit(id, { method: option });
    setOpenSplitId(null);
  };

  const onAmountChange = (id, text) => updateSplit(id, { amount: text.replace(/[^0-9.]/g, '') });

  const previousPaid = parseFloat(String(previousAmount).replace(/[$,]/g, '')) || 0;

  const renderSplitRow = (split, index) => {
    const isOpen = openSplitId === split.id;
    // See atoms/InputPlaceholder: Android wraps "Input Value" onto a second line the narrow
    // amount field clips, at a large text size.
    const showAmountPlaceholder = showsPlaceholderOverlay({
      placeholder: AMOUNT_PLACEHOLDER,
      isEmpty: split.amount === '',
      multiline: false,
    });
    return (
      <View key={split.id} style={styles.splitBlock}>
        <View style={styles.splitRow}>
          <Pressable
            onPress={() => setOpenSplitId(isOpen ? null : split.id)}
            style={({ pressed }) => [styles.dropdown, pressed && styles.pressed]}
            testID={payments_test_ids.payment_split_method_dropdown(index)}
            accessible={true}
            accessibilityLabel={payments_test_ids.payment_split_method_dropdown(index)}
          >
            <Text
              style={[styles.dropdownText, !split.method && styles.placeholderText]}
              numberOfLines={1}
            >
              {split.method?.label ?? `Select method ${index + 1}`}
            </Text>
            <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={theme.iconSize.sm} color={Colors.black3} />
          </Pressable>
          <View style={styles.amountWrap}>
            <TextInput
              style={styles.amountInput}
              value={split.amount}
              onChangeText={text => onAmountChange(split.id, text)}
              placeholder={showAmountPlaceholder ? undefined : AMOUNT_PLACEHOLDER}
              placeholderTextColor={Colors.gray3}
              keyboardType="decimal-pad"
              testID={payments_test_ids.payment_split_amount_input(index)}
              accessible={true}
              accessibilityLabel={payments_test_ids.payment_split_amount_input(index)}
            />
            {showAmountPlaceholder && (
              <InputPlaceholder
                text={AMOUNT_PLACEHOLDER}
                style={styles.amountPlaceholder}
                color={Colors.gray3}
              />
            )}
          </View>
          {index > 0 && (
            <Pressable
              onPress={() => removeSplit(split.id)}
              hitSlop={8}
              testID={payments_test_ids.payment_split_remove_button(index)}
              accessible={true}
              accessibilityLabel={payments_test_ids.payment_split_remove_button(index)}
            >
              <Icon name="close" size={theme.iconSize.sm} color={Colors.black3} />
            </Pressable>
          )}
        </View>

        {isOpen && (
          <View style={styles.optionList}>
            {methodOptions.length === 0 ? (
              <Text style={[styles.optionText, styles.placeholderText, styles.option]}>No saved methods</Text>
            ) : (
              methodOptions.map(option => (
                <Pressable
                  key={option.key}
                  onPress={() => selectMethod(split.id, option)}
                  style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                  testID={payments_test_ids.payment_split_method_option(index, option.key)}
                  accessible={true}
                  accessibilityLabel={payments_test_ids.payment_split_method_option(index, option.key)}
                >
                  {option.isCard ? (
                    <CreditCardIcon width={theme.iconSize.xs} height={theme.iconSize.xs} />
                  ) : (
                    <Icon name="cash-outline" size={theme.iconSize.xs} color={Colors.black3} />
                  )}
                  <Text style={styles.optionText} numberOfLines={1}>
                    {option.label}
                  </Text>
                  {split.method?.key === option.key && (
                    <Icon name="checkmark" size={theme.iconSize.xs} color={Colors.black3} />
                  )}
                </Pressable>
              ))
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Payment Details</Text>

      <View style={styles.previousPayments}>
        <Text style={[styles.boldText, styles.shrinkLabel]}>Previous Payments</Text>
        <Text style={styles.previousAmount} numberOfLines={1}>
          {previousPaid > 0 ? '-' : ''}${previousPaid.toFixed(2)}
        </Text>
      </View>

      <View style={styles.methodCard}>
        <View style={styles.methodHeader}>
          <Text style={[styles.boldText, styles.shrinkLabel]}>
            {applyMultiple ? 'Saved Payment Methods' : 'Preferred Method'}
          </Text>
          <Pressable
            onPress={() => onApplyMultipleChange?.(!applyMultiple)}
            style={({ pressed }) => [styles.applyMultiple, pressed && styles.pressed]}
            hitSlop={8}
            testID={payments_test_ids.payment_methods_apply_multiple_toggle}
            accessible={true}
            accessibilityLabel={payments_test_ids.payment_methods_apply_multiple_toggle}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: applyMultiple }}
          >
            <Text style={styles.applyMultipleText} {...FIT_LABEL}>Apply Multiple</Text>
            <Icon
              name={applyMultiple ? 'checkbox-outline' : 'square-outline'}
              size={theme.iconSize.base}
              color={Colors.black3}
              testID={payments_test_ids.payment_methods_apply_multiple_icon}
            />
          </Pressable>
        </View>

        {applyMultiple ? (
          <>
            {splits.map(renderSplitRow)}
            <Pressable
              onPress={addSplit}
              style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
              testID={payments_test_ids.payment_split_add_button}
              accessible={true}
              accessibilityLabel={payments_test_ids.payment_split_add_button}
            >
              <Text style={styles.changeText} {...FIT_LABEL}>Add</Text>
              <Icon name="add" size={theme.iconSize.sm} color={Colors.black3} />
            </Pressable>
          </>
        ) : (
          <View style={styles.methodRow}>
            {loading ? (
              <ActivityIndicator size="small" color={Colors.blue7} />
            ) : (
              <>
                {preferredMethod?.isCard ? (
                  <CreditCardIcon width={theme.iconSize.xs} height={theme.iconSize.xs} />
                ) : (
                  <Icon name="cash-outline" size={theme.iconSize.xs} color={Colors.black3} />
                )}
                <Text style={styles.methodLabel} numberOfLines={1}>
                  {preferredMethod?.label ?? 'No method on file'}
                </Text>
              </>
            )}
            <Pressable
              onPress={onChangeMethod}
              style={({ pressed }) => [styles.changeButton, pressed && styles.pressed]}
              testID={payments_test_ids.payment_methods_change_button}
              accessible={true}
              accessibilityLabel={payments_test_ids.payment_methods_change_button}
            >
              <Text style={styles.changeText} {...FIT_LABEL}>Change</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
};

export default PaymentDetailsSection;

const styles = StyleSheet.create({
  section: {
    marginHorizontal: 6,
    marginTop: 14,
  },
  sectionTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
    marginBottom: 8,
  },
  previousPayments: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: Colors.gray6_5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 12,
    marginBottom: 6,
  },
  boldText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  // The label beside an amount wraps; the amount itself stays whole.
  shrinkLabel: {
    flexShrink: 1,
  },
  previousAmount: {
    flexShrink: 0,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  methodCard: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    backgroundColor: Colors.white,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  methodHeader: {
    flexDirection: 'row',
    // At a large text size the Apply Multiple toggle drops under the title.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  applyMultiple: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  applyMultipleText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  methodLabel: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  changeButton: {
    flexShrink: 0,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: Colors.white,
  },
  pressed: {
    opacity: 0.6,
  },
  changeText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  splitBlock: {
    marginTop: 10,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dropdown: {
    flexGrow: 1.6,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    minHeight: theme.control.height.md,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 6,
    paddingHorizontal: 10,
    backgroundColor: Colors.white,
  },
  dropdownText: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  placeholderText: {
    color: Colors.gray3,
  },
  amountWrap: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  amountInput: {
    minHeight: theme.control.height.md,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 0,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    backgroundColor: Colors.white,
  },
  // Lines up with amountInput's text; edge paddings outrank the overlay's own inset.
  amountPlaceholder: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    paddingLeft: 11,
    paddingRight: 11,
  },
  optionList: {
    marginTop: 4,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 6,
    backgroundColor: Colors.white,
    paddingVertical: 4,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  optionText: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  addButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 10,
    marginBottom: 20,
    backgroundColor: Colors.white,
  },
});
