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
import { PAYMENT_PROCESS_SCREEN, getRoundedHHMM } from '../../utils/constants';
import { postAdditionalChargeFields } from '../../services/PaymentService';
import PaymentMethodsCard from './PaymentMethodsCard';

// Backend PayMethod codes — only 'Credit Card' (2) is confirmed from prior
// usage; Cash/Check/On Account are best-guess and should be corrected here
// if the backend expects different values.
const PAY_METHOD_CODES = {
  'Credit Card': '2',
  Cash: '0',
  Check: '1',
  'On Account': '3',
};

const PaymentProcessScreen = ({ navigation, route }) => {
  const customerName = route?.params?.customerName;
  const custNo = route?.params?.custNo;
  const sono = route?.params?.sono;
  const assignmentId = route?.params?.assignmentId;
  const interfacenumber = route?.params?.interfacenumber;
  const currentAmount = route?.params?.currentAmount;
  const charges = route?.params?.charges ?? [];

  const [saving, setSaving] = useState(false);
  const [paymentDetails, setPaymentDetails] = useState(null);

  const parseAmount = val => parseFloat(String(val).replace(/[$,]/g, '')) || 0;

  const buildCollectPaymentPayload = () => {
    const extraCharges = {};
    charges.forEach(c => {
      const n = Number(c.id);
      extraCharges[`ExtraCharge${n}`] =
        n === 1 || c.label === '' ? 0 : parseFloat(c.amount) || 0;
    });

    const method = paymentDetails?.method ?? 'Credit Card';
    const isCreditCard = method === 'Credit Card';
    const usingNewCard = isCreditCard && paymentDetails?.isNewCard;

    return {
      WoNo: interfacenumber,
      UserId: 'root',
      Deposit3: parseAmount(currentAmount) || 0,
      PayMethod: '2',
      CCExp: usingNewCard ? (paymentDetails?.expiration ?? '').replace(/\s/g, '') : '',
      CCName: usingNewCard ? paymentDetails?.nameOnCard ?? '' : '',
      CreditCard: usingNewCard ? paymentDetails?.cardNumber ?? '' : '',
      CheckNo: '',
      CCAddress: usingNewCard ? paymentDetails?.billingAddress ?? '' : '',
      CVV: usingNewCard ? paymentDetails?.cvc ?? '' : '',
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
      CardNo: usingNewCard ? paymentDetails?.cardNumber ?? '' : '',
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
      console.log('Collect Payment Payload:', payload);
    const res=   await postAdditionalChargeFields(payload);
    console.log('Collect Payment Response:', res);
      navigation.pop(2);
    } finally {
      setSaving(false);
    }
  };

  const headerRoute = { sono, customerName, custNo };

  return (
    <SafeAreaView style={styles.container}>
      <DynamicHeader
        title={PAYMENT_PROCESS_SCREEN}
        route={headerRoute}
        navigation={navigation}
        assignmentId={assignmentId}
        hideRightIcons
        onClose={() => navigation.goBack()}
      />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <PaymentMethodsCard onPaymentDetailsChange={setPaymentDetails} />
      </ScrollView>

      <View style={styles.footer}>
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

export default PaymentProcessScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  scrollView: {
    flex: 1,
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
