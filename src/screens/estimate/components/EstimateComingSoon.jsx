import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {theme} from '../../../theme';
import {scale} from '../../../utils/Responsive';
import textStyles from '../details/estimateDetails.styles';

/** "Coming Soon" body for estimate tabs and screens that are not built yet. */
const EstimateComingSoon = () => (
  <View style={styles.container}>
    <Text style={textStyles.secondaryText}>Coming Soon</Text>
  </View>
);

export default React.memo(EstimateComingSoon);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    paddingTop: scale(theme.spacing.xl),
  },
});
