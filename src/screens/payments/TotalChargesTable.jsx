import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Colors from '../../utils/Colors';
import { FontsFamily, FontsValues } from '../../utils/Values';

const TotalChargesTable = ({
  partsSaleAmt = '0.00',
  laborAmt = '$0.00',
  additionalChargeTotal = '0.00',
  saleOrderTotal = '0.00',
  taxAmt = '0.00',
  totalDeposits = '0.00',
  currentAmount = '0.00',
}) => (
  <View style={styles.totalsSection}>
    <Text style={styles.totalsTitle}>Total Charges</Text>
    <View style={styles.totalsRow}>
      <Text style={styles.totalsLabel}>Parts</Text>
      <Text style={styles.totalsLabel}>Labor:</Text>
      <Text style={styles.totalsLabel}>Additional Charge:</Text>
    </View>
    <View style={styles.totalsRow}>
      <Text style={styles.totalsValue}>$ {partsSaleAmt}</Text>
      <Text style={styles.totalsValue}>{laborAmt}</Text>
      <Text style={styles.totalsValue}>$ {additionalChargeTotal}</Text>
    </View>
    <View style={[styles.totalsRow, styles.totalsRowTop]}>
      <Text style={styles.totalsLabel}>Sale Order:</Text>
      <Text style={styles.totalsLabel}>Tax Amount:</Text>
      <Text style={styles.totalsLabel}>Total Amount:</Text>
    </View>
    <View style={styles.totalsRow}>
      <Text style={styles.totalsValue}>$ {saleOrderTotal}</Text>
      <Text style={styles.totalsValue}>$ {taxAmt}</Text>
      <Text style={styles.totalsValue}>$ {totalDeposits}</Text>
    </View>
  
  </View>
);

export default TotalChargesTable;

const styles = StyleSheet.create({
  totalsSection: {
    paddingBottom: 6,
  },
  totalsTitle: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SMALLSEMI,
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
    fontSize: FontsValues.SMALLSEMI,
    color: Colors.black3,
    flex: 1,
  },
  totalsValue: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SMALLSEMI,
    color: Colors.black3,
    flex: 1,
  },
});
