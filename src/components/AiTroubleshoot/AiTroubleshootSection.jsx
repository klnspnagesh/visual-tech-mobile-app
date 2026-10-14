// AI troubleshooting, as a collapsing section rather than an overlay, so it
// behaves like every other section on a detail page: it collapses with the
// rest, scrolls with the page, and never covers what the tech is reading.
//
// Presentation only - all state and service calls live in useAiTroubleshoot.
//
// Steps are reordered with up/down buttons, not drag. A detail page is a
// ScrollView, and a draggable list inside one is a nested VirtualizedList:
// React Native warns about it and the drag gesture fights the page scroll.

import React from 'react';
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  TextInput,
  Image,
  StyleSheet,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import WrenchOutlineIcon from '../../assets/Images/WrenchOutline.svg';
import MoleculeIcon from '../../assets/Images/Molecule.svg';
import AttachContentIcon from '../../assets/Images/AttachContent.svg';
import CameraIcon from '../../assets/Images/Camera.svg';
import AddIcon from '../../assets/Images/AddIcon.svg';
import CloseRoundIcon from '../../assets/Images/CloseRound.svg';
import CloseXIcon from '../../assets/Images/CloseX.svg';
import CheckRingIcon from '../../assets/Images/CheckRing.svg';
import SaveWorkflowIcon from '../../assets/Images/WorkFlowWrench.svg';
import ArrowUpIcon from '../../assets/Images/ArrowUp.svg';
import ArrowDownIcon from '../../assets/Images/ArrowDown.svg';
import RefreshIcon from '../../assets/Images/Refresh.svg';
import Colors from '../../utils/Colors';
import { theme } from '../../theme';
import DynamicButton from '../DynamicButton';
import { ai_troubleshoot_test_ids } from '../../utils/AutomationTestId';
import { AiStages } from './useAiTroubleshoot';

const ICON_SIZE = 24;
const BTN_ICON_SIZE = 18;

const confidenceLabel = confidence => {
  if (typeof confidence !== 'number') return '';
  if (confidence >= 0.75) return 'High';
  if (confidence >= 0.4) return 'Medium';
  return 'Low';
};

