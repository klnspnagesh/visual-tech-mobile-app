import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../theme';
import Colors from '../../utils/Colors';
import { useRenamedText } from '../../Hooks/usePageNames';

// `fontSize` is accepted (and ignored) for backwards compatibility with call
// sites still threading the useFontSize() step through — that value is a
// scale step (e.g. 0), not a pixel size, and RN's <Text> already auto-scales
// globally (see src/theme/installScaling.js), so applying it here directly
// would set a literal `fontSize: 0` and crash the native text layout.
// The message and subtitle show the sponsor's page names ("No work orders
// found" -> "No jobs found"), so callers pass the built-in Strings.* text.
const EmptyListView = ({ message, subtitle, style, testID }) => {
  const rt = useRenamedText();
  const shown = text => (typeof text === 'string' ? rt(text) : text);
  return (
    <View style={[styles.container, style]} testID={testID}>
      <Text style={styles.text}>{shown(message)}</Text>
      {subtitle ? <Text style={styles.subtitle}>{shown(subtitle)}</Text> : null}
    </View>
  );
};

export default React.memo(EmptyListView);

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding:4,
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
