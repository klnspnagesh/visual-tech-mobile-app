// A change the AI proposed, inside its message: what it would do, and Approve
// / Reject while it waits on the technician. Nothing is changed until Approve.
// The outcome stays on the card afterwards.

import React from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import Colors from '../../utils/Colors';
import { theme } from '../../theme';
import { ai_troubleshoot_test_ids } from '../../utils/AutomationTestId';
import { AiActionStatus } from './useAiToolLoop';
import { useRenamedText } from '../../Hooks/usePageNames';

const STATUS_TEXT = {
  [AiActionStatus.DONE]: 'Saved',
  [AiActionStatus.REJECTED]: 'Rejected',
  [AiActionStatus.EXPIRED]: 'Not decided',
};

const AiActionCard = ({ action, onDecide, disabled }) => {
  const id = action.tool_call_id;
  const pending = action.status === AiActionStatus.PENDING;
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();
  const statusText =
    action.status === AiActionStatus.FAILED
      ? action.error || 'Could not be saved'
      : STATUS_TEXT[action.status];

  return (
    <View
      testID={ai_troubleshoot_test_ids.action_card(id)}
      style={styles.card}
    >
      <Text style={styles.title}>{rt(action.title || action.name)}</Text>
      {(action.lines || []).map((line, index) => (
        <Text key={String(index)} style={styles.line} selectable>
          {line}
        </Text>
      ))}
      {pending && onDecide ? (
        <View style={styles.buttons}>
          <Pressable
            testID={ai_troubleshoot_test_ids.action_reject(id)}
            accessible={true}
            accessibilityLabel={ai_troubleshoot_test_ids.action_reject(id)}
            onPress={() => onDecide(action, false)}
            disabled={disabled}
            style={[styles.button, styles.reject, disabled && styles.off]}
          >
            <Text style={styles.rejectText}>Reject</Text>
          </Pressable>
          <Pressable
            testID={ai_troubleshoot_test_ids.action_approve(id)}
            accessible={true}
            accessibilityLabel={ai_troubleshoot_test_ids.action_approve(id)}
            onPress={() => onDecide(action, true)}
            disabled={disabled}
            style={[styles.button, styles.approve, disabled && styles.off]}
          >
            <Text style={styles.approveText}>Approve</Text>
          </Pressable>
        </View>
      ) : action.status === AiActionStatus.RUNNING ? (
        <ActivityIndicator size="small" color={Colors.blue7} style={styles.running} />
      ) : statusText ? (
        <Text
          testID={ai_troubleshoot_test_ids.action_status(id)}
          accessible={true}
          accessibilityLabel={ai_troubleshoot_test_ids.action_status(id)}
          style={[styles.status, action.status === AiActionStatus.FAILED && styles.statusFailed]}
        >
          {statusText}
        </Text>
      ) : null}
    </View>
  );
};

export default AiActionCard;

const styles = StyleSheet.create({
  card: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: Colors.blue7,
    borderRadius: 8,
    padding: 10,
    backgroundColor: Colors.white,
  },
  title: {
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.bold,
    marginBottom: 4,
  },
  line: {
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
  },
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 10,
  },
  button: {
    borderRadius: 14,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Colors.blue7,
  },
  approve: {
    backgroundColor: Colors.blue7,
  },
  reject: {
    backgroundColor: Colors.white,
  },
  approveText: {
    fontSize: theme.fontSize.sm,
    color: Colors.white,
    fontFamily: theme.fontFamily.medium,
  },
  rejectText: {
    fontSize: theme.fontSize.sm,
    color: Colors.blue7,
    fontFamily: theme.fontFamily.medium,
  },
  off: {
    opacity: 0.5,
  },
  running: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  status: {
    marginTop: 8,
    fontSize: theme.fontSize.xs,
    color: Colors.gray10,
    fontFamily: theme.fontFamily.medium,
  },
  statusFailed: {
    color: Colors.inred,
  },
});