const AiTroubleshootSection = ({ controller, collapsed, onToggle }) => {
  const {
    stage,
    error,
    equipment,
    equipmentList,
    setEquipment,
    photo,
    technicianNote,
    summary,
    fieldNotes,
    causes,
    selectedCause,
    workflowLabel,
    steps,
    missingStepIds,
    setTechnicianNote,
    pickPhoto,
    clearPhoto,
    runDiagnosis,
    chooseCause,
    backToCauses,
    removeStep,
    moveStep,
    commit,
    reset,
    savedTemplate,
    saveAsWorkflow,
  } = controller;

  const busy =
    stage === AiStages.DIAGNOSING ||
    stage === AiStages.COMPOSING ||
    stage === AiStages.COMMITTING ||
    stage === AiStages.SAVING_TEMPLATE;

  const busyLabel =
    stage === AiStages.DIAGNOSING
      ? 'Reading the work order…'
      : stage === AiStages.COMPOSING
      ? 'Building a workflow…'
      : stage === AiStages.SAVING_TEMPLATE
      ? 'Saving it as a workflow…'
      : 'Adding it to this work order…';

  const renderIntro = () => (
    <View>
      <Text style={styles.lead}>
        The problem description and the work order fields that matter for this
        equipment are read automatically. Add a photo or a note only if there is
        something the record does not already say.
      </Text>

      {equipmentList?.length > 1 && (
        <View style={styles.equipPicker}>
          <Text style={styles.sectionLabel}>Which equipment?</Text>
          {equipmentList.map(option => {
            const selected =
              Number(option?.equipment_id) === Number(equipment?.equipment_id);
            return (
              <Pressable
                key={option?.equipment_id}
                onPress={() => setEquipment(option)}
                style={[styles.equipOption, selected && styles.equipOptionOn]}
              >
                <View
                  style={[styles.radio, selected && styles.radioOn]}
                >
                  {selected ? <View style={styles.radioDot} /> : null}
                </View>
                <View style={styles.equipTextWrap}>
                  <Text style={styles.equipName}>
                    {option?.equipment_type || option?.name || 'Equipment'}
                  </Text>
                  {option?.model_number ? (
                    <Text style={styles.equipMeta}>{option.model_number}</Text>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      <Text style={styles.sectionLabel}>Anything to add? (optional)</Text>
      <TextInput
        style={styles.noteInput}
        value={technicianNote}
        onChangeText={setTechnicianNote}
        placeholder="What you are seeing or hearing on site"
        placeholderTextColor={Colors.gray3}
        multiline
      />

      {photo ? (
        <View style={styles.photoRow}>
          <Image source={{ uri: photo.uri }} style={styles.photoThumb} />
          <Pressable
            testID={ai_troubleshoot_test_ids.remove_photo}
            accessible={true}
            accessibilityLabel={ai_troubleshoot_test_ids.remove_photo}
            onPress={clearPhoto}
            hitSlop={10}
            style={styles.photoRemove}
          >
            <CloseXIcon width={BTN_ICON_SIZE} height={BTN_ICON_SIZE} />
            <Text style={styles.photoRemoveText}>Remove photo</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.buttonRow}>
          <DynamicButton
            testID={ai_troubleshoot_test_ids.take_photo}
            title="Take photo"
            Icon={CameraIcon}
            btnSizeValue={BTN_ICON_SIZE}
            onPress={() => pickPhoto(true)}
            style={styles.secondaryBtn}
            titleStyle={styles.secondaryBtnText}
          />
          <DynamicButton
            testID={ai_troubleshoot_test_ids.attach_photo}
            title="Attach"
            Icon={AttachContentIcon}
            btnSizeValue={BTN_ICON_SIZE}
            onPress={() => pickPhoto(false)}
            style={styles.secondaryBtn}
            titleStyle={styles.secondaryBtnText}
          />
        </View>
      )}

      <DynamicButton
        testID={ai_troubleshoot_test_ids.diagnose}
        title="Diagnose problem"
        Icon={MoleculeIcon}
        btnSizeValue={BTN_ICON_SIZE}
        onPress={runDiagnosis}
        style={styles.primaryBtnFull}
      />
    </View>
  );

  const renderCauses = () => (
    <View>
      {summary ? <Text style={styles.summary}>{summary}</Text> : null}

      {fieldNotes?.length > 0 && (
        <View style={styles.fieldNotes}>
          <Text style={styles.sectionLabel}>What the work order says</Text>
          {fieldNotes.map(note => (
            <View key={note.field} style={styles.fieldNote}>
              <Text style={styles.fieldNoteLabel}>{note.label || note.field}</Text>
              {note.value ? (
                <Text style={styles.fieldNoteValue}>{note.value}</Text>
              ) : null}
              {note.note ? <Text style={styles.fieldNoteText}>{note.note}</Text> : null}
            </View>
          ))}
        </View>
      )}

      <Text style={styles.sectionLabel}>Likely causes</Text>
      {causes.length === 0 ? (
        <Text style={styles.empty}>
          The AI could not narrow this down from what is on the work order.
        </Text>
      ) : (
        causes.map(cause => (
          <Pressable
            key={cause.id ?? cause.title}
            testID={ai_troubleshoot_test_ids.cause(cause.id ?? cause.title)}
            accessible={true}
            accessibilityLabel={ai_troubleshoot_test_ids.cause(cause.id ?? cause.title)}
            style={styles.causeCard}
            onPress={() => chooseCause(cause)}
          >
            <View style={styles.causeHeader}>
              <Text style={styles.causeTitle}>{cause.title}</Text>
              {confidenceLabel(cause.confidence) ? (
                <Text style={styles.causeConfidence}>
                  {confidenceLabel(cause.confidence)}
                </Text>
              ) : null}
            </View>
            {cause.rationale ? (
              <Text style={styles.causeBody}>{cause.rationale}</Text>
            ) : null}
            {cause.checks?.length > 0 && (
              <Text style={styles.causeChecks}>
                Checks: {cause.checks.join(' · ')}
              </Text>
            )}
            <View style={styles.causeActionRow}>
              <WrenchOutlineIcon width={BTN_ICON_SIZE} height={BTN_ICON_SIZE} />
              <Text style={styles.causeAction}>Build a workflow for this</Text>
            </View>
          </Pressable>
        ))
      )}
    </View>
  );

  const renderPreview = () => (
    <View>
      <Text style={styles.sectionLabel}>{workflowLabel}</Text>
      {selectedCause?.title ? (
        <Text style={styles.previewCause}>For: {selectedCause.title}</Text>
      ) : null}
      <Text style={styles.previewHint}>
        Reorder the steps or remove the ones that do not apply.
      </Text>

      {missingStepIds?.length > 0 && (
        <Text style={styles.warning}>
          {missingStepIds.length} suggested step
          {missingStepIds.length === 1 ? '' : 's'} could not be loaded on this
          device and {missingStepIds.length === 1 ? 'is' : 'are'} not included.
        </Text>
      )}

      {steps.length === 0 ? (
        <Text style={styles.empty}>
          No steps left. Go back and pick a different cause.
        </Text>
      ) : (
        steps.map((item, index) => (
          <View key={String(item.workflow_step_id)} style={styles.stepRow}>
            <View style={styles.stepIndexWrap}>
              <Text style={styles.stepIndex}>{index + 1}</Text>
            </View>
            <View style={styles.stepTextWrap}>
              <Text style={styles.stepName}>{item.step_name}</Text>
              {item.step_type ? (
                <Text style={styles.stepType}>{item.step_type}</Text>
              ) : null}
              {item.ai_reason ? (
                <Text style={styles.stepReason}>{item.ai_reason}</Text>
              ) : null}
            </View>
            <View style={styles.stepActions}>
              <Pressable
                testID={ai_troubleshoot_test_ids.step_up(item.workflow_step_id)}
                accessible={true}
                accessibilityLabel={ai_troubleshoot_test_ids.step_up(item.workflow_step_id)}
                onPress={() => moveStep(index, -1)}
                disabled={index === 0}
                hitSlop={8}
                style={[styles.stepIconBtn, index === 0 && styles.stepIconOff]}
              >
                <ArrowUpIcon width={BTN_ICON_SIZE} height={BTN_ICON_SIZE} />
              </Pressable>
              <Pressable
                testID={ai_troubleshoot_test_ids.step_down(item.workflow_step_id)}
                accessible={true}
                accessibilityLabel={ai_troubleshoot_test_ids.step_down(item.workflow_step_id)}
                onPress={() => moveStep(index, 1)}
                disabled={index === steps.length - 1}
                hitSlop={8}
                style={[
                  styles.stepIconBtn,
                  index === steps.length - 1 && styles.stepIconOff,
                ]}
              >
                <ArrowDownIcon width={BTN_ICON_SIZE} height={BTN_ICON_SIZE} />
              </Pressable>
              <Pressable
                testID={ai_troubleshoot_test_ids.step_remove(item.workflow_step_id)}
                accessible={true}
                accessibilityLabel={ai_troubleshoot_test_ids.step_remove(item.workflow_step_id)}
                onPress={() => removeStep(item.workflow_step_id)}
                hitSlop={8}
                style={styles.stepIconBtn}
              >
                <CloseXIcon width={BTN_ICON_SIZE} height={BTN_ICON_SIZE} />
              </Pressable>
            </View>
          </View>
        ))
      )}

      <View style={styles.buttonRow}>
        <DynamicButton
          testID={ai_troubleshoot_test_ids.back}
          title="Back"
          Icon={CloseRoundIcon}
          btnSizeValue={BTN_ICON_SIZE}
          onPress={backToCauses}
          style={styles.secondaryBtn}
          titleStyle={styles.secondaryBtnText}
        />
        <DynamicButton
          testID={ai_troubleshoot_test_ids.commit}
          title="Add to work order"
          Icon={AddIcon}
          btnSizeValue={BTN_ICON_SIZE}
          onPress={commit}
          disabled={steps.length === 0}
          style={styles.primaryBtn}
        />
      </View>

      {/* Saving this as a workflow is a separate decision from putting it on
          this work order: one fixes this unit, the other changes what every
          technician sees in the workflow list. */}
      <DynamicButton
        testID={ai_troubleshoot_test_ids.save_template}
        title="Save as a workflow choice"
        Icon={SaveWorkflowIcon}
        btnSizeValue={BTN_ICON_SIZE}
        onPress={() => saveAsWorkflow()}
        disabled={steps.length === 0}
        style={styles.secondaryBtnFull}
        titleStyle={styles.secondaryBtnText}
      />
    </View>
  );

  const renderTemplateSaved = () => (
    <View>
      <View style={styles.doneWrap}>
        <CheckRingIcon width={ICON_SIZE} height={ICON_SIZE} />
        <Text style={styles.summary}>
          {savedTemplate?.name} was saved as a workflow with{' '}
          {savedTemplate?.step_count} step
          {savedTemplate?.step_count === 1 ? '' : 's'}. It is inactive until
          someone turns it on, so it will not appear for technicians yet.
        </Text>
      </View>

      {savedTemplate?.step_count < savedTemplate?.requested_step_count && (
        <Text style={styles.warning}>
          {savedTemplate.requested_step_count - savedTemplate.step_count} step
          {savedTemplate.requested_step_count - savedTemplate.step_count === 1 ? '' : 's'}{' '}
          could not be copied and {savedTemplate.requested_step_count - savedTemplate.step_count === 1 ? 'is' : 'are'} not in the saved workflow.
        </Text>
      )}

      <DynamicButton
        testID={ai_troubleshoot_test_ids.back}
        title="Back to the checklist"
        Icon={CloseRoundIcon}
        btnSizeValue={BTN_ICON_SIZE}
        onPress={backToCauses}
        style={styles.primaryBtnFull}
      />
    </View>
  );

  const renderDone = () => (
    <View>
      <View style={styles.doneWrap}>
        <CheckRingIcon width={ICON_SIZE} height={ICON_SIZE} />
        <Text style={styles.summary}>
          {workflowLabel} was added to this work order.
        </Text>
      </View>
      <DynamicButton
        testID={ai_troubleshoot_test_ids.reset}
        title="Diagnose another problem"
        Icon={RefreshIcon}
        btnSizeValue={BTN_ICON_SIZE}
        onPress={reset}
        style={styles.primaryBtnFull}
      />
    </View>
  );

  const renderStage = () => {
    if (busy) {
      return (
        <View style={styles.busy}>
          <ActivityIndicator size="large" color={Colors.blue7} />
          <Text style={styles.busyText}>{busyLabel}</Text>
        </View>
      );
    }
    switch (stage) {
      case AiStages.CAUSES:
        return renderCauses();
      case AiStages.PREVIEW:
        return renderPreview();
      case AiStages.TEMPLATE_SAVED:
        return renderTemplateSaved();
      case AiStages.DONE:
        return renderDone();
      default:
        return renderIntro();
    }
  };

  return (
    <Collapse
      key={`ai-troubleshoot-${collapsed}`}
      isExpanded={!collapsed}
      onToggle={onToggle}
    >
      <CollapseHeader>
        <Pressable
          testID={ai_troubleshoot_test_ids.section_toggle}
          accessible={true}
          accessibilityLabel={ai_troubleshoot_test_ids.section_toggle}
          onPress={onToggle}
          style={styles.header}
        >
          <View style={styles.headerIconWrap}>
            <WrenchOutlineIcon width={ICON_SIZE} height={ICON_SIZE} />
          </View>
          <Text style={styles.headerTitle}>AI Troubleshooting</Text>
        </Pressable>
      </CollapseHeader>
      <CollapseBody>
        <View style={styles.body}>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {renderStage()}
        </View>
      </CollapseBody>
    </Collapse>
  );
};

export default React.memo(AiTroubleshootSection);

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  // Matches WoDetailsStyles.mainSub, the wrapper every section header icon sits in.
  headerIconWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 2,
  },
  // Matches WoDetailsStyles.headerTextStyle: Roboto Black at lg on Colors.shadow.
  headerTitle: {
    flex: 1,
    fontSize: theme.fontSize.lg,
    color: Colors.shadow,
    fontFamily: theme.fontFamily.black,
    paddingLeft: 5,
  },
  body: {
    paddingBottom: 12,
  },
  lead: {
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
    marginBottom: 14,
  },
  sectionLabel: {
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.bold,
    marginBottom: 8,
  },
  noteInput: {
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 6,
    minHeight: 72,
    padding: 10,
    textAlignVertical: 'top',
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
  },
  equipPicker: {
    marginBottom: 16,
  },
  equipOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  equipOptionOn: {
    borderColor: Colors.blue7,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Colors.gray3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: {
    borderColor: Colors.blue7,
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.blue7,
  },
  equipTextWrap: {
    flex: 1,
  },
  equipName: {
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.medium,
  },
  equipMeta: {
    fontSize: theme.fontSize.xs,
    color: Colors.gray3,
    fontFamily: theme.fontFamily.regular,
    marginTop: 2,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
  },
  photoThumb: {
    width: 64,
    height: 64,
    borderRadius: 6,
    backgroundColor: Colors.eaeaea,
  },
  photoRemove: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  photoRemoveText: {
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
  },
  summary: {
    flex: 1,
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
    marginBottom: 14,
  },
  fieldNotes: {
    marginBottom: 16,
  },
  fieldNote: {
    borderLeftWidth: 2,
    borderLeftColor: Colors.TXTINPT,
    paddingLeft: 10,
    marginBottom: 10,
  },
  fieldNoteLabel: {
    fontSize: theme.fontSize.xs,
    color: Colors.gray3,
    fontFamily: theme.fontFamily.bold,
    textTransform: 'uppercase',
  },
  fieldNoteValue: {
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
    marginTop: 2,
  },
  fieldNoteText: {
    fontSize: theme.fontSize.sm,
    lineHeight: 19,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
    marginTop: 3,
  },
  causeCard: {
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
  },
  causeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  causeTitle: {
    flex: 1,
    fontSize: theme.fontSize.base,
    color: Colors.black,
    fontFamily: theme.fontFamily.bold,
  },
  causeConfidence: {
    fontSize: theme.fontSize.xs,
    color: Colors.gray3,
    fontFamily: theme.fontFamily.medium,
  },
  causeBody: {
    fontSize: theme.fontSize.sm,
    lineHeight: 19,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
    marginTop: 6,
  },
  causeChecks: {
    fontSize: theme.fontSize.xs,
    color: Colors.gray3,
    fontFamily: theme.fontFamily.regular,
    marginTop: 6,
  },
  causeActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  causeAction: {
    fontSize: theme.fontSize.sm,
    color: Colors.blue7,
    fontFamily: theme.fontFamily.medium,
  },
  previewCause: {
    fontSize: theme.fontSize.sm,
    color: Colors.gray3,
    fontFamily: theme.fontFamily.regular,
    marginBottom: 6,
  },
  previewHint: {
    fontSize: theme.fontSize.xs,
    color: Colors.gray3,
    fontFamily: theme.fontFamily.regular,
    marginBottom: 10,
  },
  // WorkflowLatestStyles.mainBorderView.
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 3,
    marginBottom: 8,
    backgroundColor: Colors.white,
  },
  // The 36px rail every workflow step icon sits in.
  stepIndexWrap: {
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  stepIndex: {
    fontSize: theme.fontSize.base,
    color: Colors.gray10,
    fontFamily: theme.fontFamily.bold,
  },
  stepTextWrap: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 3,
  },
  // WorkflowLatestStyles.StepName.
  stepName: {
    fontSize: theme.fontSize.base,
    color: Colors.black3,
    fontFamily: theme.fontFamily.bold,
  },
  // WorkflowLatestStyles.StepType.
  stepType: {
    fontSize: theme.fontSize.sm,
    color: Colors.gray10,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.regular,
  },
  // WorkflowLatestStyles.descTxt.
  stepReason: {
    fontSize: theme.fontSize.sm,
    lineHeight: 19,
    color: Colors.details,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.regular,
    marginTop: 4,
  },
  stepActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepIconBtn: {
    padding: 2,
  },
  stepIconOff: {
    opacity: 0.3,
  },
  busy: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 12,
  },
  busyText: {
    fontSize: theme.fontSize.sm,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
  },
  doneWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  empty: {
    fontSize: theme.fontSize.sm,
    color: Colors.gray3,
    fontFamily: theme.fontFamily.regular,
  },
  warning: {
    fontSize: theme.fontSize.xs,
    lineHeight: 17,
    color: Colors.inred,
    fontFamily: theme.fontFamily.regular,
    marginBottom: 8,
  },
  error: {
    fontSize: theme.fontSize.sm,
    color: Colors.inred,
    fontFamily: theme.fontFamily.regular,
    paddingBottom: 8,
  },
  primaryBtn: {
    flex: 1,
    borderRadius: 6,
  },
  primaryBtnFull: {
    width: '100%',
    borderRadius: 6,
    marginTop: 14,
  },
  secondaryBtnFull: {
    width: '100%',
    borderRadius: 6,
    marginTop: 10,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
  },
  secondaryBtn: {
    flex: 1,
    borderRadius: 6,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
  },
  secondaryBtnText: {
    color: Colors.black,
  },
});
