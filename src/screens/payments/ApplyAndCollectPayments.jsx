import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  SafeAreaView,
} from 'react-native';
import Colors from '../../utils/Colors';
import { FontsFamily, FontsValues } from '../../utils/Values';
import DynamicHeader from '../../components/molecules/DynamicHeader';
import { APPLY_COLLECT_PAYMENTS } from '../../utils/constants';
import InvoiceCardData from './InvoiceCardData';
import PaymentMethodsCard from './PaymentMethodsCard';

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
        <View style={styles.customerSection}>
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
        </View>

        {/* Invoices */}
        <View style={styles.invoicesSection}>
          <Pressable style={styles.invoicesHeader}>
            <Text style={styles.invoicesTitle}>Invoices (2)</Text>
          </Pressable>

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

        {/* Payment Details */}
        <PaymentMethodsCard />
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.amountChecked}>Amount Checked $ 1300.56</Text>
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
    paddingTop: 8,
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
    borderTopColor: Colors.gray5,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: Colors.white,
  },
  amountChecked: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALL,
    color: Colors.black3,
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: 0.4,
  },
});
