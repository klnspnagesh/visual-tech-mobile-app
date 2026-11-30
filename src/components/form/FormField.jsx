import React, {forwardRef} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {theme} from '../../theme';
import {scale} from '../../utils/Responsive';
import {formColors, formTextStyles} from './form.styles';
import {useRenamedText} from '../../Hooks/usePageNames';

/**
 * Label above any control, with an optional required marker and error text.
 * labelBold switches the label to Figma "Sub Bold".
 * The ref lands on the wrapper so a screen can scroll a failed field into view.
 * The label shows the sponsor's page names; pass renameLabel={false} when it is
 * a server field name, shown as stored.
 */
const FormField = forwardRef(
  ({label, labelBold = false, required = false, error, style, children, renameLabel = true}, ref) => {
  const rt = useRenamedText();
  return (
  <View ref={ref} collapsable={false} style={[styles.field, style]}>
    {label ? (
      <Text style={[styles.label, labelBold && styles.labelBold]}>
        {renameLabel ? rt(label) : label}:
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
    ) : null}
    {children}
    {typeof error === 'string' && error.length > 0 ? (
      <Text style={styles.error}>{error}</Text>
    ) : null}
  </View>
  );
  },
);

export default React.memo(FormField);

const styles = StyleSheet.create({
  field: {
    gap: scale(theme.spacing.xs),
  },
  label: {
    ...formTextStyles.sub,
    color: formColors.label,
  },
  labelBold: {
    fontFamily: theme.fontFamily.bold,
  },
  required: {
    color: formColors.error,
  },
  error: {
    ...formTextStyles.sub,
    fontSize: theme.fontSize.xs,
    lineHeight: 16,
    color: formColors.error,
  },
});
