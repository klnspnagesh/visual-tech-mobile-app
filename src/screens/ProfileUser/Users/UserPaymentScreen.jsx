import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Colors from '../../../utils/Colors';
import { FontsFamily, FontsValues } from '../../../utils/Values';

const UserPaymentScreen = () => (
  <View style={styles.comingSoon}>
    <Text style={styles.comingSoonText}>Payment is coming soon</Text>
  </View>
);

export default UserPaymentScreen;

const styles = StyleSheet.create({
  comingSoon: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  comingSoonText: {
    fontSize: FontsValues.MEDIUM,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.gray5,
    textAlign: 'center',
  },
});
