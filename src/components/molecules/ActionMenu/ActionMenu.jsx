import React, {useCallback, useMemo} from 'react';
import {Pressable, ScrollView, Text, View} from 'react-native';
import AnchoredPopover, {useAnchor} from '../AnchoredPopover';
import ActionMenuItem from './ActionMenuItem';
import styles from './ActionMenu.styles';

export const ACTION_MENU_ENTRY = {
  HEADER: 'header',
  DIVIDER: 'divider',
};

/**
 * Reusable anchored dropdown menu.
 *
 * Wrap any trigger (icon, button, text) as `children`. Tapping it opens a
 * popover of `items` positioned under the trigger, aligned to its right
 * (default) or left edge. Tapping outside or selecting an item closes it.
 *
 * items: [{ key, label, Icon, onPress, visible?, disabled?, selected?, testID?, keepOpen?, loading? }]
 *   visible: false  -> item is not rendered (e.g. role has no access)
 *   disabled: true  -> item is shown greyed out and cannot be pressed
 *   keepOpen: true  -> the menu stays open until onPress (or the promise it
 *                      returns) finishes, then closes
 *   loading: true   -> a spinner replaces the item's icon
 *   selected        -> any item having it turns on a tick column (single /
 *                      multi choice menus); true shows the tick
 * Non-pressable entries:
 *   { key, type: 'header', label }  small section title (e.g. "SHOW AS")
 *   { key, type: 'divider' }        separator line
 *
 * When no pressable item is visible the trigger is not rendered either,
 * unless `hideWhenEmpty` is false.
 *
 * directWhenSingle: with exactly one pressable (enabled) item visible, tapping the
 *                   trigger runs that item instead of opening a one-item menu.
 *
 * openTriggerStyle: added to the trigger while the menu is open (e.g. a grey
 *                   circle behind the icon)
 * itemLabelStyle:   overrides the item text (menus whose design uses Sub
 *                   regular instead of the default bold)
 * itemStyle:        overrides each item row (padding / icon gap)
 * itemLabelNumberOfLines: 1 truncates item labels (default); 0 wraps them in full
 * panelStyle:       extra style for the popover panel (e.g. minWidth)
 * liftTrigger:      redraws the trigger above the dimmed backdrop while open,
 *                   so it keeps its normal (undimmed) look
 */
const ActionMenu = ({
  items = [],
  children,
  align = 'right',
  disabled = false,
  hideWhenEmpty = true,
  directWhenSingle = false,
  triggerStyle,
  openTriggerStyle,
  itemLabelStyle,
  itemStyle,
  itemLabelNumberOfLines = 1,
  panelStyle,
  liftTrigger = false,
  triggerTestID,
  hitSlop,
}) => {
  const visibleItems = useMemo(
    () => items.filter(item => item.visible !== false),
    [items],
  );
  const hasActions = visibleItems.some(item => !item.type);
  const showsSelection = visibleItems.some(item => item.selected !== undefined);
  const {anchorRef, anchor, isOpen, open, close} = useAnchor();

  const handleSelect = useCallback(
    item => {
      if (item.keepOpen) {
        Promise.resolve(item.onPress?.()).finally(close);
        return;
      }
      close();
      item.onPress?.();
    },
    [close],
  );

  if (hideWhenEmpty && !hasActions) {
    return null;
  }

  // directWhenSingle: one pressable option -> the trigger runs it, no menu
  const actionItems = visibleItems.filter(item => !item.type);
  const directItem =
    directWhenSingle && actionItems.length === 1 && !actionItems[0].disabled ? actionItems[0] : null;
  if (directItem) {
    return (
      <Pressable
        style={triggerStyle}
        testID={triggerTestID}
        accessible={true}
        accessibilityLabel={triggerTestID}
        hitSlop={hitSlop}
        disabled={disabled}
        onPress={() => directItem.onPress?.()}>
        {children}
      </Pressable>
    );
  }

  return (
    <>
      <Pressable
        ref={anchorRef}
        style={[triggerStyle, isOpen && openTriggerStyle]}
        testID={triggerTestID}
        accessible={true}
        accessibilityLabel={triggerTestID}
        hitSlop={hitSlop}
        disabled={disabled || !hasActions}
        onPress={open}>
        {children}
      </Pressable>

      <AnchoredPopover
        testID={triggerTestID}
        anchor={anchor}
        onClose={close}
        align={align}
        style={panelStyle}
        anchorContent={
          liftTrigger ? (
            <Pressable style={[triggerStyle, openTriggerStyle]} hitSlop={hitSlop} onPress={close}>
              {children}
            </Pressable>
          ) : undefined
        }>
        {/* Scrolls once large text makes the menu taller than the room left. */}
        <ScrollView alwaysBounceVertical={false} keyboardShouldPersistTaps="handled">
          {visibleItems.map(item => {
            if (item.type === ACTION_MENU_ENTRY.DIVIDER) {
              return <View key={item.key} style={styles.divider} />;
            }
            if (item.type === ACTION_MENU_ENTRY.HEADER) {
              return (
                <Text key={item.key} style={styles.header}>
                  {item.label}
                </Text>
              );
            }
            return (
              <ActionMenuItem
                key={item.key}
                label={item.label}
                Icon={item.Icon}
                reserveIconSpace={item.reserveIconSpace}
                selected={showsSelection ? Boolean(item.selected) : undefined}
                labelStyle={itemLabelStyle}
                labelNumberOfLines={itemLabelNumberOfLines}
                style={itemStyle}
                disabled={item.disabled}
                loading={item.loading}
                testID={item.testID}
                onPress={() => handleSelect(item)}
              />
            );
          })}
        </ScrollView>
      </AnchoredPopover>
    </>
  );
};

export default ActionMenu;
