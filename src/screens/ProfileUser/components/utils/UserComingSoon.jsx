import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';

// "<feature> is coming soon" placeholder for profile tabs that aren't built yet
// (same look as the Payment tab).
const UserComingSoon = ({ feature }) => (
  <View style={styles.comingSoon}>
    <Text style={styles.comingSoonText}>{feature} is coming soon</Text>
  </View>
);

export default UserComingSoon;

const styles = StyleSheet.create({
  comingSoon: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  comingSoonText: {
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.medium,
    color: Colors.gray5,
    textAlign: 'center',
  },
});
