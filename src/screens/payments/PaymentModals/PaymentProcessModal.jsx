import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import DynamicButton from '../../../components/DynamicButton';
import CreditCardIcon from '../../../assets/Images/Creditcard.svg';
import { PAYMENT_PROCESS_SCREEN, getRoundedDate } from '../../../utils/constants';
import { postAdditionalChargeFields } from '../../../services/PaymentService';
import { payments_test_ids } from '../../../utils/AutomationTestId';
import PaymentMethodsCard from '../components/utils/PaymentMethodsCard';
import KeyboardDoneOverlay from '../../../components/KeyboardDoneOverlay';

const EMPTY_WORK_ORDER_PAYMENT = {
  PayMethod: '',
  CCExp: '',
  CCName: '',
  CreditCard: '',
  CheckNo: '',
  CCAddress: '',
  CVV: '',
  CCZip: '',
  GrossAmt: 0,
  AddCharges: 0,
  AuthNo: '',
  CCCity: '',
  CCState: '',
  ApprovalDate: '',
  CCRefConfirmed: '',
  CCCustNum: '',
  PreAuthorization: false,
  CardNo: '',
  CCAcctType: '',
  CCResponseResult: '',
  CCMethodType: '',
  CCOriginalTransID: '',
  CCSeqNo: '',
  PaymentSeqNo: '',
  ACHAccountName: '',
  ACHAccountNo: '',
  ACHMethodType: '',
  ACHSeqNo: '',
  ACHTransactionID: '',
  ACHRoutingNo: '',
  ACHOrigTransactionID: '',
  Unappliedamount: 0,
  SurchargeAmt: 0,
};

const PaymentProcessModal = ({
  visible,
  onClose,
  customerName,
  custNo,
  sono,
  assignmentId,
  interfacenumber,
  currentAmount,
  charges = [],
  onPaymentComplete,
}) => {
  const [saving, setSaving] = useState(false);
  const [cashCheckDetails, setCashCheckDetails] = useState(null);
  const [activeMethodType, setActiveMethodType] = useState(null);

  const parseAmount = val => parseFloat(String(val).replace(/[$,]/g, '')) || 0;

  const buildPayload = (fields = {}) => {
    const extraCharges = {};
    charges.forEach(c => {
      const n = Number(c.id);
      extraCharges[`ExtraCharge${n}`] = n === 1 || c.label === '' ? 0 : parseFloat(c.amount) || 0;
    });

    return {
      WoNo: String(interfacenumber ?? ''),
      UserId: 'root',
      Deposit3: parseAmount(currentAmount) || 0,
      CheckDate: getRoundedDate(),
      ...EMPTY_WORK_ORDER_PAYMENT,
      ...extraCharges,
      ...fields,
    };
  };

  const finishPayment = async fields => {
    if (saving) return;
    setSaving(true);
    try {
      await postAdditionalChargeFields(buildPayload(fields));
      onPaymentComplete?.();
    } finally {
      setSaving(false);
    }
  };

  // Cash/check still goes through this screen's own "Collect Payment" button — a card/PayPal/Payra
  // charge happens inline inside PaymentMethodsCard (each gateway drives its own charge button), which
  // calls handleGatewayPaymentComplete directly once the charge is captured and recorded.
  const handleCollectPayment = async () => {
    if (!cashCheckDetails) return;
    const isCheck = cashCheckDetails.methodType === 'check';
    if (isCheck && !cashCheckDetails.checkNo?.trim()) return;
    await finishPayment({
      PayMethod: String(cashCheckDetails.payMethodCode ?? ''),
      ...(isCheck
        ? { CheckNo: cashCheckDetails.checkNo.trim(), CheckDate: cashCheckDetails.checkDate || getRoundedDate() }
        : {}),
    });
  };

  const handleGatewayPaymentComplete = fields => {
    finishPayment(fields);
  };

  const isCashOrCheck = activeMethodType === 'cash' || activeMethodType === 'check';
  const canCollect =
    isCashOrCheck &&
    !!parseAmount(currentAmount) &&
    (activeMethodType !== 'check' || !!cashCheckDetails?.checkNo?.trim());

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.overlay}>
          <Pressable
            style={styles.backdrop}
            onPress={onClose}
            testID={payments_test_ids.payment_process_modal_backdrop}
            accessible={true}
            accessibilityLabel={payments_test_ids.payment_process_modal_backdrop}
          />
          <View style={styles.container}>
            <View style={styles.dragHandle} />

            <View style={styles.header}>
              <Text style={styles.title}>{PAYMENT_PROCESS_SCREEN}</Text>
              <Pressable
                onPress={onClose}
                hitSlop={8}
                testID={payments_test_ids.payment_process_modal_close}
                accessible={true}
                accessibilityLabel={payments_test_ids.payment_process_modal_close}
              >
                <Icon name="close" size={theme.iconSize.base} color={Colors.black3} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView}>
              <PaymentMethodsCard
                workOrderId={sono}
                orderNumber={interfacenumber}
                currentAmount={currentAmount}
                disabled={saving}
                onCashCheckDetailsChange={setCashCheckDetails}
                onGatewayPaymentComplete={handleGatewayPaymentComplete}
                onMethodTypeChange={setActiveMethodType}
              />
            </ScrollView>

            {isCashOrCheck && (
              <View style={styles.footer}>
                <DynamicButton
                  title="Collect Payment"
                  Icon={CreditCardIcon}
                  onPress={handleCollectPayment}
                  style={styles.collectBtn}
                  loading={saving}
                  disabled={!canCollect}
                  testID={payments_test_ids.collect_payment_button}
                />
              </View>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
      <KeyboardDoneOverlay/>
    </Modal>
  );
};

export default PaymentProcessModal;

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
  },
  container: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 12,
    width: '100%',
    maxHeight: '95%',
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.gray5,
    alignSelf: 'center',
    marginVertical: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 8,
  },
  title: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl ?? 18,
    color: Colors.black3,
  },
  scrollView: {
    flexGrow: 0,
  },
  footer: {
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  collectBtn: {
    width: '100%',
  },
});
