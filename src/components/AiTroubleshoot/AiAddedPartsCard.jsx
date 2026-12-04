// The parts the AI added to the work order in this conversation that are still
// on it, with the quantity the work order has now (see loadAiAddedParts).
// Read only: quantities are changed on the Registry tab.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Colors from '../../utils/Colors';
import { theme } from '../../theme';
import { ai_troubleshoot_test_ids } from '../../utils/AutomationTestId';
import { useRenamedText } from '../../Hooks/usePageNames';

const AiAddedPartsCard = ({ parts }) => {
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();
  return (
  <View
    testID={ai_troubleshoot_test_ids.added_parts_card}
    accessible={false}
    accessibilityLabel={ai_troubleshoot_test_ids.added_parts_card}
    style={styles.card}
  >
    <Text style={styles.title}>{`${rt('Added to the work order')} (${parts.length})`}</Text>
    {parts.map(part => (
      <View
        key={part.part_number}
        testID={ai_troubleshoot_test_ids.added_parts_item(part.part_number)}
        accessible={true}
        accessibilityLabel={ai_troubleshoot_test_ids.added_parts_item(part.part_number)}
        style={styles.item}
      >
        <Text style={styles.partName} numberOfLines={2}>
          {part.part_number}
          {part.description ? ` · ${part.description}` : ''}
        </Text>
        <Text style={styles.qty}>{`×${part.quantity}`}</Text>
        {part.pending ? <Text style={styles.muted}>Waiting to sync</Text> : null}
      </View>
    ))}
  </View>
);
};

export default AiAddedPartsCard;

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    gap: 6,
    backgroundColor: Colors.white,
  },
  title: {
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.bold,
  },
  item: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.TXTINPT,
  },
  partName: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.medium,
  },
  qty: {
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.medium,
  },
  muted: {
    width: '100%',
    fontSize: theme.fontSize.xs,
    color: Colors.gray10,
    fontFamily: theme.fontFamily.regular,
  },
});
