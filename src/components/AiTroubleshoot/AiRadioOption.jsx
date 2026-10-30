// One choice in the assistant's pickers ("Which equipment?", "Which customer?",
// "Which work order?"): a bordered row with a radio, a title and an optional
// line under it.

import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Colors from '../../utils/Colors';
import { theme } from '../../theme';

const AiRadioOption = ({ title, meta, selected = false, onPress, testID, disabled = false }) => (
  <Pressable
    testID={testID}
    accessible={!!testID}
    accessibilityLabel={testID}
    accessibilityState={{ selected, disabled }}
    onPress={onPress}
    disabled={disabled}
    style={[styles.option, selected && styles.optionOn]}
  >
    <View style={[styles.radio, selected && styles.radioOn]}>
      {selected ? <View style={styles.radioDot} /> : null}
    </View>
    <View style={styles.textWrap}>
      <Text style={styles.title}>{title}</Text>
      {meta ? <Text style={styles.meta}>{meta}</Text> : null}
    </View>
  </Pressable>
);

export default AiRadioOption;

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  optionOn: {
    borderColor: Colors.blue7,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Colors.gray3,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioOn: {
    borderColor: Colors.blue7,
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.blue7,
  },
  textWrap: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  title: {
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.medium,
  },
  meta: {
    fontSize: theme.fontSize.xs,
    color: Colors.gray3,
    fontFamily: theme.fontFamily.regular,
    marginTop: 2,
  },
});
