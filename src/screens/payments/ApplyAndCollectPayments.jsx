import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  SafeAreaView,
} from 'react-native';
import Colors from '../../utils/Colors';
import { FontsFamily, FontsValues } from '../../utils/Values';
import DynamicHeader from '../../components/molecules/DynamicHeader';
import DynamicButton from '../../components/DynamicButton';
import CreditCardIcon from '../../assets/Images/Creditcard.svg';
import { APPLY_COLLECT_PAYMENTS, getRoundedHHMM } from '../../utils/constants';
import { postAdditionalChargeFields } from '../../services/PaymentService';
import { useLoginDetailsStore } from '../../store/globalStore';
import Strings from '../../utils/Strings';
import InvoiceCardData from './InvoiceCardData';
import PaymentMethodsCard from './PaymentMethodsCard';
import AdditionalChargesTable from './AdditionalChargesTable';
import BalanceChargeTable from './BalanceChargeTable';
import TotalChargesTable from './TotalChargesTable';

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

  const [charges, setCharges] = useState([]);
  const [partsSaleAmt, setPartsSaleAmt] = useState('');
  const [laborAmt, setLaborAmt] = useState('$0.00');
  const [taxAmt, setTaxAmt] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [previousAmount, setPreviousAmount] = useState('0.00');
  const [saving, setSaving] = useState(false);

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

  const buildCollectPaymentPayload = () => {
    const techCode = useLoginDetailsStore.getState()?.[Strings.TECH_ID];

    const extraCharges = {};
    charges.forEach(c => {
      const n = Number(c.id);
      extraCharges[`ExtraCharge${n}`] =
        n === 1 || c.label === '' ? 0 : parseFloat(c.amount) || 0;
    });

    return {
      WoNo: interfacenumber,
      UserId: 'root',
      Deposit3: parseAmount(currentAmount) || 0,
      PayMethod: '2',
      CCExp: '',
      CCName: '',
      CreditCard: '',
      CheckNo: '',
      CCAddress: '',
      CVV: '',
      CCZip: '',
      CheckDate: getRoundedHHMM(),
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
      ...extraCharges,
    };
  };

  const handleCollectPayment = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const payload = buildCollectPaymentPayload();
      console.log(payload,'payloadpayloadpayloadpayloadpayload')
      await postAdditionalChargeFields(payload);
      navigation.goBack();
    } finally {
      setSaving(false);
    }
  };

  const headerRoute = { sono, customerName, custNo };

  return (
    <SafeAreaView style={styles.container}>
      <DynamicHeader
        title={APPLY_COLLECT_PAYMENTS}
        route={headerRoute}
        navigation={navigation}
        assignmentId={assignmentId}
        hideRightIcons
        onClose={() => navigation.goBack()}
      />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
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
        />

        {/* Payment Details */}
        {/* <PaymentMethodsCard /> */}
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
          title="Collect Payment"
          Icon={CreditCardIcon}
          onPress={handleCollectPayment}
          style={styles.collectBtn}
          loading={saving}
        />
      </View>
    </SafeAreaView>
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
