import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import Colors from '../../utils/Colors';
import { FontsFamily, FontsValues } from '../../utils/Values';
import DynamicHeader from '../../components/molecules/DynamicHeader';
import DynamicButton from '../../components/DynamicButton';
import CreditCardIcon from '../../assets/Images/Creditcard.svg';
import { EDIT_PAYMENT, getRoundedHHMM } from '../../utils/constants';
import { getAdditionalChargeFields, postAdditionalChargeFields } from '../../services/PaymentService';
import { useLoginDetailsStore } from '../../store/globalStore';
import Strings from '../../utils/Strings';

const EditPaymentScreen = ({ navigation, route }) => {
  const customerName = route?.params?.customerName ?? 'Authorized Commercial Equipment';
  const custNo = route?.params?.custNo;
  const sono = route?.params?.sono;
  const interfacenumber = route?.params?.interfacenumber;
  const assignmentId = route?.params?.assignmentId;
  const laborTotal = route?.params?.laborTotal ?? '$600.00';
  const totalDeposits = route?.params?.totalDeposits ?? '$0';

  const [loading, setLoading] = useState(true);
  const [charges, setCharges] = useState([]);
  const [partsSaleAmt, setPartsSaleAmt] = useState('');
  const [laborAmt, setLaborAmt] = useState(laborTotal);
  const [taxAmt, setTaxAmt] = useState('');

  useEffect(() => {
    console.log('interfacenumber:', interfacenumber);
    getAdditionalChargeFields(interfacenumber)
      .then(data => {
        const list = Array.from({ length: 10 }, (_, i) => {
          const n = i + 1;
          return {
            id: String(n),
            label: data[`AddDesc${n}`] ?? '',
            amount: data[`AddCharge${n}`] != null ? String(data[`AddCharge${n}`]) : '',
          };
        });
        setCharges(list);
        if (data.PartsSaleAmt != null) {
          setPartsSaleAmt(String(data.PartsSaleAmt));
        }
        const laborCharge = list.find(c => c.label === 'Total Labor');
        if (laborCharge && laborCharge.amount !== '') {
          setLaborAmt(`$${laborCharge.amount}`);
        }
        if (data.TaxAmt != null) {
          setTaxAmt(String(data.TaxAmt));
        }
      })
      .catch(err => console.log('getAdditionalChargeFields error:', err))
      .finally(() => setLoading(false));
  }, [interfacenumber]);

  const updateAmount = (id, value) => {
    setCharges(prev =>
      prev.map(c => (c.id === id ? { ...c, amount: value } : c)),
    );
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
    parseAmount(partsSaleAmt) +
    parseAmount(laborAmt) +
    parseFloat(computedAdditionalChargeTotal) +
    parseFloat(computedSaleOrderTotal) +
    parseAmount(taxAmt) +
    parseAmount(totalDeposits)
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

      {/* Table */}
      <View style={styles.table}>
        {/* Table header */}
        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeaderLeft, styles.colDesc]}>Additional Charges</Text>
          <Text style={[styles.tableHeaderRight, styles.colAmount]}>Amount</Text>
        </View>

        {/* Scrollable charge rows */}
        <View style={styles.scrollWrapper}>
          {loading ? (
            <ActivityIndicator style={styles.loader} size="small" color={Colors.blue7} />
          ) : null}
          <ScrollView showsVerticalScrollIndicator={true} indicatorStyle="black">
            {charges.filter(item => item.label !== '').map(item => (
              <View key={item.id} style={styles.chargeRow}>
                <Text style={[styles.chargeLabel, styles.colDesc]}>{item.label}</Text>
                <View style={[styles.amountInputWrap, styles.colAmount]}>
                  <Text style={styles.dollarSign}>$</Text>
                  {item.label === 'Total Labor' ? (
                    <Text style={[styles.amountInput, styles.readOnlyAmount]}>{item.amount}</Text>
                  ) : (
                    <TextInput
                      style={styles.amountInput}
                      value={item.amount}
                      onChangeText={val => updateAmount(item.id, val)}
                      placeholder="Input Value"
                      placeholderTextColor={Colors.gray3}
                      keyboardType="decimal-pad"
                    />
                  )}
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* Totals section */}
      <View style={styles.totalsSection}>
        <Text style={styles.totalsTitle}>Totals</Text>
        <View style={styles.totalsRow}>
          <Text style={styles.totalsLabel}>Parts</Text>
          <Text style={styles.totalsLabel}>Labor:</Text>
          <Text style={styles.totalsLabel}>Additional Charge:</Text>
        </View>
        <View style={styles.totalsRow}>
          <Text style={styles.totalsValue}>$ {partsSaleAmt}</Text>
          <Text style={styles.totalsValue}>{laborAmt}</Text>
          <Text style={styles.totalsValue}>${computedAdditionalChargeTotal}</Text>
        </View>
        <View style={[styles.totalsRow, styles.totalsRowTop]}>
          <Text style={styles.totalsLabel}>Sale Order:</Text>
          <Text style={styles.totalsLabel}>Tax Total:</Text>
          <Text style={styles.totalsLabel}>Total Deposits:</Text>
        </View>
        <View style={styles.totalsRow}>
          <Text style={styles.totalsValue}>${computedSaleOrderTotal}</Text>
          <Text style={styles.totalsValue}>${taxAmt}</Text>
          <Text style={styles.totalsValue}>${computedTotalDeposits}</Text>
        </View>
      </View>

      {/* Collect Payment button */}
      <View style={styles.footer}>
        <DynamicButton
          title="Collect Payment"
          Icon={CreditCardIcon}
          onPress={handleSave}
          style={styles.collectBtn}
          loading={loading}
        />
      </View>
    </SafeAreaView>
  );
};

export default EditPaymentScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  table: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.gray5,
    marginHorizontal: 14,
    marginTop: 10,
    borderRadius: 6,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: Colors.gray6_5,
    borderBottomWidth: 1,
    borderColor: Colors.gray5,
  },
  tableHeaderLeft: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SMALL,
    color: Colors.black3,
    paddingVertical: 8,
  },
  tableHeaderRight: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SMALL,
    color: Colors.black3,
    paddingVertical: 8,
    textAlign: 'right',
  },
  colDesc: {
    flex: 1,
    paddingLeft: 14,
    paddingRight: 8,
  },
  colAmount: {
    width: 130,
    paddingRight: 14,
    paddingLeft: 8,
  },
  scrollWrapper: {
    flex: 1,
    overflow: 'hidden',
  },
  chargeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
    paddingVertical: 6,
  },
  chargeLabel: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALL,
    color: Colors.black3,
  },
  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  dollarSign: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALL,
    color: Colors.black3,
    marginRight: 4,
  },
  amountInput: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALL,
    color: Colors.black3,
    flex: 1,
    padding: 0,
  },
  readOnlyAmount: {
    color: Colors.black3,
  },
  totalsSection: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.gray5,
  },
  totalsTitle: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SMALL,
    color: Colors.black3,
    marginBottom: 4,
  },
  totalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  totalsRowTop: {
    marginTop: 6,
  },
  totalsLabel: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SEMISMALL,
    color: Colors.black3,
    flex: 1,
  },
  totalsValue: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SEMISMALL,
    color: Colors.black3,
    flex: 1,
  },
  colCell: {
    flex: 1,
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
  loader: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },
});
