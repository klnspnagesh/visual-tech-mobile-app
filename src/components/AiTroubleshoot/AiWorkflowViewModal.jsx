// The workflow an AI conversation generated, read-only, opened from the chat.
// It is the conversation's own AI workflow (the server's copy), so it opens
// whether or not it is still on the work order. Steps are shown as the
// technician meets them: the top-level steps in order, and under each answer
// that opens follow-up steps, those steps.
//
// Presentation only - the data comes from getConversationWorkflow.

import React from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import CloseXIcon from '../../assets/Images/CloseX.svg';
import WrenchIcon from '../../assets/Images/WrenchOutline.svg';
import Colors from '../../utils/Colors';
import { theme } from '../../theme';
import { ai_troubleshoot_test_ids } from '../../utils/AutomationTestId';
import { buildTree } from './workflowTree';
import AiWorkflowEditor from './AiWorkflowEditor';
import ModalHeader from '../molecules/ModalHeader';

const ICON_SIZE = 24;

// The view, or the editor in its place (onSaveEdit, for a user who may edit
// it: canEdit).
const AiWorkflowViewModal = ({ visible, onClose, loading, error, workflow, canEdit, onSaveEdit }) => {
  const { top, children } = React.useMemo(() => buildTree(workflow?.steps), [workflow]);
  const [editing, setEditing] = React.useState(false);
  // Closed or reloaded (a save reloads it): back to the view.
  React.useEffect(() => {
    if (!visible || !workflow) setEditing(false);
  }, [visible, workflow]);
  const saveEdit = async edited => {
    const result = await onSaveEdit?.(edited);
    if (result?.ok || result?.saved) setEditing(false);
    return result;
  };

  const renderStep = (step, number, depth, seen) => {
    const id = Number(step?.workflow_step_id);
    // A loop in the data would otherwise render forever.
    if (seen.has(id)) return null;
    const nextSeen = new Set(seen).add(id);
    const options = Array.isArray(step?.options) ? step.options.filter(o => o != null && o !== '') : [];
    const unit = [step?.numeric_type, step?.numeric_unit].filter(Boolean).join(', ');
    const opens = children.get(id);
    return (
      <View
        key={String(step?.workflow_step_id)}
        testID={ai_troubleshoot_test_ids.workflow_view_step(step?.workflow_step_id)}
        accessible={false}
        style={[styles.step, depth > 0 && styles.stepNested]}
      >
        <View style={styles.stepHead}>
          {number != null ? <Text style={styles.stepIndex}>{number}</Text> : null}
          <View style={styles.stepTextWrap}>
            <Text style={styles.stepName}>{step?.step_name || 'Step'}</Text>
            <Text style={styles.stepMeta}>
              {[step?.step_type, unit, step?.form ? 'Form' : null, step?.image_required ? 'Photo required' : null]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        </View>
        {step?.step_question && step.step_question !== step?.step_name ? (
          <Text style={styles.stepBody}>{step.step_question}</Text>
        ) : null}
        {step?.step_instructions ? (
          <Text style={styles.stepInstructions}>{step.step_instructions}</Text>
        ) : null}
        {options.length > 0 ? (
          <View style={styles.optionRow}>
            {options.map((option, i) => (
              <View key={`${option}-${i}`} style={styles.option}>
                <Text style={styles.optionText}>{String(option)}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {opens
          ? [...opens.entries()].map(([answer, kids]) => (
              <View key={`${id}-${answer}`} style={styles.branch}>
                <Text style={styles.branchLabel}>If “{answer}”:</Text>
                {kids.map(kid => renderStep(kid, null, depth + 1, nextSeen))}
              </View>
            ))
          : null}
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={editing ? () => setEditing(false) : onClose}
    >
      <SafeAreaProvider>
        <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
          {editing && workflow ? (
            <AiWorkflowEditor workflow={workflow} onCancel={() => setEditing(false)} onSave={saveEdit} />
          ) : (
          <>
          {/* <View style={styles.header}> */}
            {/* <WrenchIcon width={ICON_SIZE} height={ICON_SIZE} /> */}
            {/* <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}> */}
              {/* {workflow?.name || 'AI workflow'} */}
            {/* </Text> */}
            {/* {canEdit && workflow && !loading ? ( */}
              {/* <Pressable */}
                {/* testID={ai_troubleshoot_test_ids.workflow_edit} */}
                {/* accessible={true} */}
                {/* accessibilityLabel={ai_troubleshoot_test_ids.workflow_edit} */}
                {/* onPress={() => setEditing(true)} */}
                {/* hitSlop={10} */}
              {/* > */}
                {/* <Text style={styles.headerAction}>Edit</Text> */}
              {/* </Pressable> */}
            {/* ) : null} */}
            {/* <Pressable */}
              {/* testID={ai_troubleshoot_test_ids.workflow_view_close} */}
              {/* accessible={true} */}
              {/* accessibilityLabel={ai_troubleshoot_test_ids.workflow_view_close} */}
              {/* onPress={onClose} */}
              {/* hitSlop={10} */}
            {/* > */}
              {/* <CloseXIcon width={ICON_SIZE} height={ICON_SIZE} /> */}
              {/* <CloseXIcon width={ICON_SIZE} height={ICON_SIZE} color={Colors.modalHeaderText} /> */}
            {/* </Pressable> */}
          {/* </View> */}
          <ModalHeader
            style={styles.headerBar}
            left={<WrenchIcon width={ICON_SIZE} height={ICON_SIZE} />}
            title={
              <Text
                style={[styles.title, styles.headerBarText]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.5}>
                {workflow?.name || 'AI workflow'}
              </Text>
            }
            right={
              canEdit && workflow && !loading ? (
                <Pressable
                  testID={ai_troubleshoot_test_ids.workflow_edit}
                  accessible={true}
                  accessibilityLabel={ai_troubleshoot_test_ids.workflow_edit}
                  onPress={() => setEditing(true)}
                  hitSlop={10}>
                  <Text style={[styles.headerAction, styles.headerBarText]}>Edit</Text>
                </Pressable>
              ) : null
            }
            onClose={onClose}
            closeTestID={ai_troubleshoot_test_ids.workflow_view_close}
            closeIcon={
              <CloseXIcon width={ICON_SIZE} height={ICON_SIZE} color={Colors.modalHeaderText} />
            }
          />
          <ScrollView contentContainerStyle={styles.body}>
            {loading ? (
              <View style={styles.busy}>
                <ActivityIndicator size="small" color={Colors.blue7} />
                <Text style={styles.hint}>Loading the workflow…</Text>
              </View>
            ) : error ? (
              <Text style={styles.error}>{error}</Text>
            ) : (
              <>
                <Text style={styles.hint}>
                  {workflow?.on_work_order
                    ? canEdit
                      ? 'This workflow is on the work order; work it from the Workflows tab, or tap Edit to change it.'
                      : 'Read only. This workflow is on the work order; work it from the Workflows tab.'
                    : 'Read only. This workflow is not on the work order.'}
                </Text>
                {top.length === 0 ? (
                  <Text style={styles.hint}>This workflow has no steps.</Text>
                ) : (
                  top.map((step, i) => renderStep(step, i + 1, 0, new Set()))
                )}
              </>
            )}
          </ScrollView>
          </>
          )}
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
};

export default AiWorkflowViewModal;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.TXTINPT,
    // backgroundColor: Colors.modalHeaderBg,
  },
  title: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    fontSize: theme.fontSize.lg,
    color: Colors.black,
    // color: Colors.modalHeaderText,
    fontFamily: theme.fontFamily.black,
  },
  headerAction: {
    fontSize: theme.fontSize.md,
    color: Colors.blue7,
    // color: Colors.modalHeaderText,
    fontFamily: theme.fontFamily.medium,
  },
  // ModalHeader overrides: keep the old bar's padding, no gap above the body.
  headerBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 0,
  },
  headerBarText: {
    color: Colors.modalHeaderText,
  },
  body: {
    padding: 16,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  busy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hint: {
    flexShrink: 1,
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
    marginBottom: 12,
  },
  error: {
    fontSize: theme.fontSize.sm,
    color: Colors.inred,
    fontFamily: theme.fontFamily.regular,
  },
  step: {
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    backgroundColor: Colors.white,
  },
  stepNested: {
    marginTop: 6,
    marginBottom: 0,
  },
  stepHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  stepIndex: {
    minWidth: 20,
    fontSize: theme.fontSize.sm,
    color: Colors.blue7,
    fontFamily: theme.fontFamily.black,
  },
  stepTextWrap: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  stepName: {
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.medium,
  },
  stepMeta: {
    fontSize: theme.fontSize.xs,
    color: Colors.gray3,
    fontFamily: theme.fontFamily.regular,
  },
  stepBody: {
    marginTop: 4,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
  },
  stepInstructions: {
    marginTop: 4,
    fontSize: theme.fontSize.xs,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  option: {
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 12,
    paddingVertical: 2,
    paddingHorizontal: 8,
    maxWidth: '100%',
  },
  optionText: {
    fontSize: theme.fontSize.xs,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
  },
  branch: {
    marginTop: 8,
    paddingLeft: 10,
    borderLeftWidth: 2,
    borderLeftColor: Colors.TXTINPT,
  },
  branchLabel: {
    fontSize: theme.fontSize.xs,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.medium,
  },
});
