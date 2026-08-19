import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
} from 'react-native';
import Colors from '../../utils/Colors';
import { FontsFamily, FontsValues } from '../../utils/Values';
import DynamicHeader from '../../components/molecules/DynamicHeader';
import DynamicButton from '../../components/DynamicButton';
import CreditCardIcon from '../../assets/Images/Creditcard.svg';
import { APPLY_COLLECT_PAYMENTS } from '../../utils/constants';
import InvoiceCardData from './InvoiceCardData';
import AdditionalChargesTable from './AdditionalChargesTable';
import BalanceChargeTable from './BalanceChargeTable';
import TotalChargesTable from './TotalChargesTable';
import useKeyboardAwareScroll from '../../Hooks/useKeyboardAwareScroll';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import Strings from '../../utils/Strings';
import PaymentProcessModal from './PaymentModals/PaymentProcessModal';
import { payments_test_ids } from '../../utils/AutomationTestId';

const ApplyAndCollectPayments = ({ navigation, route }) => {
  const woObject = route?.params?.woObject;
  const customerName = route?.params?.customerName;
  const custNo = route?.params?.custNo;
  const sono = woObject?.id;
  const assignmentId = woObject?.assignmentId;
  const interfacenumber = woObject?.interfacenumber ?? woObject?.interface_number;
  const type = woObject?.work_order_type;
  const location = woObject?.woAdress;

  const { scrollRef, keyboardPadding, onInputFocus, onScrollUpdate } = useKeyboardAwareScroll();

  const [charges, setCharges] = useState([]);
  const [partsSaleAmt, setPartsSaleAmt] = useState('');
  const [laborAmt, setLaborAmt] = useState('$0.00');
  const [taxAmt, setTaxAmt] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [previousAmount, setPreviousAmount] = useState('0.00');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [showMessage, setShowMessage] = useState('');
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);

  const handleChargesLoaded = data => {
    if (data?.PartsSaleAmt != null) {
      setPartsSaleAmt(String(data.PartsSaleAmt));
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

  const remainingAmount = (
    parseFloat(computedTotalDeposits) -
    parseAmount(previousAmount) -
    parseAmount(currentAmount)
  ).toFixed(2);

  const handleCollectPayment = () => {
    if (!parseAmount(currentAmount)) {
      setShowMessage('Please enter current amount');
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
        contentContainerStyle={{ flexGrow: 1, paddingBottom: keyboardPadding }}
        showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true} keyboardShouldPersistTaps="handled">
        {/* Customer / credit summary */}
        {/* <View style={styles.customerSection}>
          <View style={styles.creditRow}>
            <View>
              <Text style={styles.creditLabel}>Available Credit:</Text>
              <Text style={styles.creditValue}>$ 1500.30</Text>
            </View>
            <View style={styles.alignRight}>
              <Text style={styles.creditLabel}>Balance Due:</Text>
              <Text style={styles.creditValue}>$ 1300.50</Text>
            </View>
          </View>
        </View> */}

        {/* Invoices */}
        <View style={styles.invoicesSection}>
          {/* <Pressable style={styles.invoicesHeader}>
            <Text style={styles.invoicesTitle}>Invoices (2)</Text>
          </Pressable> */}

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
          onCurrentAmountChange={setCurrentAmount}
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
          currentAmount={currentAmount}
        />
        <DynamicButton
          testID={payments_test_ids.go_to_payment_button}
           accessible={true}
          accessibilityLabel={payments_test_ids.go_to_payment_button}
          title="Go To Payment"
          Icon={CreditCardIcon}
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
        charges={charges}
        onPaymentComplete={() => {
          setPaymentModalVisible(false);
          navigation.pop(1);
        }}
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
  customerSection: {
    paddingHorizontal: 14,
    paddingTop: 10,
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
  invoicesSection: {
    paddingHorizontal: 14,
    // paddingTop: 8,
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
