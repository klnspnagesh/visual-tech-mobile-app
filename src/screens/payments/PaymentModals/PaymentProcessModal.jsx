import React, { useCallback, useRef, useState } from 'react';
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
// import Icon from 'react-native-vector-icons/Ionicons';
// import CloseOverlay from '../../../assets/Images/CloseOverlay.svg';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import DynamicButton from '../../../components/DynamicButton';
import ModalHeader from '../../../components/molecules/ModalHeader';
import CreditCardIcon from '../../../assets/Images/Creditcard.svg';
import { PAYMENT_PROCESS_SCREEN, getRoundedDate } from '../../../utils/constants';
import { postAdditionalChargeFields } from '../../../services/PaymentService';
import { payments_test_ids } from '../../../utils/AutomationTestId';
import { useRolePermission, useRolePermissionsReady } from '../../../utils/rolePermissions';
import PaymentMethodsCard from '../components/utils/PaymentMethodsCard';
import PaymentReceiptView from '../components/sections/PaymentReceiptView';
import {
  generatePaymentReceiptPdf,
  attachPaymentReceiptToWorkOrder,
} from '../components/utils/PaymentReceiptPdf';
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
  remainingAmount,
  totalAmount,
  previousAmount,
  amountError = '',
  charges = [],
  onPaymentComplete,
  onViewReceipt,
}) => {
  const permissionsReady = useRolePermissionsReady();
  const collectPermission = useRolePermission('workOrders.details.paymentCollection.collect');
  const canCollectPayment = permissionsReady && collectPermission;

  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [cashCheckDetails, setCashCheckDetails] = useState(null);
  const [activeMethodType, setActiveMethodType] = useState(null);
  const [saveError, setSaveError] = useState('');
  const [checkNoError, setCheckNoError] = useState('');
  const [recordFailed, setRecordFailed] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [receiptFile, setReceiptFile] = useState(null);
  const [attachStatus, setAttachStatus] = useState(null);

  const parseAmount = val => parseFloat(String(val).replace(/[$,]/g, '')) || 0;

  const handleCashCheckDetailsChange = useCallback(details => {
    setCashCheckDetails(details);
    setCheckNoError('');
  }, []);

  const buildPayload = (fields = {}, depositAmount) => {
    const extraCharges = {};
    charges.forEach(c => {
      const n = Number(c.id);
      extraCharges[`ExtraCharge${n}`] = n === 1 || c.label === '' ? 0 : parseFloat(c.amount) || 0;
    });

    return {
      WoNo: String(interfacenumber ?? ''),
      UserId: 'root',
      Deposit3: parseAmount(depositAmount ?? currentAmount) || 0,
      CheckDate: getRoundedDate(),
      ...EMPTY_WORK_ORDER_PAYMENT,
      ...extraCharges,
      ...fields,
    };
  };

  const showReceipt = async (fields, details) => {
    const data = {
      amount: details.amount ?? parseAmount(currentAmount),
      methodLabel: details.methodLabel ?? '',
      transactionId: fields.AuthNo ?? '',
      referenceId: fields.CCOriginalTransID ?? '',
      payerName: fields.CCName ?? '',
      payerEmail: details.payerEmail ?? '',
      workOrderNumber: String(interfacenumber ?? sono ?? ''),
      customerName: customerName ?? '',
      customerId: custNo ?? '',
      totalAmount: totalAmount != null ? parseAmount(totalAmount) : null,
      previouslyPaid: previousAmount != null ? parseAmount(previousAmount) : null,
      remainingAmount: remainingAmount != null ? parseAmount(remainingAmount) : null,
      paidAt: new Date().toISOString(),
    };
    setReceipt(data);
    setReceiptFile(null);
    setAttachStatus('generating');
    let file = null;
    try {
      file = await generatePaymentReceiptPdf(data);
      setReceiptFile(file);
    } catch {
      setAttachStatus('failed');
      return;
    }
    setAttachStatus('saving');
    try {
      const res = await attachPaymentReceiptToWorkOrder({ filePath: file.path, fileName: file.fileName, sono });
      setAttachStatus(res?.isPending ? 'pending' : res?.attachmentRecord ? 'saved' : 'failed');
    } catch {
      setAttachStatus('failed');
    }
  };

  const finishPayment = async (fields, details = {}) => {
    if (savingRef.current || recordFailed) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError('');
    try {
      const res = await postAdditionalChargeFields(buildPayload(fields, details.amount));
      if (res?.success === false) throw new Error(res?.reason || 'WorkOrderPayment failed');
    } catch (err) {
      const chargeRef = fields.AuthNo || fields.CCOriginalTransID;
      if (chargeRef) {
        setRecordFailed(true);
        setSaveError(
          `The payment was taken (transaction ${chargeRef}) but could not be recorded on the work order. Do not collect it again.`,
        );
      } else {
        setSaveError('Could not record the payment. Please try again.');
      }
      return;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
    details.markRecorded?.();
    showReceipt(fields, details);
  };

  const resetReceipt = () => {
    setReceipt(null);
    setReceiptFile(null);
    setAttachStatus(null);
  };

  const handleReceiptDone = () => {
    resetReceipt();
    onPaymentComplete?.();
  };

  const handleViewReceipt = () => {
    if (!receiptFile) return;
    const file = receiptFile;
    resetReceipt();
    onViewReceipt?.(file);
  };

  const handleClose = () => {
    if (receipt) {
      handleReceiptDone();
      return;
    }
    onClose?.();
  };

  // Cash/check still goes through this screen's own "Collect Payment" button — a card/PayPal/Payra
  // charge happens inline inside PaymentMethodsCard (each gateway drives its own charge button), which
  // calls handleGatewayPaymentComplete directly once the charge is captured and recorded.
  const handleCollectPayment = async () => {
    if (!canCollect) return;
    const isCheck = cashCheckDetails.methodType === 'check';
    if (isCheck && !cashCheckDetails.checkNo?.trim()) {
      setCheckNoError('Enter the check number.');
      return;
    }
    const checkNo = cashCheckDetails.checkNo?.trim();
    await finishPayment(
      {
        PayMethod: String(cashCheckDetails.payMethodCode ?? ''),
        ...(isCheck
          ? { CheckNo: checkNo, CheckDate: cashCheckDetails.checkDate || getRoundedDate() }
          : {}),
      },
      { methodLabel: isCheck ? `${cashCheckDetails.methodLabel} #${checkNo}` : cashCheckDetails.methodLabel },
    );
  };

  const handleGatewayPaymentComplete = (fields, chargeAmount, details = {}) => {
    finishPayment(fields, { amount: chargeAmount, ...details });
  };

  const isCashOrCheck = activeMethodType === 'cash' || activeMethodType === 'check';
  const canCollect =
    isCashOrCheck && canCollectPayment && !recordFailed && !amountError && !!cashCheckDetails?.payMethodCode;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.overlay}>
          <Pressable
            style={styles.backdrop}
            onPress={handleClose}
            testID={payments_test_ids.payment_process_modal_backdrop}
            accessible={true}
            accessibilityLabel={payments_test_ids.payment_process_modal_backdrop}
          />
          <View style={styles.container}>
            <View style={styles.dragHandle} />

            <ModalHeader
              title={
                <Text style={[styles.title, styles.modalHeaderTitle]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
                  {PAYMENT_PROCESS_SCREEN}
                </Text>
              }
              onClose={handleClose}
              closeTestID={payments_test_ids.payment_process_modal_close}
              inset={{ top: 0, horizontal: 0 }}
              radius={0}
            />
            {/* <View style={styles.header}> */}
            {/*   <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}> */}
            {/*     {PAYMENT_PROCESS_SCREEN} */}
            {/*   </Text> */}
            {/*   <Pressable */}
            {/*     onPress={handleClose} */}
            {/*     hitSlop={8} */}
            {/*     testID={payments_test_ids.payment_process_modal_close} */}
            {/*     accessible={true} */}
            {/*     accessibilityLabel={payments_test_ids.payment_process_modal_close} */}
            {/*   > */}
                {/* <Icon name="close" size={theme.iconSize.base} color={Colors.black3} /> */}
            {/*     <CloseOverlay width={theme.iconSize.px22} height={theme.iconSize.px22} /> */}
            {/*   </Pressable> */}
            {/* </View> */}

            <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView}>
              {receipt ? (
                <PaymentReceiptView
                  receipt={receipt}
                  receiptFile={receiptFile}
                  attachStatus={attachStatus}
                  onViewReceipt={handleViewReceipt}
                  onDone={handleReceiptDone}
                />
              ) : (
                <PaymentMethodsCard
                  workOrderId={sono}
                  orderNumber={interfacenumber}
                  currentAmount={currentAmount}
                  amountError={amountError}
                  checkError={checkNoError}
                  disabled={saving || recordFailed}
                  onCashCheckDetailsChange={handleCashCheckDetailsChange}
                  onGatewayPaymentComplete={handleGatewayPaymentComplete}
                  onMethodTypeChange={setActiveMethodType}
                />
              )}
            </ScrollView>

            {!!saveError && !receipt && (
              <Text
                style={styles.errorText}
                testID={payments_test_ids.payment_save_error}
                accessibilityLabel={payments_test_ids.payment_save_error}
              >
                {saveError}
              </Text>
            )}

            {isCashOrCheck && canCollectPayment && !receipt && (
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
    paddingTop: 8,
    paddingBottom: 8,
    // backgroundColor: Colors.modalHeaderBg,
  },
  title: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl ?? 18,
    color: Colors.black3,
    // color: Colors.modalHeaderText,
  },
  // The title is passed to ModalHeader as a node (keeps adjustsFontSizeToFit),
  // so it needs the header text colour itself.
  modalHeaderTitle: {
    color: Colors.modalHeaderText,
  },
  scrollView: {
    flexGrow: 0,
    // Shrinks to the sheet's maxHeight so the error and the Collect Payment footer below it stay
    // on screen when the content is taller than the sheet (large text sizes).
    flexShrink: 1,
  },
  footer: {
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  collectBtn: {
    width: '100%',
  },
  errorText: {
    paddingHorizontal: 14,
    paddingTop: 8,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.red,
  },
});
