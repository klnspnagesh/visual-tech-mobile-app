import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import Colors from '../../utils/Colors';
import DynamicHeader from '../../components/molecules/DynamicHeader';
import DynamicButton from '../../components/DynamicButton';
import { APPLY_COLLECT_PAYMENTS, PDFCOMVIEW } from '../../utils/constants';
import { replaceNavigation } from '../../navigation/SubNavigation';
import InvoiceCardData from './components/sections/InvoiceCardData';
import { buildChargesList, isLaborCharge } from './components/sections/AdditionalChargesTable';
import { getAdditionalChargeFields } from '../../services/PaymentService';
import PaymentSummaryCard from './components/sections/PaymentSummaryCard';
import PaymentDetailsSection from './components/sections/PaymentDetailsSection';
import useKeyboardAwareScroll from '../../Hooks/useKeyboardAwareScroll';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import Strings from '../../utils/Strings';
import PaymentProcessModal from './PaymentModals/PaymentProcessModal';
import { payments_test_ids } from '../../utils/AutomationTestId';
import KeyboardDoneOverlay from '../../components/KeyboardDoneOverlay';
import Walkthrough from '../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughScroller, useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { PAYMENTS_TOUR_ID, PAYMENTS_WALKTHROUGH_STEPS } from './ApplyAndCollectPaymentsWalkthrough';
import { completeWoDoneStatus, DEPART_AFTER_PAYMENT_EVENT } from '../../services/WorkOrderDoneStatusService';
import { EventRegister } from 'react-native-event-listeners';
import { theme } from '../../theme';
import usePartsStore from '../../store/PartsStore';
import { scaleIconBox } from '../../utils/Values';
import { useFontSize } from '../../components/FontSizeContext';
import { ScaleLimit } from '../../theme/ScaleLimit';

// $ in a circle for the Collect button; DynamicButton sizes it through width/height.
// It is an icon, so the circle grows with the icon-size setting (scaleIconBox, re-rendered by
// useFontSize) and the $ is held to that same scale rather than the text setting, so it never
// outgrows the circle.
const DollarCircleIcon = ({ width, height, style }) => {
  useFontSize();
  const boxWidth = scaleIconBox(width);
  const boxHeight = scaleIconBox(height);
  const glyphScale = width > 0 ? boxWidth / width : 1;
  return (
    <View
      style={[
        styles.dollarCircle,
        { width: boxWidth, height: boxHeight, borderRadius: boxWidth / 2 },
        style,
      ]}
    >
      <ScaleLimit text={glyphScale} icon={glyphScale} exact>
        <Text style={[styles.dollarCircleText, { fontSize: width * 0.6 }]}>$</Text>
      </ScaleLimit>
    </View>
  );
};

