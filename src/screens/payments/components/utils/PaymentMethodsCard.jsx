import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Modal,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import DynamicButton from '../../../../components/DynamicButton';
import SaveIcon from '../../../../assets/Images/save.svg';
import CloseIcon from '../../../../assets/Images/CloseMain.svg';
import { payments_test_ids } from '../../../../utils/AutomationTestId';
import ShowMessageModal from '../../../workflow/WorkFlowModals/ShowMessageModal';
import Strings from '../../../../utils/Strings';
import { showKeyboardDone, hideKeyboardDone } from '../../../../components/KeyboardDoneOverlay';

const PAYMENT_OPTIONS = ['Credit Card', 'Cash', 'Check', 'On Account'];
const DEFAULT_CARD = 'Card ****2345';

const PaymentMethodsCard = ({ onPaymentDetailsChange }) => {
  const [expanded, setExpanded] = useState(true);
  const [applyMultiple, setApplyMultiple] = useState(false);
  const [showChange, setShowChange] = useState(true);
  const [selectedMethod, setSelectedMethod] = useState('Cash');
  const [savedCard] = useState(DEFAULT_CARD);
  const [paymentMethods, setPaymentMethods] = useState([{ method: 'Cash', amount: '' }]);
  const [pickerIndex, setPickerIndex] = useState(null);
  const [messageModalVisible, setMessageModalVisible] = useState(false);

  // Card form state
  const [showCardForm, setShowCardForm] = useState(false);
  const [setAsDefault, setSetAsDefault] = useState(false);
  const [nameOnCard, setNameOnCard] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cvc, setCvc] = useState('');
  const [expiration, setExpiration] = useState('');
  const [billingAddress, setBillingAddress] = useState('');

  useEffect(() => {
    if (!onPaymentDetailsChange) return;
    onPaymentDetailsChange({
      applyMultiple,
      method: selectedMethod,
      savedCard,
      isNewCard: showCardForm,
      setAsDefault,
      nameOnCard,
      cardNumber,
      cvc,
      expiration,
      billingAddress,
      paymentMethods,
    });
  }, [
    onPaymentDetailsChange,
    applyMultiple,
    selectedMethod,
    savedCard,
    showCardForm,
    setAsDefault,
    nameOnCard,
    cardNumber,
    cvc,
    expiration,
    billingAddress,
    paymentMethods,
  ]);

  const addPaymentMethod = () =>
    setPaymentMethods(prev => [...prev, { method: '', amount: '' }]);

  const removePaymentMethod = index =>
    setPaymentMethods(prev => prev.filter((_, i) => i !== index));

  const updatePaymentMethod = (index, field, value) =>
    setPaymentMethods(prev =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    );

  const renderCardForm = () => (
    <View style={styles.cardForm}>
      {/* Card Details header */}
      <View style={styles.cardFormHeader}>
        <Text style={styles.cardFormTitle}>Card Details</Text>
        <Pressable
          style={styles.setDefaultRow}
          onPress={() => setSetAsDefault(p => !p)}
          testID={payments_test_ids.payment_methods_set_default_toggle}
          accessible={true}
          accessibilityLabel={payments_test_ids.payment_methods_set_default_toggle}
        >
          <Icon
            name={setAsDefault ? 'checkbox' : 'square-outline'}
            size={theme.iconSize.px18}
            color={Colors.black3}
          />
          <Text style={styles.setDefaultText}>Set as default</Text>
        </Pressable>
      </View>

      {/* Name on card + Card Number */}
      <View style={styles.formRow}>
        <View style={styles.formField}>
          <Text style={styles.fieldLabel}>Name on card:</Text>
          <TextInput
            style={styles.fieldInput}
            placeholder="Input Value"
            placeholderTextColor={Colors.gray6}
            value={nameOnCard}
            onChangeText={setNameOnCard}
            testID={payments_test_ids.payment_methods_name_on_card_input}
            accessible={true}
            accessibilityLabel={payments_test_ids.payment_methods_name_on_card_input}
          />
        </View>
        <View style={styles.formField}>
          <Text style={styles.fieldLabel}>Card Number:</Text>
          <TextInput
            style={styles.fieldInput}
            placeholder="4000056655662345"
            placeholderTextColor={Colors.gray6}
            keyboardType="number-pad"
            value={cardNumber}
            onChangeText={setCardNumber}
            onFocus={() => {
              if (Platform.OS === 'ios') showKeyboardDone();
            }}
            onBlur={() => {
              if (Platform.OS === 'ios') hideKeyboardDone();
            }}
            maxLength={16}
            testID={payments_test_ids.payment_methods_card_number_input}
            accessible={true}
            accessibilityLabel={payments_test_ids.payment_methods_card_number_input}
          />
        </View>
      </View>

      {/* CVC + Expiration Date */}
      <View style={styles.formRow}>
        <View style={styles.formField}>
          <Text style={styles.fieldLabel}>CVC / CVV:</Text>
          <TextInput
            style={styles.fieldInput}
            placeholder="Input Value"
            placeholderTextColor={Colors.gray6}
            keyboardType="number-pad"
            value={cvc}
            onChangeText={setCvc}
            onFocus={() => {
              if (Platform.OS === 'ios') showKeyboardDone();
            }}
            onBlur={() => {
              if (Platform.OS === 'ios') hideKeyboardDone();
            }}
            maxLength={4}
            testID={payments_test_ids.payment_methods_cvc_input}
            accessible={true}
            accessibilityLabel={payments_test_ids.payment_methods_cvc_input}
          />
        </View>
        <View style={styles.formField}>
          <Text style={styles.fieldLabel}>Expiration Date:</Text>
          <View style={styles.expiryInput}>
            <Icon name="calendar-outline" size={theme.iconSize.xs} color={Colors.gray6} />
            <TextInput
              style={styles.expiryTextInput}
              placeholder="MM / YYYY"
              placeholderTextColor={Colors.gray6}
              value={expiration}
              onChangeText={setExpiration}
              maxLength={7}
              testID={payments_test_ids.payment_methods_expiration_input}
              accessible={true}
              accessibilityLabel={payments_test_ids.payment_methods_expiration_input}
            />
          </View>
        </View>
      </View>

      {/* Billing Address */}
      <Text style={styles.fieldLabel}>Billing Address (Optional) :</Text>
      <TextInput
        style={[styles.fieldInput, styles.fullWidth]}
        placeholder="Input Value"
        placeholderTextColor={Colors.gray6}
        value={billingAddress}
        onChangeText={setBillingAddress}
        testID={payments_test_ids.payment_methods_billing_address_input}
        accessible={true}
        accessibilityLabel={payments_test_ids.payment_methods_billing_address_input}
      />

      {/* Cancel + Save */}
      <View style={styles.formActions}>
        <DynamicButton
          title="Cancel"
          Icon={CloseIcon}
          onPress={() => setShowCardForm(false)}
          style={styles.actionBtn}
          testID={payments_test_ids.payment_methods_card_form_cancel_button}
        />
        <DynamicButton
          title="Save"
          Icon={SaveIcon}
          onPress={() => setShowCardForm(false)}
          style={styles.actionBtn}
          testID={payments_test_ids.payment_methods_card_form_save_button}
        />
      </View>
    </View>
  );

  const renderDefaultCard = () => (
    <View style={styles.savedCardRow}>
      <Icon name="card-outline" size={theme.iconSize.px22} color={Colors.black3} />
      <Text style={styles.savedCardText}>
        {selectedMethod === 'Credit Card' ? `Credit ${savedCard}` : selectedMethod}
      </Text>
      <Pressable
        style={styles.changeBtn}
        onPress={() => setShowChange(true)}
        testID={payments_test_ids.payment_methods_change_button}
        accessible={true}
        accessibilityLabel={payments_test_ids.payment_methods_change_button}
      >
        <Icon name="swap-horizontal" size={theme.iconSize.xs} color={Colors.black3} />
        <Text style={styles.changeBtnText}>Change</Text>
      </Pressable>
    </View>
  );

  const renderChangeUI = () => (
    <View style={styles.changeContainer}>
      {PAYMENT_OPTIONS.map(option => (
        <View key={option}>
          <Pressable
            style={styles.radioRow}
            onPress={() => {
              if (option !== 'Cash') {
                setMessageModalVisible(true);
                return;
              }
              setSelectedMethod(option);
              setShowCardForm(false);
            }}
            testID={payments_test_ids.payment_methods_radio_option(option)}
            accessible={true}
            accessibilityLabel={payments_test_ids.payment_methods_radio_option(option)}
          >
            <Icon
              name={selectedMethod === option ? 'radio-button-on' : 'radio-button-off'}
              size={theme.iconSize.sm}
              color={selectedMethod === option ? Colors.blue7 : Colors.gray6}
            />
            <Text style={styles.radioLabel}>{option}</Text>
          </Pressable>

          {option === 'Credit Card' && selectedMethod === 'Credit Card' && (
            showCardForm ? renderCardForm() : (
              <View style={styles.cardRow}>
                <View style={styles.cardRowInner}>
                  <Icon name="card-outline" size={theme.iconSize.px18} color={Colors.black3} style={{ marginLeft: 10 }} />
                  <Text style={styles.cardRowText}>{savedCard}</Text>
                </View>
                <Pressable
                  hitSlop={8}
                  onPress={() => setShowCardForm(true)}
                  testID={payments_test_ids.payment_methods_card_edit_icon}
                  accessible={true}
                  accessibilityLabel={payments_test_ids.payment_methods_card_edit_icon}
                >
                  <Icon name="pencil" size={theme.iconSize.xs} color={Colors.gray6} />
                </Pressable>
                <Pressable
                  style={styles.addCardBtn}
                  hitSlop={8}
                  onPress={() => {}}
                  testID={payments_test_ids.payment_methods_card_add_icon}
                  accessible={true}
                  accessibilityLabel={payments_test_ids.payment_methods_card_add_icon}
                >
                  <Icon name="add" size={theme.iconSize.sm} color={Colors.black3} />
                </Pressable>
              </View>
            )
          )}

          {option === 'Cash' && selectedMethod === 'Cash' && (
            <View style={styles.noDetailsBox}>
              <Text style={styles.noDetailsText}>No additional details needed for cash</Text>
            </View>
          )}
        </View>
      ))}

      {/* {!showCardForm && (
        <View style={styles.formActions}>
          <DynamicButton
            title="Cancel"
            Icon={CloseIcon}
            onPress={() => setShowChange(false)}
            style={styles.actionBtn}
          />
          <DynamicButton
            title="Save"
            Icon={SaveIcon}
            onPress={() => setShowChange(false)}
            style={styles.actionBtn}
          />
        </View>
      )} */}
    </View>
  );

  return (
    <View style={styles.paymentSection}>
      <Pressable
        style={styles.header}
        onPress={() => setExpanded(p => !p)}
        testID={payments_test_ids.payment_methods_header_toggle}
        accessible={true}
        accessibilityLabel={payments_test_ids.payment_methods_header_toggle}
      >
        <Text style={styles.headerTitle}>Payment Details</Text>
        <Icon
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={theme.iconSize.sm}
          color={Colors.black3}
        />
      </Pressable>

      {expanded && (
        <View style={styles.savedMethodsBox}>
          <View style={styles.pmHeaderRow}>
            <Text style={styles.pmHeaderLabel}>Saved Methods</Text>
            <Pressable
              style={styles.applyMultipleRow}
              onPress={() => setApplyMultiple(p => !p)}
              testID={payments_test_ids.payment_methods_apply_multiple_toggle}
              accessible={true}
              accessibilityLabel={payments_test_ids.payment_methods_apply_multiple_toggle}
            >
              <Text style={styles.applyMultipleLabel}>Apply Multiple</Text>
              <Icon
                name={applyMultiple ? 'checkbox' : 'square-outline'}
                size={theme.iconSize.sm}
                color={Colors.blue7}
                testID={payments_test_ids.payment_methods_apply_multiple_icon}
                accessible={true}
                accessibilityLabel={payments_test_ids.payment_methods_apply_multiple_icon}
              />
            </Pressable>
          </View>

          {!applyMultiple ? (
            showChange ? renderChangeUI() : renderDefaultCard()
          ) : (
            <>
              {paymentMethods.map((item, index) => (
                <View key={index} style={styles.pmRow}>
                  <Pressable
                    style={styles.pmDropdown}
                    onPress={() => setPickerIndex(index)}
                    testID={payments_test_ids.payment_methods_pm_dropdown(index)}
                    accessible={true}
                    accessibilityLabel={payments_test_ids.payment_methods_pm_dropdown(index)}
                  >
                    <Text style={styles.pmDropdownText} numberOfLines={1}>
                      {item.method || 'Select method'}
                    </Text>
                    <Icon name="chevron-down" size={theme.iconSize.xs} color={Colors.gray6} />
                  </Pressable>

                  <TextInput
                    style={styles.pmAmountInput}
                    placeholder="Enter amount"
                    placeholderTextColor={Colors.gray6}
                    keyboardType="decimal-pad"
                    value={item.amount}
                    onChangeText={val => updatePaymentMethod(index, 'amount', val)}
                    onFocus={() => {
                      if (Platform.OS === 'ios') showKeyboardDone();
                    }}
                    onBlur={() => {
                      if (Platform.OS === 'ios') hideKeyboardDone();
                    }}
                    testID={payments_test_ids.payment_methods_pm_amount_input(index)}
                    accessible={true}
                    accessibilityLabel={payments_test_ids.payment_methods_pm_amount_input(index)}
                  />

                  {paymentMethods.length > 1 && (
                    <Pressable
                      onPress={() => removePaymentMethod(index)}
                      hitSlop={8}
                      testID={payments_test_ids.payment_methods_pm_remove(index)}
                      accessible={true}
                      accessibilityLabel={payments_test_ids.payment_methods_pm_remove(index)}
                    >
                      <Icon name="close" size={theme.iconSize.px18} color={Colors.gray6} />
                    </Pressable>
                  )}
                </View>
              ))}

              <Pressable
                style={styles.addMethodRow}
                onPress={addPaymentMethod}
                testID={payments_test_ids.payment_methods_add_method_button}
                accessible={true}
                accessibilityLabel={payments_test_ids.payment_methods_add_method_button}
              >
                <Icon name="add" size={theme.iconSize.px18} color={Colors.blue7} />
                <Text style={styles.addMethodText}>Add Method</Text>
              </Pressable>
            </>
          )}
        </View>
      )}

      <Modal
        transparent
        visible={pickerIndex !== null}
        animationType="fade"
        onRequestClose={() => setPickerIndex(null)}
      >
        <Pressable
          style={styles.pickerOverlay}
          onPress={() => setPickerIndex(null)}
          testID={payments_test_ids.payment_methods_picker_overlay}
          accessible={true}
          accessibilityLabel={payments_test_ids.payment_methods_picker_overlay}
        >
          <View style={styles.pickerSheet}>
            <Text style={styles.pickerTitle}>Select Payment Method</Text>
            {PAYMENT_OPTIONS.map(option => (
              <Pressable
                key={option}
                style={styles.pickerOption}
                onPress={() => {
                  updatePaymentMethod(pickerIndex, 'method', option);
                  setPickerIndex(null);
                }}
                testID={payments_test_ids.payment_methods_picker_option(option)}
                accessible={true}
                accessibilityLabel={payments_test_ids.payment_methods_picker_option(option)}
              >
                <Text style={styles.pickerOptionText}>{option}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>

      {messageModalVisible && (
        <ShowMessageModal
          handleMessageModal={() => setMessageModalVisible(false)}
          messageModalVisible={messageModalVisible}
          showMessage="Only Cash is allowed for this transaction."
          closeModal={() => setMessageModalVisible(false)}
          primaryResponseButton={Strings.BTNPOSITIVE}
        />
      )}
    </View>
  );
};

export default PaymentMethodsCard;

const styles = StyleSheet.create({
  paymentSection: {
    marginHorizontal: 6,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 8,
    backgroundColor: Colors.white,
  },
  savedMethodsBox: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  headerTitle: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    color: Colors.black3,
  },
  pmHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    rowGap: 6,
    columnGap: 8,
    marginBottom: 12,
  },
  pmHeaderLabel: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
  },
  applyMultipleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  applyMultipleLabel: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  savedCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  savedCardText: {
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
  },
  changeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  changeBtnText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  changeContainer: {
    gap: 2,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  radioLabel: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
  },
  noDetailsBox: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginLeft: 28,
    marginBottom: 4,
  },
  noDetailsText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray6,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    paddingLeft: 0,
    paddingRight: 8,
    paddingVertical: 8,
    marginBottom: 4,
    marginLeft: 28,
  },
  cardRowInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardRowText: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  addCardBtn: {
    width: 28,
    height: 28,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Card form
  cardForm: {
    // marginLeft: 28,
    marginTop: 4,
    marginBottom: 4,
    gap: 8,
  },
  cardFormHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    rowGap: 4,
    columnGap: 8,
    marginBottom: 2,
    
    
  },
  cardFormTitle: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
  },
  setDefaultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  setDefaultText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  formRow: {
    flexDirection: 'row',
    gap: 8,
  },
  formField: {
    flex: 1,
    gap: 4,
  },
  fieldLabel: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    marginBottom: 2,
  },
  fieldInput: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 6,
    paddingHorizontal: 8,
    height: 38,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    backgroundColor: Colors.white,
  },
  fullWidth: {
    width: '100%',
  },
  expiryInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 6,
    paddingHorizontal: 8,
    minHeight: 38,
    gap: 6,
    backgroundColor: Colors.white,
  },
  expiryTextInput: {
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  formActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  actionBtn: {
    flex: 1,
    width: undefined,
  },
  pmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  pmDropdown: {
    flex: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 6,
    paddingHorizontal: 10,
    minHeight: 40,
    backgroundColor: Colors.white,
  },
  pmDropdownText: {
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    marginRight: 4,
  },
  pmAmountInput: {
    flex: 2,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 6,
    paddingHorizontal: 10,
    height: 40,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    backgroundColor: Colors.white,
  },
  addMethodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
  },
  addMethodText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    color: Colors.blue7,
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
  },
  pickerTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
    marginBottom: 12,
  },
  pickerOption: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
  },
  pickerOptionText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
  },
});
