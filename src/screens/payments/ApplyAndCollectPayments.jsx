import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
import { theme } from '../../theme';
import DynamicHeader from '../../components/molecules/DynamicHeader';
import DynamicButton from '../../components/DynamicButton';
import CreditCardIcon from '../../assets/Images/Creditcard.svg';
import { APPLY_COLLECT_PAYMENTS, PDFCOMVIEW } from '../../utils/constants';
import { replaceNavigation } from '../../navigation/SubNavigation';
import InvoiceCardData, { INVOICE_LINE_KEYS } from './components/sections/InvoiceCardData';
import AdditionalChargesTable from './components/sections/AdditionalChargesTable';
import BalanceChargeTable from './components/sections/BalanceChargeTable';
import TotalChargesTable from './components/sections/TotalChargesTable';
import useKeyboardAwareScroll from '../../Hooks/useKeyboardAwareScroll';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import Strings from '../../utils/Strings';
import PaymentProcessModal from './PaymentModals/PaymentProcessModal';
import { payments_test_ids } from '../../utils/AutomationTestId';
import KeyboardDoneOverlay from '../../components/KeyboardDoneOverlay';
import { completeWoDoneStatus } from '../../services/WorkOrderDoneStatusService';

const ApplyAndCollectPayments = ({ navigation, route }) => {
  const woObject = route?.params?.woObject;
  const customerName = route?.params?.customerName;
  const custNo = route?.params?.custNo;
  const sono = woObject?.id;
  const assignmentId = woObject?.assignmentId;
  const interfacenumber = route?.params?.interfacenumber ?? woObject?.interfacenumber ?? woObject?.interface_number;
  const type = woObject?.work_order_type;
  const location = woObject?.woAdress;
  // Set when opened from the Done status (requestWoDoneStatus): the work order is
  // marked Done only after a payment is recorded here, or when nothing is due.
  const completeDoneOnPayment = route?.params?.completeDoneOnPayment;

  const { scrollRef, keyboardPadding, onInputFocus, onScrollUpdate } = useKeyboardAwareScroll();

  const [charges, setCharges] = useState([]);
  const [partsSaleAmt, setPartsSaleAmt] = useState('');
  const [laborAmt, setLaborAmt] = useState('$0.00');
  const [taxAmt, setTaxAmt] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [currentAmountEdited, setCurrentAmountEdited] = useState(false);
  const [previousAmount, setPreviousAmount] = useState('0.00');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [showMessage, setShowMessage] = useState('');
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [expandedLines, setExpandedLines] = useState({});
  const [doneConfirmVisible, setDoneConfirmVisible] = useState(false);
  const [completingDone, setCompletingDone] = useState(false);
  const completingDoneRef = useRef(false);

  const allInvoiceLinesExpanded = INVOICE_LINE_KEYS.every(key => expandedLines[key]);

  const toggleAllInvoiceLines = () => {
    const next = !allInvoiceLinesExpanded;
    setExpandedLines(prev => ({
      ...prev,
      ...INVOICE_LINE_KEYS.reduce((acc, key) => ({ ...acc, [key]: next }), {}),
    }));
  };

  const handleChargesLoaded = data => {
    const partsSaleAmtValue = data?.PartsSaleAmt ?? data?.partsSaleAmt;
    if (partsSaleAmtValue != null) {
      setPartsSaleAmt(String(partsSaleAmtValue));
    }
    if (data?.TaxAmt != null) {
      setTaxAmt(String(data.TaxAmt));
    }
    if (data?.TotalDeposit1 != null) {
      setPreviousAmount(Number(data?.TotalDeposit1).toFixed(2));
    }
  };

  // Runs the deferred Done status change once. Returns false if it was already running.
  const completeDoneStatus = async () => {
    if (!completeDoneOnPayment || completingDoneRef.current) return false;
    completingDoneRef.current = true;
    setCompletingDone(true);
    try {
      await completeWoDoneStatus({ ...completeDoneOnPayment, navigation });
    } finally {
      setCompletingDone(false);
    }
    return true;
  };

  const handleChargesChange = list => {
    setCharges(list);
    const laborCharge = list.find(c => c.label === 'Total Labor');
    if (laborCharge && laborCharge.amount !== '') {
      setLaborAmt(`$ ${laborCharge.amount}`);
    }
  };

  const parseAmount = val => parseFloat(String(val).replace(/[$,]/g, '')) || 0;

  const computedAdditionalChargeTotal = charges
    .filter(c => c.label !== '' && c.label !== 'Total Labor')
    .reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0)
    .toFixed(2);

  const computedSaleOrderTotal = (
    parseAmount(partsSaleAmt) +
    parseAmount(laborAmt) +
    parseFloat(computedAdditionalChargeTotal)
  ).toFixed(2);

  const computedTotalDeposits = (
    parseFloat(computedSaleOrderTotal) +
    parseAmount(taxAmt)
  ).toFixed(2);

  const toCents = val => Math.round(parseAmount(val) * 100);

  const balanceDue = Math.max(parseFloat(computedTotalDeposits) - parseAmount(previousAmount), 0).toFixed(2);

  useEffect(() => {
    if (!currentAmountEdited) {
      setCurrentAmount(balanceDue);
    }
  }, [balanceDue, currentAmountEdited]);

  const handleCurrentAmountChange = value => {
    setCurrentAmountEdited(true);
    setCurrentAmount(String(value ?? '').replace(/[^0-9.]/g, ''));
  };

  const remainingAmount = (parseAmount(balanceDue) - parseAmount(currentAmount)).toFixed(2);

  const amountError =
    toCents(currentAmount) > toCents(balanceDue)
      ? `Amount cannot exceed $ ${balanceDue}`
      : toCents(currentAmount) > 0
        ? ''
        : toCents(balanceDue) <= 0
          ? 'There is no remaining balance to collect.'
          : 'Current Amount must be greater than $ 0.00.';

  const handleCollectPayment = () => {
    // Opened from Done with nothing left to collect: ask before marking the WO Done.
    if (completeDoneOnPayment && toCents(balanceDue) <= 0) {
      setDoneConfirmVisible(true);
      return;
    }
    if (amountError) {
      setShowMessage(amountError);
      setMessageModalVisible(true);
      return;
    }
    setPaymentModalVisible(true);
  };

  const headerRoute = { sono, customerName, custNo };

  return (
    <View style={styles.container}>
      <DynamicHeader
        title={APPLY_COLLECT_PAYMENTS}
        route={headerRoute}
        navigation={navigation}
        assignmentId={assignmentId}
        hideRightIcons
        onClose={() => navigation.goBack()}
      />

      <ScrollView
        ref={scrollRef}
        onScroll={onScrollUpdate}
        scrollEventThrottle={16}
        style={{}}
        stickyHeaderIndices={[0]}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: keyboardPadding }}
        showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true} keyboardShouldPersistTaps="handled">

        {/* Sticky Work Order title */}
        <View style={styles.stickyTitleWrap}>
          <Text style={styles.woName}>
            Work Order# {interfacenumber ?? sono}
          </Text>

        </View>
        {completeDoneOnPayment && (
          <Text
            testID={payments_test_ids.done_payment_required_notice}
            accessibilityLabel={payments_test_ids.done_payment_required_notice}
            style={styles.doneNotice}>
            {Strings.PAYMENT_REQUIRED_FOR_DONE}
          </Text>
        )}

        {/* Invoices */}
        <View style={styles.invoicesSection}>
          <InvoiceCardData
            interfacenumber={interfacenumber}
            sono={sono}
            type={type}
            location={location}
            navigation={navigation}
            customerName={customerName}
            custNo={custNo}
            assignmentId={assignmentId}
            charges={charges}
            hideTitle
            expandedLines={expandedLines}
            onExpandedLinesChange={setExpandedLines}
          />
        </View>

        {/* Additional Charges */}
        <AdditionalChargesTable
          interfacenumber={interfacenumber}
          onChargesChange={handleChargesChange}
          onDataLoaded={handleChargesLoaded}
        />

        {/* Balances */}
        <BalanceChargeTable
          previousAmount={previousAmount}
          currentAmount={currentAmount}
          remainingAmount={remainingAmount}
          onCurrentAmountChange={handleCurrentAmountChange}
          onInputFocus={onInputFocus}
        />

      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <TotalChargesTable
          partsSaleAmt={partsSaleAmt}
          laborAmt={laborAmt}
          additionalChargeTotal={computedAdditionalChargeTotal}
          saleOrderTotal={computedSaleOrderTotal}
          taxAmt={taxAmt}
          totalDeposits={computedTotalDeposits}
        />
        <DynamicButton
          testID={payments_test_ids.go_to_payment_button}
          title="Go To Payment"
          Icon={CreditCardIcon}
          onPress={handleCollectPayment}
          loading={completingDone}
          style={styles.collectBtn}
        />
      </View>

      {messageModalVisible && (
        <ShowMessageModal
          handleMessageModal={() => setMessageModalVisible(false)}
          messageModalVisible={messageModalVisible}
          showMessage={showMessage}
          closeModal={() => setMessageModalVisible(false)}
          primaryResponseButton={Strings.BTNPOSITIVE}
        />
      )}

      {doneConfirmVisible && (
        <ShowMessageModal
          messageModalVisible={doneConfirmVisible}
          showMessage={Strings.NO_BALANCE_MARK_DONE}
          multipleActions
          secondaryResponseButton={Strings.CANCEL}
          primaryResponseButton={Strings.MARK_DONE}
          isLoading={completingDone}
          closeModal={() => setDoneConfirmVisible(false)}
          handleMessageModal={async () => {
            const ran = await completeDoneStatus();
            setDoneConfirmVisible(false);
            if (ran) navigation.goBack();
          }}
        />
      )}

      <PaymentProcessModal
        visible={paymentModalVisible}
        onClose={() => setPaymentModalVisible(false)}
        customerName={customerName}
        custNo={custNo}
        sono={sono}
        assignmentId={assignmentId}
        interfacenumber={interfacenumber}
        currentAmount={currentAmount}
        remainingAmount={remainingAmount}
        totalAmount={computedTotalDeposits}
        previousAmount={previousAmount}
        amountError={amountError}
        charges={charges}
        onPaymentComplete={async () => {
          setPaymentModalVisible(false);
          // Payment is recorded — now run the deferred Done status change.
          if (completeDoneOnPayment && !(await completeDoneStatus())) return;
          navigation.pop(1);
        }}
        onViewReceipt={async file => {
          setPaymentModalVisible(false);
          if (completeDoneOnPayment && !(await completeDoneStatus())) return;
          replaceNavigation({
            to: PDFCOMVIEW,
            navigation,
            params: { fileName: file.fileName, filePath: file.path, title: 'Payment Receipt', action: 'view' },
          });
        }}
      />

      <KeyboardDoneOverlay/>
    </View>
  );
};

export default ApplyAndCollectPayments;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  invoicesSection: {
    paddingHorizontal: 14,
  },
  stickyTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    backgroundColor: Colors.white,
    paddingHorizontal: 14,
    paddingVertical: 2,
  },
  doneNotice: {
    paddingHorizontal: 14,
    paddingBottom: 4,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  woName: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.base,
    color: Colors.black3,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: Colors.blue7,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: Colors.white,
  },
  collectBtn: {
    width: '100%',
  },
});
