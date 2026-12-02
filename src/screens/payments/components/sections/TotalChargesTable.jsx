import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import { renameText } from '../../../../Hooks/usePageNames';

const TotalChargesTable = React.memo(({
  partsSaleAmt = '0.00',
  laborAmt = '$0.00',
  additionalChargeTotal = '0.00',
  saleOrderTotal = '0.00',
  taxAmt = '0.00',
  totalDeposits = '0.00',
}) => (
  <View style={styles.totalsSection}>
    <Text style={styles.totalsTitle}>Total Charges</Text>
    <View style={styles.totalsRow}>
      <Text style={styles.totalsLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>{renameText('Parts')}</Text>
      <Text style={styles.totalsLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>{renameText('Labor:')}</Text>
      <Text style={[styles.totalsLabel, styles.totalsAlignRight]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>Additional Charge:</Text>
    </View>
    <View style={styles.totalsRow}>
      <Text style={styles.totalsValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>$ {partsSaleAmt || '0.00'}</Text>
      <Text style={styles.totalsValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>{laborAmt}</Text>
      <Text style={[styles.totalsValue, styles.totalsAlignRight]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>$ {additionalChargeTotal}</Text>
    </View>
    <View style={[styles.totalsRow, styles.totalsRowTop]}>
      <Text style={styles.totalsLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>Sale Order:</Text>
      <Text style={styles.totalsLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>Tax Amount:</Text>
      <Text style={[styles.totalsLabel, styles.totalsAlignRight]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>Total Amount:</Text>
    </View>
    <View style={styles.totalsRow}>
      <Text style={styles.totalsValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>$ {saleOrderTotal}</Text>
      <Text style={styles.totalsValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>$ {taxAmt}</Text>
      <Text style={[styles.totalsValue, styles.totalsAlignRight]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>$ {totalDeposits}</Text>
    </View>
  
  </View>
));

export default TotalChargesTable;

const styles = StyleSheet.create({
  totalsSection: {
    paddingBottom: 6,
  },
  totalsTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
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
  totalsAlignRight: {
    textAlign: 'right',
  },
  totalsLabel: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
    flex: 1,
  },
  totalsValue: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
    flex: 1,
  },
});
