import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  SafeAreaView,
  TextInput,
  Modal,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
import { FontsFamily, FontsValues } from '../../utils/Values';
import DynamicHeader from '../../components/molecules/DynamicHeader';
import { APPLY_COLLECT_PAYMENTS } from '../../utils/constants';

import InvoiceCardData from './InvoiceCardData';

const PAYMENT_OPTIONS = ['Bank Account ****2345'];

const ApplyAndCollectPayments = ({ navigation, route }) => {
console.log('ApplyAndCollectPayments route.params:', route);
  const woObject = route?.params?.woObject;
  const customerName = route?.params?.customerName;
  const custNo = route?.params?.custNo;
  const sono = woObject?.id;
  const assignmentId = woObject?.assignmentId;
  const interfacenumber = woObject?.interfacenumber ?? woObject?.interface_number;
  const type = woObject?.work_order_type;
  const location = woObject?.woAdress;
  const [invoicesExpanded, setInvoicesExpanded] = useState(true);
  const [paymentDetailsExpanded, setPaymentDetailsExpanded] = useState(true);
  const [applyMultiple, setApplyMultiple] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState([{ method: '', amount: '' }]);
  const [pickerIndex, setPickerIndex] = useState(null);
  // const [invoices, setInvoices] = useState(MOCK_INVOICES);

  const addPaymentMethod = () =>
    setPaymentMethods(prev => [...prev, { method: '', amount: '' }]);

  const removePaymentMethod = index =>
    setPaymentMethods(prev => prev.filter((_, i) => i !== index));

  const updatePaymentMethod = (index, field, value) =>
    setPaymentMethods(prev =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    );

  const headerRoute = { sono, customerName, custNo };




  return (
    <SafeAreaView
      style={styles.container}
    >
      <DynamicHeader
        title={APPLY_COLLECT_PAYMENTS}
        route={headerRoute}
        navigation={navigation}
        assignmentId={assignmentId}
        hideRightIcons
        onClose={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Customer / credit summary */}
        <View
          style={styles.customerSection}
        >
          <View style={styles.creditRow}>
            <View>
              <Text style={styles.creditLabel}>Available Credit:</Text>
              <Text
                style={styles.creditValue}
              >
                $ 1500.30
              </Text>
            </View>
            <View
              style={styles.alignRight}
            >
              <Text style={styles.creditLabel}>Balance Due:</Text>
              <Text
                style={styles.creditValue}
              >
                $ 1300.50
              </Text>
            </View>
          </View>
        </View>

        {/* Invoices */}
        <View
          style={styles.invoicesSection}
        >
          <Pressable
            style={styles.invoicesHeader}
          >
            <Text style={styles.invoicesTitle}>Invoices (2)</Text>
            {/* <Icon
              name={invoicesExpanded ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={Colors.black3}
            /> */}
          </Pressable>

          <InvoiceCardData
            interfacenumber={interfacenumber}
            sono={sono}
            type={type}
            location={location}
          />

        </View>

        {/* Payment Details */}
        <View style={styles.paymentSection}>
          <Pressable
            style={styles.invoicesHeader}
            onPress={() => setPaymentDetailsExpanded(p => !p)}
          >
            <Text style={styles.invoicesTitle}>Payment Details</Text>
            <Icon
              name={paymentDetailsExpanded ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={Colors.black3}
            />
          </Pressable>

          {paymentDetailsExpanded && (
            <>
              {/* Saved Payment Methods header row */}
              <View style={styles.pmHeaderRow}>
                <Text style={styles.pmHeaderLabel}>Saved Payment Methods</Text>
                <Pressable
                  style={styles.applyMultipleRow}
                  onPress={() => setApplyMultiple(p => !p)}
                >
                  <Text style={styles.applyMultipleLabel}>Apply Multiple</Text>
                  <Icon
                    name={applyMultiple ? 'checkbox' : 'square-outline'}
                    size={20}
                    color={Colors.blue7}
                  />
                </Pressable>
              </View>

              {/* Payment method rows */}
              {paymentMethods.map((item, index) => (
                <View key={index} style={styles.pmRow}>
                  <Pressable style={styles.pmDropdown} onPress={() => setPickerIndex(index)}>
                    <Text style={styles.pmDropdownText} numberOfLines={1}>
                      {item.method || 'Select method'}
                    </Text>
                    <Icon name="chevron-down" size={16} color={Colors.gray6} />
                  </Pressable>

                  <TextInput
                    style={styles.pmAmountInput}
                    placeholder="Enter amount"
                    placeholderTextColor={Colors.gray6}
                    keyboardType="decimal-pad"
                    value={item.amount}
                    onChangeText={val => updatePaymentMethod(index, 'amount', val)}
                  />

                  {(applyMultiple || paymentMethods.length > 1) && (
                    <Pressable onPress={() => removePaymentMethod(index)} hitSlop={8}>
                      <Icon name="close" size={18} color={Colors.gray6} />
                    </Pressable>
                  )}
                </View>
              ))}

              {/* Add Method */}
              {applyMultiple && (
                <Pressable style={styles.addMethodRow} onPress={addPaymentMethod}>
                  <Icon name="add" size={18} color={Colors.blue7} />
                  <Text style={styles.addMethodText}>Add Method</Text>
                </Pressable>
              )}
            </>
          )}
        </View>

      </ScrollView>

      {/* Footer */}
      <View
        style={styles.footer}
      >
        <Text
          style={styles.amountChecked}
        >
          Amount Checked $ 1300.56
        </Text>
        <Pressable
          style={styles.collectBtn}
          onPress={() => { }}
        >
          <Text style={styles.collectBtnText}>Collect Payments</Text>
          <Icon
            name="receipt-outline"
            size={18}
            color={Colors.black3}
          />
        </Pressable>
      </View>
      <Modal
        transparent
        visible={pickerIndex !== null}
        animationType="fade"
        onRequestClose={() => setPickerIndex(null)}
      >
        <Pressable style={styles.pickerOverlay} onPress={() => setPickerIndex(null)}>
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
              >
                <Text style={styles.pickerOptionText}>{option}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
};

export default ApplyAndCollectPayments;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  // ── Customer section ──────────────────────────────────────────────────────
  customerSection: {
    paddingHorizontal: 14,
    paddingTop: 10,

  },
  customerLink: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: 13,
    color: Colors.blue7,
    textDecorationLine: 'underline',
    marginBottom: 6,
  },
  creditRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  creditLabel: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALLSEMI,
    color: Colors.gray6,
  },
  creditValue: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SMALLSEMI,
    color: Colors.black3,
    marginTop: 2,
  },
  alignRight: {
    alignItems: 'flex-end',
  },
  // ── Invoices section ──────────────────────────────────────────────────────
  invoicesSection: {
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  invoicesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  invoicesTitle: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: 16,
    color: Colors.black3,
  },
  // ── Payment Details section ───────────────────────────────────────────────
  paymentSection: {
    marginHorizontal: 14,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 8,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    backgroundColor: Colors.white,
  },
  pmHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  pmHeaderLabel: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: FontsValues.SMALLSEMI,
    color: Colors.black3,
  },
  applyMultipleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  applyMultipleLabel: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALL,
    color: Colors.black3,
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
    height: 40,
    backgroundColor: Colors.white,
  },
  pmDropdownText: {
    flex: 1,
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALL,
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
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALL,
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
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: FontsValues.SMALLSEMI,
    color: Colors.blue7,
  },
  // ── Footer ────────────────────────────────────────────────────────────────
  footer: {
    borderTopWidth: 1,
    borderTopColor: Colors.gray5,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: Colors.white,
  },
  amountChecked: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALL,
    color: Colors.black3,
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: 0.4,
  },
  collectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    // backgroundColor: Colors.gray5,
    borderBottomWidth: 3,
  },
  collectBtnText: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: FontsValues.SMALLSEMI,
    color: Colors.black3,
    letterSpacing: 0.4,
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
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SMALLSEMI,
    color: Colors.black3,
    marginBottom: 12,
  },
  pickerOption: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
  },
  pickerOptionText: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALLSEMI,
    color: Colors.black3,
  },
});
