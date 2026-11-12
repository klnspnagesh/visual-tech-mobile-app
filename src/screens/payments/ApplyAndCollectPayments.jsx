import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  // Pressable,
} from 'react-native';
// import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
// import { theme } from '../../theme';
import DynamicHeader from '../../components/molecules/DynamicHeader';
import DynamicButton from '../../components/DynamicButton';
// import CreditCardIcon from '../../assets/Images/Creditcard.svg';
import { APPLY_COLLECT_PAYMENTS, PDFCOMVIEW } from '../../utils/constants';
import { replaceNavigation } from '../../navigation/SubNavigation';
import InvoiceCardData from './components/sections/InvoiceCardData';
// import InvoiceCardData, { INVOICE_LINE_KEYS } from './components/sections/InvoiceCardData';
// import AdditionalChargesTable from './components/sections/AdditionalChargesTable';
import { buildChargesList } from './components/sections/AdditionalChargesTable';
import { getAdditionalChargeFields } from '../../services/PaymentService';
// import BalanceChargeTable from './components/sections/BalanceChargeTable';
// import TotalChargesTable from './components/sections/TotalChargesTable';
import PaymentSummaryCard from './components/sections/PaymentSummaryCard';
import PaymentDetailsSection from './components/sections/PaymentDetailsSection';
import useKeyboardAwareScroll from '../../Hooks/useKeyboardAwareScroll';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import Strings from '../../utils/Strings';
import PaymentProcessModal from './PaymentModals/PaymentProcessModal';
import { payments_test_ids } from '../../utils/AutomationTestId';
import KeyboardDoneOverlay from '../../components/KeyboardDoneOverlay';
import usePartsStore from '../../store/PartsStore';

// $ in a circle for the Collect button; DynamicButton sizes it through width/height.
const DollarCircleIcon = ({ width, height, style }) => (
  <View style={[styles.dollarCircle, { width, height, borderRadius: width / 2 }, style]}>
    <Text style={[styles.dollarCircleText, { fontSize: width * 0.6 }]}>$</Text>
  </View>
);

