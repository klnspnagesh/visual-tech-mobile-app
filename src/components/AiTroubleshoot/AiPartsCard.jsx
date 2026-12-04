// The parts the AI picked for the work order, for the technician to confirm:
// each with why, what backs it (history, catalog match) and stock, ticked on
// unless it is serial-tracked (those are added from the Parts screen, where
// serials are picked). Nothing is added until "Add parts".

import React from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import Colors from '../../utils/Colors';
import { theme } from '../../theme';
import { ai_troubleshoot_test_ids } from '../../utils/AutomationTestId';
import { renameText, useRenamedText } from '../../Hooks/usePageNames';

const MAX_QUANTITY = 20;

const stockText = part => {
  if (part.serialized) return renameText('Serial-tracked: add it from the Parts screen to pick serials.');
  if (!part.inCatalog) return 'Not in your synced catalog.';
  if (part.onHand == null) return `Warehouse ${part.whscode}`;
  const short = Number(part.quantity) > part.onHand ? ' (not enough)' : '';
  return `${part.onHand} in stock at ${part.whscode}${short}`;
};

const AiPartsCard = ({ suggestion, onChange, onAdd, onDismiss, disabled }) => {
  const { status, parts = [], note, error, result } = suggestion;
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();
  const saving = status === 'saving';
  const locked = disabled || saving || status === 'saved';
  const picked = parts.filter(p => p.selected && !p.serialized);

  if (status === 'loading') {
    return (
      <View testID={ai_troubleshoot_test_ids.parts_card} accessible={false} style={styles.card}>
        <View style={styles.row}>
          <ActivityIndicator size="small" color={Colors.blue7} />
          <Text style={[styles.muted, styles.rowText]}>{rt('Finding the right parts…')}</Text>
        </View>
      </View>
    );
  }

  return (
    <View testID={ai_troubleshoot_test_ids.parts_card} accessible={false} style={styles.card}>
      <Text style={styles.title}>
        {rt(parts.length ? 'Parts for this work order' : 'No parts to suggest')}
      </Text>
      {note ? <Text style={styles.muted}>{note}</Text> : null}
      {parts.map(part => (
        <View
          key={part.part_number}
          testID={ai_troubleshoot_test_ids.parts_item(part.part_number)}
          accessible={false}
          style={styles.item}
        >
          <Pressable
            testID={ai_troubleshoot_test_ids.parts_item_toggle(part.part_number)}
            accessible={true}
            accessibilityLabel={ai_troubleshoot_test_ids.parts_item_toggle(part.part_number)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: !!part.selected, disabled: locked || part.serialized }}
            onPress={() => onChange(part.part_number, { selected: !part.selected })}
            disabled={locked || part.serialized}
            hitSlop={6}
            style={[styles.check, part.selected && styles.checkOn, part.serialized && styles.off]}
          >
            {part.selected ? <Text style={styles.checkMark}>✓</Text> : null}
          </Pressable>
          <View style={styles.itemBody}>
            <Text style={styles.partName} numberOfLines={2}>
              {part.part_number}
              {part.description ? ` · ${part.description}` : ''}
            </Text>
            {part.reason ? <Text style={styles.line}>{part.reason}</Text> : null}
            {part.evidence ? <Text style={styles.muted}>{part.evidence}</Text> : null}
            <Text style={[styles.muted, part.serialized && styles.warn]}>{stockText(part)}</Text>
          </View>
          {!part.serialized ? (
            <View style={styles.qty}>
              <Pressable
                testID={ai_troubleshoot_test_ids.parts_item_minus(part.part_number)}
                accessible={true}
                accessibilityLabel={ai_troubleshoot_test_ids.parts_item_minus(part.part_number)}
                onPress={() => onChange(part.part_number, { quantity: Math.max(1, Number(part.quantity) - 1) })}
                disabled={locked || Number(part.quantity) <= 1}
                hitSlop={6}
                style={[styles.qtyBtn, (locked || Number(part.quantity) <= 1) && styles.off]}
              >
                <Text style={styles.qtyBtnText}>−</Text>
              </Pressable>
              <Text
                testID={ai_troubleshoot_test_ids.parts_item_quantity(part.part_number)}
                accessible={true}
                accessibilityLabel={ai_troubleshoot_test_ids.parts_item_quantity(part.part_number)}
                style={styles.qtyText}
              >
                {part.quantity}
              </Text>
              <Pressable
                testID={ai_troubleshoot_test_ids.parts_item_plus(part.part_number)}
                accessible={true}
                accessibilityLabel={ai_troubleshoot_test_ids.parts_item_plus(part.part_number)}
                onPress={() => onChange(part.part_number, { quantity: Math.min(MAX_QUANTITY, Number(part.quantity) + 1) })}
                disabled={locked || Number(part.quantity) >= MAX_QUANTITY}
                hitSlop={6}
                style={[styles.qtyBtn, (locked || Number(part.quantity) >= MAX_QUANTITY) && styles.off]}
              >
                <Text style={styles.qtyBtnText}>+</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ))}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {status === 'saved' ? (
        <Text
          testID={ai_troubleshoot_test_ids.parts_status}
          accessible={true}
          accessibilityLabel={ai_troubleshoot_test_ids.parts_status}
          style={styles.status}
        >
          {rt(`Added ${result?.count} part${result?.count === 1 ? '' : 's'} to the work order` +
            (result?.offline ? '. They will sync when you are back online.' : '.'))}
        </Text>
      ) : (
        <View style={styles.buttons}>
          <Pressable
            testID={ai_troubleshoot_test_ids.parts_dismiss}
            accessible={true}
            accessibilityLabel={ai_troubleshoot_test_ids.parts_dismiss}
            onPress={onDismiss}
            disabled={saving}
            style={[styles.button, styles.secondary, saving && styles.off]}
          >
            <Text style={styles.secondaryText}>Not now</Text>
          </Pressable>
          {parts.length ? (
            <Pressable
              testID={ai_troubleshoot_test_ids.parts_add}
              accessible={true}
              accessibilityLabel={ai_troubleshoot_test_ids.parts_add}
              onPress={onAdd}
              disabled={locked || picked.length === 0}
              style={[styles.button, styles.primary, (locked || picked.length === 0) && styles.off]}
            >
              {saving ? (
                <ActivityIndicator size="small" color={Colors.white} />
              ) : (
                <Text style={styles.primaryText}>
                  {rt(`Add ${picked.length} part${picked.length === 1 ? '' : 's'}`)}
                </Text>
              )}
            </Pressable>
          ) : null}
        </View>
      )}
    </View>
  );
};

export default AiPartsCard;

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: Colors.blue7,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    gap: 8,
    backgroundColor: Colors.white,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowText: {
    flexShrink: 1,
  },
  title: {
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.bold,
  },
  // At large text the quantity buttons drop below the part rather than
  // squeezing its name to a sliver (itemBody's minWidth).
  item: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.TXTINPT,
  },
  itemBody: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 120,
    gap: 2,
  },
  // min, not fixed: the tick and the -/+ are Text glyphs and grow with the
  // text size.
  check: {
    minWidth: 22,
    minHeight: 22,
    flexShrink: 0,
    marginTop: 1,
    borderWidth: 1,
    borderColor: Colors.blue7,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: {
    backgroundColor: Colors.blue7,
  },
  checkMark: {
    fontSize: theme.fontSize.sm,
    color: Colors.white,
    fontFamily: theme.fontFamily.bold,
  },
  partName: {
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.medium,
  },
  line: {
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
  },
  muted: {
    fontSize: theme.fontSize.xs,
    color: Colors.gray10,
    fontFamily: theme.fontFamily.regular,
  },
  warn: {
    color: Colors.inred,
  },
  qty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  qtyBtn: {
    minWidth: 28,
    minHeight: 28,
    borderWidth: 1,
    borderColor: Colors.blue7,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    fontSize: theme.fontSize.md,
    color: Colors.blue7,
    fontFamily: theme.fontFamily.medium,
  },
  qtyText: {
    minWidth: 20,
    textAlign: 'center',
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.medium,
  },
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 8,
  },
  button: {
    borderRadius: 14,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Colors.blue7,
    minHeight: 32,
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: Colors.blue7,
  },
  secondary: {
    backgroundColor: Colors.white,
  },
  primaryText: {
    fontSize: theme.fontSize.sm,
    color: Colors.white,
    fontFamily: theme.fontFamily.medium,
  },
  secondaryText: {
    fontSize: theme.fontSize.sm,
    color: Colors.blue7,
    fontFamily: theme.fontFamily.medium,
  },
  off: {
    opacity: 0.5,
  },
  status: {
    fontSize: theme.fontSize.xs,
    color: Colors.gray10,
    fontFamily: theme.fontFamily.medium,
  },
  error: {
    fontSize: theme.fontSize.sm,
    color: Colors.inred,
    fontFamily: theme.fontFamily.regular,
  },
});
