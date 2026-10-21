import React from 'react';
import {Pressable, StyleSheet} from 'react-native';
import {theme} from '../../theme';
import PlusIcon from '../../assets/Images/PlusMain.svg';

const HIT_SLOP = {top: 12, bottom: 12, left: 12, right: 12};

/**
 * The "+" at the end of a FormSection header (Figma "plus"). Pass it as
 * FormSection's `rightAccessory`.
 */
const FormSectionAddButton = ({onPress, disabled = false, testID}) => (
  <Pressable
    testID={testID}
    accessible={true}
    accessibilityLabel={testID}
    accessibilityRole="button"
    accessibilityState={{disabled}}
    hitSlop={HIT_SLOP}
    disabled={disabled}
    style={disabled && styles.disabled}
    onPress={onPress}>
    <PlusIcon width={theme.iconSize.base} height={theme.iconSize.base} />
  </Pressable>
);

export default React.memo(FormSectionAddButton);

const styles = StyleSheet.create({
  disabled: {
    opacity: 0.4,
  },
});
