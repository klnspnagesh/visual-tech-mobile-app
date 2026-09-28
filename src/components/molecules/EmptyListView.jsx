import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../theme';
import Colors from '../../utils/Colors';

// `fontSize` is accepted (and ignored) for backwards compatibility with call
// sites still threading the useFontSize() step through — that value is a
// scale step (e.g. 0), not a pixel size, and RN's <Text> already auto-scales
// globally (see src/theme/installScaling.js), so applying it here directly
// would set a literal `fontSize: 0` and crash the native text layout.
const EmptyListView = ({ message, subtitle, style, testID }) => {
  return (
    <View style={[styles.container, style]} testID={testID}>
      <Text style={styles.text}>{message}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
};

export default React.memo(EmptyListView);

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  text: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.base,
    color: Colors.gray3,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray3,
    textAlign: 'center',
    marginTop: 4,
  },
});
