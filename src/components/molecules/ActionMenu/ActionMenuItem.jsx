import React from 'react';
import {ActivityIndicator, Pressable, Text, View} from 'react-native';
import {theme} from '../../../theme';
import Colors from '../../../utils/Colors';
import {scaleIconBox} from '../../../utils/Values';
import {useFontSize} from '../../FontSizeContext';
import styles from './ActionMenu.styles';
import TickIcon from '../../../assets/Images/tick_fill.svg';

/**
 * selected:          undefined = no tick column; true / false = tick shown / blank
 * reserveIconSpace:  keeps the icon slot when Icon is missing, so labels line up
 * labelNumberOfLines: 1 truncates the label (default); 0 wraps it so the full text shows
 */
const ActionMenuItem = ({
  label,
  Icon,
  onPress,
  selected,
  labelStyle,
  style,
  reserveIconSpace = false,
  labelNumberOfLines = 1,
  disabled = false,
  loading = false,
  testID,
}) => {
  // Re-render on the icon-size setting so the slot keeps up with the icons.
  useFontSize();
  const slotSize = scaleIconBox(theme.iconSize.base);
  const iconSlotStyle = [styles.iconSlot, {width: slotSize, height: slotSize}];

  return (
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
        <View style={iconSlotStyle}>
          {selected ? <TickIcon width={theme.iconSize.base} height={theme.iconSize.base} /> : null}
        </View>
      ) : null}
      {loading ? (
        <View style={iconSlotStyle}>
          <ActivityIndicator size="small" color={Colors.blue7} />
        </View>
      ) : Icon ? (
        <Icon width={theme.iconSize.base} height={theme.iconSize.base} />
      ) : reserveIconSpace ? (
        <View style={iconSlotStyle} />
      ) : null}
      <Text style={[styles.itemLabel, labelStyle]} numberOfLines={labelNumberOfLines}>
        {label}
      </Text>
    </Pressable>
  );
};

export default React.memo(ActionMenuItem);
