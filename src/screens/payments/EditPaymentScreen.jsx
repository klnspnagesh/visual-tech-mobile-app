import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import Colors from '../../utils/Colors';
import DynamicHeader from '../../components/molecules/DynamicHeader';
import DynamicButton from '../../components/DynamicButton';
import CreditCardIcon from '../../assets/Images/Creditcard.svg';
import { EDIT_PAYMENT, getRoundedHHMM } from '../../utils/constants';
import { postAdditionalChargeFields } from '../../services/PaymentService';
import { useLoginDetailsStore } from '../../store/globalStore';
import Strings from '../../utils/Strings';
import AdditionalChargesTable from './AdditionalChargesTable';
import BalanceChargeTable from './BalanceChargeTable';
import TotalChargesTable from './TotalChargesTable';
import KeyboardDoneOverlay from '../../components/KeyboardDoneOverlay';

const EditPaymentScreen = ({ navigation, route }) => {
  const customerName = route?.params?.customerName ?? 'Authorized Commercial Equipment';
  const custNo = route?.params?.custNo;
  const sono = route?.params?.sono;
  const interfacenumber = route?.params?.interfacenumber;
  const assignmentId = route?.params?.assignmentId;
  const laborTotal = route?.params?.laborTotal ?? '$600.00';

  const [loading, setLoading] = useState(true);
  const [charges, setCharges] = useState([]);
  const [partsSaleAmt, setPartsSaleAmt] = useState('');
  const [laborAmt, setLaborAmt] = useState(laborTotal);
  const [taxAmt, setTaxAmt] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [previousAmount, setPreviousAmount] = useState('0.00');

  const handleChargesLoaded = data => {
    setLoading(false);
    if (data?.PartsSaleAmt != null) {
      setPartsSaleAmt(String(data.PartsSaleAmt));
    }
    if (data?.TaxAmt != null) {
      setTaxAmt(String(data.TaxAmt));
    }
    if (data?.CurrDeposit3 != null) {
      setPreviousAmount(Number(data.CurrDeposit3).toFixed(2));
    }
  };

  const handleChargesChange = list => {
    setCharges(list);
    const laborCharge = list.find(c => c.label === 'Total Labor');
    if (laborCharge && laborCharge.amount !== '') {
      setLaborAmt(`$ ${laborCharge.amount}`);
    }
  };

  const computedAdditionalChargeTotal = charges
    .filter(c => c.label !== '' && c.label !== 'Total Labor')
    .reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0)
    .toFixed(2);

  const parseAmount = val => parseFloat(String(val).replace(/[$,]/g, '')) || 0;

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
      UserId: techCode,
      Deposit2: parseFloat(computedTotalDeposits) || 0,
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

  const handleSave = async () => {
    const payload = buildCollectPaymentPayload();
    await postAdditionalChargeFields(payload);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* <StatusBar barStyle="dark-content" backgroundColor={Colors.white} /> */}

      <DynamicHeader
        title={EDIT_PAYMENT}
        route={{ customerName, custNo, sono, interfacenumber }}
        navigation={navigation}
        assignmentId={assignmentId}
        hideRightIcons
        onClose={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.pageScroll}
        contentContainerStyle={styles.pageScrollContent}
        showsVerticalScrollIndicator={true}
        indicatorStyle="black"
      >
        <AdditionalChargesTable
          interfacenumber={interfacenumber}
          onChargesChange={handleChargesChange}
          onDataLoaded={handleChargesLoaded}
        />

        <BalanceChargeTable
          previousAmount={previousAmount}
          currentAmount={currentAmount}
          remainingAmount={remainingAmount}
          onCurrentAmountChange={setCurrentAmount}
          loading={loading}
        />

      </ScrollView>

      {/* Totals + Collect Payment footer */}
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
          title="Collect Payment"
          Icon={CreditCardIcon}
          onPress={handleSave}
          style={styles.collectBtn}
          loading={loading}
        />
      </View>

      <KeyboardDoneOverlay/>
    </SafeAreaView>
  );
};

export default EditPaymentScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  pageScroll: {
    flex: 1,
  },
  pageScrollContent: {
    paddingBottom: 10,
  },
  footer: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.gray5,
  },
  collectBtn: {
    width: '100%',
  },
});
