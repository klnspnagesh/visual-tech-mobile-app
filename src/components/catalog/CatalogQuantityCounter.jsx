import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {theme} from '../../theme';
import {moderateScale, scale} from '../../utils/Responsive';
import {scaleIconBox} from '../../utils/Values';
import {useFontSize} from '../FontSizeContext';
import {catalogColors, catalogTextStyles} from './catalog.styles';
import AddRoundIcon from '../../assets/Images/AddRoundWhite.svg';
import TrashIcon from '../../assets/Images/CounterTrash.svg';
import PlusIcon from '../../assets/Images/CounterPlus.svg';

const HIT_SLOP = {top: 8, bottom: 8, left: 8, right: 8};
const ADD_BUTTON_SIZE = 32;
const COUNTER_WIDTH = 84;

/**
 * Figma "Add Counter Mobile": a blue "+" while nothing is picked, then
 * trash / quantity / "+" once the item is in the selection.
 *
 * onAdd:       first pick (quantity 0 -> 1)
 * onIncrement: "+" on the counter
 * onRemove:    trash - drops the item from the selection
 * iconSize:    trash / "+" size (catalogs use 20, proposal lines 24)
 * style:       overrides for the counter box (e.g. width)
 */
const CatalogQuantityCounter = ({
  quantity = 0,
  onAdd,
  onIncrement,
  onRemove,
  showIncrement = true,
  showRemove = true,
  iconSize = theme.iconSize.sm,
  style,
  testID,
}) => {
  // Re-render on the icon-size setting so the "+" circle keeps up with its icon.
  useFontSize();

  if (quantity <= 0) {
    const addSize = scaleIconBox(scale(ADD_BUTTON_SIZE));
    return (
      <Pressable
        testID={testID}
        accessible={true}
        accessibilityLabel={testID}
        accessibilityRole="button"
        hitSlop={HIT_SLOP}
        onPress={onAdd}
        style={[styles.addButton, {width: addSize, height: addSize, borderRadius: addSize / 2}]}>
        <AddRoundIcon width={theme.iconSize.base} height={theme.iconSize.base} />
      </Pressable>
    );
  }

  return (
    <View style={[styles.counter, style]} testID={testID}>
      {showRemove && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={testID ? `${testID}_remove` : undefined}
          hitSlop={HIT_SLOP}
          onPress={onRemove}>
          <TrashIcon width={iconSize} height={iconSize} />
        </Pressable>
      )}
      <Text style={styles.quantity} numberOfLines={1}>
        {quantity}
      </Text>
      {showIncrement && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={testID ? `${testID}_increment` : undefined}
          hitSlop={HIT_SLOP}
          onPress={onIncrement}>
          <PlusIcon width={iconSize} height={iconSize} />
        </Pressable>
      )}
    </View>
  );
};

export default React.memo(CatalogQuantityCounter);

const styles = StyleSheet.create({
  addButton: {
    backgroundColor: catalogColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // minWidth: grows with larger icons / text instead of pushing "+" out.
  counter: {
    minWidth: scale(COUNTER_WIDTH),
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.xxs),
    padding: scale(theme.spacing.xs),
    borderWidth: 1.5,
    borderColor: catalogColors.accent,
    borderRadius: moderateScale(theme.radius.base),
    backgroundColor: catalogColors.surface,
  },
  quantity: {
    ...catalogTextStyles.sectional,
    flexGrow: 1,
    flexShrink: 1,
    textAlign: 'center',
  },
});