const ApplyAndCollectPayments = ({ navigation, route }) => {
  const woObject = route?.params?.woObject;
  const customerName = route?.params?.customerName;
  const custNo = route?.params?.custNo;
  // Set when opened from an estimate's Registry tab: parts use the estimate's cart.
  const estimateId = route?.params?.estimateId;
  const sono = woObject?.id;
  const assignmentId = woObject?.assignmentId;
  const interfacenumber = route?.params?.interfacenumber ?? woObject?.interfacenumber ?? woObject?.interface_number;
  const type = woObject?.work_order_type;
  const location = woObject?.woAdress;
  // Set when opened from the Done status (requestWoDoneStatus): the work order is
  // marked Done only after a payment is recorded here, or when nothing is due.
  const completeDoneOnPayment = route?.params?.completeDoneOnPayment;
  // Set when a Departed status change was refused by /workorder/update
  // (requestPaymentBeforeDepart): the Departed flow resumes after payment.
  const completeDepartOnPayment = route?.params?.completeDepartOnPayment;
  const completesOnPayment = !!(completeDoneOnPayment || completeDepartOnPayment);

  const { scrollRef, keyboardPadding, onInputFocus, onScrollUpdate } = useKeyboardAwareScroll();
  // Page tour: the sections it points at, and this ScrollView so it can
  // scroll to them. The customer step registers in DynamicHeader.
  const tourScrollYRef = useRef(0);
  useWalkthroughScroller(PAYMENTS_TOUR_ID, scrollRef, tourScrollYRef);
  const invoiceTourRef = useWalkthroughTarget(PAYMENTS_TOUR_ID, 'invoice');
  const payTourRef = useWalkthroughTarget(PAYMENTS_TOUR_ID, 'pay');
  // Cleared once the charges below have loaded (or there are none to load).
  const [chargesLoading, setChargesLoading] = useState(true);
  const handleScroll = useCallback(e => {
    tourScrollYRef.current = e.nativeEvent.contentOffset.y;
    onScrollUpdate(e);
  }, [onScrollUpdate]);

  const [charges, setCharges] = useState([]);
  // Off while a finger is on the parts catalog dropdown, so its own list gets the drag.
  const [pageScrollEnabled, setPageScrollEnabled] = useState(true);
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
  const [doneConfirmVisible, setDoneConfirmVisible] = useState(false);
  const [completingDone, setCompletingDone] = useState(false);
  const completingDoneRef = useRef(false);
  const [itemsVisible, setItemsVisible] = useState(false);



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

  // Runs the deferred Done / Departed status change once. Returns false if it was already running.
  const completeDoneStatus = async () => {
    if (!completesOnPayment || completingDoneRef.current) return false;
    completingDoneRef.current = true;
    if (completeDepartOnPayment) {
      // WorkflowModalHost runs Addlabourlines → /workorder/update → next assignment.
      EventRegister.emit(DEPART_AFTER_PAYMENT_EVENT, completeDepartOnPayment);
      return true;
    }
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
    // const laborCharge = list.find(c => c.label === 'Total Labor');
    // if (laborCharge && laborCharge.amount !== '') {
    //   setLaborAmt(`$ ${laborCharge.amount}`);
    // }
    const laborCharges = list.filter(c => isLaborCharge(c.label) && c.amount !== '');
    if (laborCharges.length > 0) {
      const laborTotal = laborCharges.reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0);
      setLaborAmt(`$ ${laborTotal.toFixed(2)}`);
    }
  };


  const partsChangeSignal = usePartsStore(state => state.partsChangeSignal);
  const partsChangeNonce = String(partsChangeSignal.sono) === String(sono) ? partsChangeSignal.nonce : 0;
  useEffect(() => {
    if (!interfacenumber) {
      setChargesLoading(false);
      return;
    }
    getAdditionalChargeFields(interfacenumber)
      .then(data => {
        handleChargesChange(buildChargesList(data));
        handleChargesLoaded(data);
      })
      .catch(err => console.error('getAdditionalChargeFields error:', err))
      .finally(() => setChargesLoading(false));
  }, [interfacenumber, partsChangeNonce]);

  const parseAmount = val => parseFloat(String(val).replace(/[$,]/g, '')) || 0;

  const computedAdditionalChargeTotal = charges
    // .filter(c => c.label !== '' && c.label !== 'Total Labor')
    .filter(c => c.label !== '' && !isLaborCharge(c.label))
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
    if (completesOnPayment && toCents(balanceDue) <= 0) {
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
        walkthroughTourId={PAYMENTS_TOUR_ID}
      />

      <ScrollView
        ref={scrollRef}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        scrollEnabled={pageScrollEnabled}
        // style={{}}
        // stickyHeaderIndices={[0]}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: keyboardPadding }}
        showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true} keyboardShouldPersistTaps="handled">

        {completesOnPayment && (
          <Text
            testID={payments_test_ids.done_payment_required_notice}
            accessibilityLabel={payments_test_ids.done_payment_required_notice}
            style={styles.doneNotice}>
            {completeDepartOnPayment
              ? Strings.PAYMENT_REQUIRED_FOR_STATUS.replace('{status}', completeDepartOnPayment.status)
              : Strings.PAYMENT_REQUIRED_FOR_DONE}
          </Text>
        )}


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
          {/* Tour target for the invoice lines; hidden until Show Items, so the
              tour skips it while they're collapsed. */}
          <View ref={invoiceTourRef} collapsable={false}>
          <InvoiceCardData
            interfacenumber={interfacenumber}
            sono={sono}
            estimateId={estimateId}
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
            onCatalogListTouch={active => setPageScrollEnabled(!active)}
          />
          </View>
        </PaymentSummaryCard>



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

        <View ref={payTourRef} collapsable={false}>
          <DynamicButton
            testID={payments_test_ids.go_to_payment_button}
            // title="Go To Payment"
            title="Collect"
            // Icon={CreditCardIcon}
            Icon={DollarCircleIcon}
            onPress={handleCollectPayment}
            loading={completingDone}
            style={styles.collectBtn}
          />
        </View>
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
          showMessage={
            completeDepartOnPayment
              ? Strings.NO_BALANCE_CHANGE_STATUS.replace('{status}', completeDepartOnPayment.status)
              : Strings.NO_BALANCE_MARK_DONE
          }
          multipleActions
          secondaryResponseButton={Strings.CANCEL}
          primaryResponseButton={completeDepartOnPayment ? Strings.CONTINUE_STATUS_CHANGE : Strings.MARK_DONE}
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
        onPaymentRecorded={completesOnPayment ? completeDoneStatus : undefined}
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

      <Walkthrough
        tourId={PAYMENTS_TOUR_ID}
        steps={PAYMENTS_WALKTHROUGH_STEPS}
        ready={!chargesLoading}
      />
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
  doneNotice: {
    paddingHorizontal: 14,
    paddingBottom: 4,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  dollarCircleText: {
    color: Colors.black3,
    includeFontPadding: false,
  },
 
  footer: {
    borderTopWidth: 1,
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