const ApplyAndCollectPayments = ({ navigation, route }) => {
  const woObject = route?.params?.woObject;
  const customerName = route?.params?.customerName;
  const custNo = route?.params?.custNo;
  const sono = woObject?.id;
  const assignmentId = woObject?.assignmentId;
  const interfacenumber = route?.params?.interfacenumber ?? woObject?.interfacenumber ?? woObject?.interface_number;
  const type = woObject?.work_order_type;
  const location = woObject?.woAdress;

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
  const [applyMultiple, setApplyMultiple] = useState(false);
  const [paymentSplits, setPaymentSplits] = useState([]);
  const [expandedLines, setExpandedLines] = useState({});
  const [itemsVisible, setItemsVisible] = useState(false);

  // const allInvoiceLinesExpanded = INVOICE_LINE_KEYS.every(key => expandedLines[key]);

  // const toggleAllInvoiceLines = () => {
  //   const next = !allInvoiceLinesExpanded;
  //   setExpandedLines(prev => ({
  //     ...prev,
  //     ...INVOICE_LINE_KEYS.reduce((acc, key) => ({ ...acc, [key]: next }), {}),
  //   }));
  // };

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

  const handleChargesChange = list => {
    setCharges(list);
    const laborCharge = list.find(c => c.label === 'Total Labor');
    if (laborCharge && laborCharge.amount !== '') {
      setLaborAmt(`$ ${laborCharge.amount}`);
    }
  };

  // Loads the totals and charges the hidden AdditionalChargesTable used to load.
  // Reloads when parts on this work order change (e.g. added from the Parts screen).
  const partsChangeSignal = usePartsStore(state => state.partsChangeSignal);
  const partsChangeNonce = String(partsChangeSignal.sono) === String(sono) ? partsChangeSignal.nonce : 0;
  useEffect(() => {
    if (!interfacenumber) return;
    getAdditionalChargeFields(interfacenumber)
      .then(data => {
        handleChargesChange(buildChargesList(data));
        handleChargesLoaded(data);
      })
      .catch(err => console.error('getAdditionalChargeFields error:', err));
  }, [interfacenumber, partsChangeNonce]);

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
        // style={{}}
        // stickyHeaderIndices={[0]}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: keyboardPadding }}
        showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true} keyboardShouldPersistTaps="handled">

        {/* Sticky Work Order title */}
        {/* <View style={styles.stickyTitleWrap}>
          <Text style={styles.woName}>
            Work Order# {interfacenumber ?? sono}
          </Text>
        </View> */}

        <PaymentSummaryCard
          totalDue={balanceDue}
          previousTotal={computedTotalDeposits}
          remainingAmount={remainingAmount}
          currentAmount={currentAmount}
          onCurrentAmountChange={handleCurrentAmountChange}
          partsAmt={partsSaleAmt}
          laborAmt={laborAmt}
          additionalAmt={computedAdditionalChargeTotal}
          taxAmt={taxAmt}
          totalDeposits={previousAmount}
          netAmount={computedSaleOrderTotal}
          itemsVisible={itemsVisible}
          onToggleItems={() => setItemsVisible(v => !v)}
          onInputFocus={onInputFocus}
        >
          <InvoiceCardData
            interfacenumber={interfacenumber}
            sono={sono}
            type={type}
            location={location}
            navigation={navigation}
            customerName={customerName}
            custNo={custNo}
            assignmentId={assignmentId}
            woObject={woObject}
            charges={charges}
            hideTitle
            expandedLines={expandedLines}
            onExpandedLinesChange={setExpandedLines}
          />
        </PaymentSummaryCard>

        {/* Invoices */}
        {/* <View style={styles.invoicesSection}>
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
        </View> */}

        {/* Additional Charges */}
        {/* <AdditionalChargesTable
          interfacenumber={interfacenumber}
          onChargesChange={handleChargesChange}
          onDataLoaded={handleChargesLoaded}
        /> */}

        {/* Balances */}
        {/* <BalanceChargeTable
          previousAmount={previousAmount}
          currentAmount={currentAmount}
          remainingAmount={remainingAmount}
          onCurrentAmountChange={handleCurrentAmountChange}
          onInputFocus={onInputFocus}
        /> */}

        <PaymentDetailsSection
          workOrderId={sono}
          previousAmount={previousAmount}
          onChangeMethod={() => setPaymentModalVisible(true)}
          applyMultiple={applyMultiple}
          onApplyMultipleChange={setApplyMultiple}
          onSplitsChange={setPaymentSplits}
        />

      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        {/* <TotalChargesTable
          partsSaleAmt={partsSaleAmt}
          laborAmt={laborAmt}
          additionalChargeTotal={computedAdditionalChargeTotal}
          saleOrderTotal={computedSaleOrderTotal}
          taxAmt={taxAmt}
          totalDeposits={computedTotalDeposits}
        /> */}
        <DynamicButton
          testID={payments_test_ids.go_to_payment_button}
          // title="Go To Payment"
          title="Collect"
          // Icon={CreditCardIcon}
          Icon={DollarCircleIcon}
          onPress={handleCollectPayment}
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
        onPaymentComplete={() => {
          setPaymentModalVisible(false);
          navigation.pop(1);
        }}
        onViewReceipt={file => {
          setPaymentModalVisible(false);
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
  itemsSection: {
    marginTop: 6,
  },
  hidden: {
    display: 'none',
  },
  invoicesSection: {
    paddingHorizontal: 14,
  },
  dollarCircle: {
    borderWidth: 1.5,
    borderColor: Colors.black3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dollarCircleText: {
    color: Colors.black3,
    includeFontPadding: false,
  },
  // stickyTitleWrap: {
  //   flexDirection: 'row',
  //   alignItems: 'center',
  //   justifyContent: 'space-between',
  //   gap: 4,
  //   backgroundColor: Colors.white,
  //   paddingHorizontal: 14,
  //   paddingVertical: 2,
  // },
  // woName: {
  //   flexShrink: 1,
  //   fontFamily: theme.fontFamily.medium,
  //   fontSize: theme.fontSize.base,
  //   color: Colors.black3,
  // },
  footer: {
    borderTopWidth: 1,
    // borderTopColor: Colors.blue7,
    borderTopColor: Colors.gray5,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: Colors.white,
  },
  collectBtn: {
    width: '100%',
  },
});
