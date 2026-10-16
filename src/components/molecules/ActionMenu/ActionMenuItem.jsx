import React from 'react';
import {Pressable, Text, View} from 'react-native';
import {theme} from '../../../theme';
import styles from './ActionMenu.styles';
import TickIcon from '../../../assets/Images/tick_fill.svg';

/**
 * selected:          undefined = no tick column; true / false = tick shown / blank
 * reserveIconSpace:  keeps the icon slot when Icon is missing, so labels line up
 */
const ActionMenuItem = ({
  label,
  Icon,
  onPress,
  selected,
  labelStyle,
  style,
  reserveIconSpace = false,
  disabled = false,
  testID,
}) => (
  <Pressable
    testID={testID}
    accessible={true}
    accessibilityLabel={testID}
    accessibilityRole="menuitem"
    accessibilityState={selected === undefined ? {disabled} : {disabled, selected}}
    disabled={disabled}
    onPress={onPress}
    style={({pressed}) => [
      styles.item,
      style,
      pressed && styles.itemPressed,
      disabled && styles.itemDisabled,
    ]}>
    {selected !== undefined ? (
      <View style={styles.iconSlot}>
        {selected ? <TickIcon width={theme.iconSize.base} height={theme.iconSize.base} /> : null}
      </View>
    ) : null}
    {Icon ? (
      <Icon width={theme.iconSize.base} height={theme.iconSize.base} />
    ) : reserveIconSpace ? (
      <View style={styles.iconSlot} />
    ) : null}
    <Text style={[styles.itemLabel, labelStyle]} numberOfLines={1}>
      {label}
    </Text>
  </Pressable>
);

export default React.memo(ActionMenuItem);
