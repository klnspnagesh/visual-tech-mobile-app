import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {theme} from '../../theme';
import {scale} from '../../utils/Responsive';
import {formColors, formTextStyles} from './form.styles';
import CheckboxEmptyIcon from '../../assets/Images/CheckboxEmpty.svg';
import TickIcon from '../../assets/Images/tick_fill.svg';

const BOX_SIZE = theme.iconSize.sm;
const TICK_SIZE = theme.iconSize.xs;

/** Checkbox with a label (Figma "Estimate Info Drop Down Checkbox"). */
const FormCheckbox = ({checked = false, onChange, label, disabled = false, testID}) => (
  <Pressable
    testID={testID}
    accessible={true}
    accessibilityLabel={testID}
    accessibilityRole="checkbox"
    accessibilityState={{checked, disabled}}
    disabled={disabled}
    onPress={() => onChange?.(!checked)}
    style={[styles.row, disabled && styles.disabled]}>
    <View>
      <CheckboxEmptyIcon width={BOX_SIZE} height={BOX_SIZE} />
      {checked ? (
        <View style={styles.tick} pointerEvents="none">
          <TickIcon width={TICK_SIZE} height={TICK_SIZE} />
        </View>
      ) : null}
    </View>
    {label ? <Text style={styles.label}>{label}</Text> : null}
  </Pressable>
);

export default React.memo(FormCheckbox);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: scale(theme.spacing.xs),
  },
  tick: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...formTextStyles.sub,
    flexShrink: 1,
    color: formColors.label,
  },
  disabled: {
    opacity: 0.5,
  },
});
