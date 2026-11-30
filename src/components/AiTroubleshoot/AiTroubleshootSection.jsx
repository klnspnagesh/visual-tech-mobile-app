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
  StyleSheet,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import WrenchOutlineIcon from '../../assets/Images/WrenchOutline.svg';
import MoleculeIcon from '../../assets/Images/Molecule.svg';
import GalleryAddIcon from '../../assets/Images/GalleryAdd.svg';
import GalleryIcon from '../../assets/Images/ImageGallery.svg';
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
import WorkOrderAttachmentPicker from '../molecules/WorkOrderAttachmentPicker';
import WorkFlowAttachments from '../../screens/workflow/WorkFlowAttachments';
import { WorkFlowStyles } from '../../screens/workflow/WorkFlowStyles';
import { WoDetailsStyles } from '../../screens/workorderdetails/WoDetailsStyles';
import { ai_troubleshoot_test_ids } from '../../utils/AutomationTestId';
import { AiStages } from './useAiTroubleshoot';
import AiTroubleshootChatModal, { toPlainText } from './AiTroubleshootChatModal';
import AiRadioOption from './AiRadioOption';
import AiWorkflowViewModal from './AiWorkflowViewModal';
import { useRenamedText } from '../../Hooks/usePageNames';

const ICON_SIZE = 24;
const BTN_ICON_SIZE = 18;

const confidenceLabel = confidence => {
  if (typeof confidence !== 'number') return '';
  if (confidence >= 0.75) return 'High';
  if (confidence >= 0.4) return 'Medium';
  return 'Low';
};

// The workflow step button (ViewFormButtonComponent's "View Form"): a light
// grey pill with the label and a trailing icon. Used for every action here so
// the section reads like the steps it produces.
const StepButton = ({ testID, title, Icon: BtnIcon, onPress, disabled }) => (
  <Pressable
    testID={testID}
    accessible={true}
    accessibilityLabel={testID}
    onPress={onPress}
    disabled={disabled}
    style={styles.stepBtnWrap}
  >
    <View style={[styles.stepBtn, disabled && styles.stepBtnOff]}>
      <Text style={styles.stepBtnText}>{title}</Text>
      {BtnIcon ? (
        <BtnIcon
          width={theme.iconSize.sm}
          height={theme.iconSize.sm}
          style={styles.stepBtnIcon}
        />
      ) : null}
    </View>
  </Pressable>
);

const AiTroubleshootSection = ({
  controller,
  collapsed,
  onToggle,
  // 'workOrder' matches the Work Order Details section headers; 'equipment'
  // matches Equipment Info's sections (Warranty, Additional Fields).
  variant = 'workOrder',
  // Where photos added here are saved: a normal work order attachment, linked to
  // the work order and its customer, exactly as from the work order header.
  navigation,
  workOrderId,
  customerNumber,
  workOrderName,
  // Rendered as the body of the floating assistant's panel instead of as a
  // collapsing section on a page.
  asPanel = false,
  // With asPanel: which part to render. 'body' is the panel content, 'chat'
  // the conversation modal; the assistant renders them side by side so the
  // conversation is never a modal inside the panel's modal.
  part,
  // Optional caller-owned conversation open state (used with `part`).
  chatOpen: chatOpenProp,
  onChatOpenChange,
  // Conversation header actions, passed through to the chat modal.
  onNewChat,
  onShowHistory,
  // The assistant's panel (intro / history), shown in the chat modal's w  indow
  // while panelOpen and the conversation is not, so switching between the two
  // swaps content instead of closing one modal and opening another.
  panelOpen = false,
  panelView = null,
  onPanelClose,
  // The chat modal's open animation ('slide', or 'none' when the assistant
  // reopens itself on another record).
  openAnimation,
  // The device's Back in the assistant: to the previous view, not straight
  // out to the screen.
  onBack,
  onOpenLink,
  // Finding / downloading a linked record: shown as the chat's busy line.
  linkStatus = '',
  onGenerateWorkflow,
  onRenameWorkflow,
  canChat = true,
}) => {

  const rt = useRenamedText();
  const [attachPickerOpen, setAttachPickerOpen] = React.useState(false);
  const [chatOpenLocal, setChatOpenLocal] = React.useState(false);
  const chatOpen = chatOpenProp ?? chatOpenLocal;
  const setChatOpen = onChatOpenChange ?? setChatOpenLocal;
  const [chatPickerOpen, setChatPickerOpen] = React.useState(false);
  // The step attachment strip's own preview modal state.
  const [showAttachmentModal, setShowAttachmentModal] = React.useState(false);
  const onEquipmentScreen = variant === 'equipment';
  const {
    stage,
    error,
    equipment,
    equipmentList,
    setEquipment,
    attachments,
    fieldNotes,
    causes,
    selectedCause,
    workflowLabel,
    steps,
    missingStepIds,
    addAttachment,
    removeAttachment,
    chatMessages,
    chatBusy,
    chatError,
    sendChat,
    decideAiAction,
    partsSuggestion,
    updateSuggestedPart,
    saveSuggestedParts,
    dismissPartsSuggestion,
    aiAddedParts,
    workOrderChoice,
    pickWorkOrder,
    searchServerForWorkOrder,
    cancelWorkOrderChoice,
    toolStatus,
    sessionCost,
    pendingPhotos,
    addChatPhoto,
    addLocalChatPhotos,
    removeChatPhoto,
    pastSessions,
    openSession,
    startConversation,
    chatLoading,
    recordLinks,
    runDiagnosis,
    chooseCause,
    backToCauses,
    backToConversation,
    removeStep,
    moveStep,
    commit,
    reset,
    savedTemplate,
    saveAsWorkflow,
    hasExistingWorkflow,
    canViewWorkflow,
    workflowView,
    viewWorkflow,
    closeWorkflowView,
    canEditWorkflow,
    saveWorkflowEdit,
  } = controller;

  const busy =
    stage === AiStages.DIAGNOSING ||
    stage === AiStages.COMPOSING ||
    stage === AiStages.COMMITTING ||
    stage === AiStages.SAVING_TEMPLATE;

  const busyLabel = rt(
    stage === AiStages.DIAGNOSING
      ? 'Reading the work order…'
      : stage === AiStages.COMPOSING
      ? hasExistingWorkflow
        ? 'Updating the workflow…'
        : 'Building a workflow…'
      : stage === AiStages.SAVING_TEMPLATE
      ? 'Saving it as a workflow…'
      : hasExistingWorkflow
      ? 'Updating the workflow on this work order…'
      : 'Adding it to this work order…',
  );

  // The diagnosis lands as the first message of the conversation, so open it.
  React.useEffect(() => {
    if (stage === AiStages.CONVERSATION && chatMessages.length > 0) setChatOpen(true);
    // Only when the stage changes, not on every new message.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const lastReply = [...chatMessages].reverse().find(m => m.role === 'model');

  // Inline, the section only shows where the conversation is and what can be
  // done next; the conversation itself is the full-screen modal.
  const renderConversation = () => (
    <View>
      {lastReply ? (
        <Text style={styles.summary} numberOfLines={6}>
          {toPlainText(lastReply.content)}
        </Text>
      ) : null}
      <View style={styles.actionRow}>
        {canChat && (
          <StepButton
            testID={ai_troubleshoot_test_ids.chat_open}
            title="Open conversation"
            Icon={MoleculeIcon}
            onPress={() => setChatOpen(true)}
          />
        )}
        {causes.length > 0 ? (
          <StepButton
            testID={ai_troubleshoot_test_ids.build_workflow}
            title="Build a workflow"
            Icon={WrenchOutlineIcon}
            onPress={backToCauses}
          />
        ) : null}
      </View>
      <View style={styles.actionRow}>
        <StepButton
          testID={ai_troubleshoot_test_ids.reset}
          title="Diagnose another problem"
          Icon={RefreshIcon}
          onPress={reset}
        />
      </View>
    </View>
  );

  const renderIntro = () => (
    <View>
      <Text style={styles.lead}>
        The problem description and the work order fields that matter for this
        equipment are read automatically. Add a photo or a note only if there is
        something the record does not already say.
      </Text>

      {equipmentList?.length > 1 && (
        <View style={styles.equipPicker}>
          <Text style={styles.sectionLabel}>{rt('Which equipment? (optional)')}</Text>
          {equipmentList.map(option => (
            <AiRadioOption
              key={option?.equipment_id}
              testID={ai_troubleshoot_test_ids.equipment_pick(option?.equipment_id)}
              title={option?.equipment_type || option?.name || rt('Equipment')}
              meta={option?.model_number}
              selected={Number(option?.equipment_id) === Number(equipment?.equipment_id)}
              onPress={() => setEquipment(option)}
            />
          ))}
        </View>
      )}

      <View style={styles.noteLabelRow}>
        <Text style={[styles.sectionLabel, styles.noteLabel]}>
          Photos (optional)
        </Text>
        {/* The same attach icon a workflow step shows: filled once something is on.
            Hidden without a work order - the photos are saved to it. */}
        {workOrderId ? (
        <Pressable
          testID={ai_troubleshoot_test_ids.attach_photo}
          accessible={true}
          accessibilityLabel={ai_troubleshoot_test_ids.attach_photo}
          onPress={() => setAttachPickerOpen(true)}
          hitSlop={10}
        >
          {attachments.length > 0 ? (
            <GalleryIcon width={ICON_SIZE} height={ICON_SIZE} />
          ) : (
            <GalleryAddIcon width={ICON_SIZE} height={ICON_SIZE} />
          )}
        </Pressable>
        ) : null}
      </View>

      {/* The workflow step attachment strip: same thumbnails, preview and
          delete. Deleting removes the attachment from the work order. */}
      {attachments.length > 0 && (
        <View style={[WorkFlowStyles.attachmentView, styles.attachmentStrip]}>
          <WorkFlowAttachments
            media={attachments}
            route={{ params: { custNo: customerNumber, sono: workOrderId } }}
            showwoListModal={showAttachmentModal}
            showWoListFun={flag => setShowAttachmentModal(!!flag)}
            setShowWoListModal={setShowAttachmentModal}
            deleteAttachment={attachName => removeAttachment(attachName)}
            activeAttachment={undefined}
            navigation={navigation}
            sono={workOrderId}
            specificStep={null}
          />
        </View>
      )}

      {canChat && (
        <View style={styles.actionRow}>
          <StepButton
            testID={ai_troubleshoot_test_ids.diagnose}
            title="Diagnose problem"
            Icon={MoleculeIcon}
            onPress={() => {
              // The description is typed in the conversation, where the input
              // stays above the keyboard. Without equipment picked it is a
              // conversation about the work order alone (no diagnosis needed).
              setChatOpen(true);
            }}
          />
        </View>
      )}

      {pastSessions.length > 0 && (
        <View style={styles.pastSessions}>
          <Text style={styles.sectionLabel}>Earlier conversations</Text>
          {pastSessions.slice(0, 5).map(session => (
            <Pressable
              key={String(session.troubleshoot_session_id)}
              testID={ai_troubleshoot_test_ids.past_session(session.troubleshoot_session_id)}
              accessible={true}
              accessibilityLabel={ai_troubleshoot_test_ids.past_session(session.troubleshoot_session_id)}
              onPress={
                canChat
                  ? () => {
                      openSession(session);
                      setChatOpen(true);
                    }
                  : undefined
              }
              style={styles.pastSession}
            >
              <Text style={styles.pastSessionMeta}>
                {new Date(session.created_date).toLocaleDateString()}
                {session.equipment_type ? ` · ${session.equipment_type}` : ''}
                {` · ${session.message_count} message${session.message_count === 1 ? '' : 's'}`}
              </Text>
              {session.last_reply ? (
                <Text style={styles.pastSessionText} numberOfLines={2}>
                  {toPlainText(session.last_reply)}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      )}

      {workOrderId ? (
      <WorkOrderAttachmentPicker
        visible={attachPickerOpen}
        onClose={() => setAttachPickerOpen(false)}
        navigation={navigation}
        workOrderId={workOrderId}
        customerNumber={customerNumber}
        displayName={workOrderName}
        onUploaded={addAttachment}
      />
      ) : null}
    </View>
  );

  const renderCauses = () => (
    <View>
      <Text style={styles.previewHint}>Pick the cause to build a workflow for.</Text>

      {fieldNotes?.length > 0 && (
        <View style={styles.fieldNotes}>
          <Text style={styles.sectionLabel}>{rt('What the work order says')}</Text>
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
                  {/* A guess from how this kind of equipment usually fails,
                      not something the work order or photos showed. */}
                  {cause.basis === 'equipment_knowledge'
                    ? `${confidenceLabel(cause.confidence)} · ${rt('Typical for this equipment')}`
                    : confidenceLabel(cause.confidence)}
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
      <View style={styles.actionRow}>
        <StepButton
          testID={ai_troubleshoot_test_ids.back}
          title="Back to the conversation"
          Icon={CloseRoundIcon}
          onPress={backToConversation}
        />
      </View>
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

      <View style={styles.actionRow}>
        <StepButton
          testID={ai_troubleshoot_test_ids.back}
          title="Back"
          Icon={CloseRoundIcon}
          onPress={backToCauses}
        />
        <StepButton
          testID={ai_troubleshoot_test_ids.commit}
          title={rt('Add to work order')}
          Icon={AddIcon}
          onPress={commit}
          disabled={steps.length === 0}
        />
      </View>

      {/* Saving this as a workflow is a separate decision from putting it on
          this work order: one fixes this unit, the other changes what every
          technician sees in the workflow list. */}
      <View style={styles.actionRow}>
        <StepButton
          testID={ai_troubleshoot_test_ids.save_template}
          title="Save as a workflow choice"
          Icon={SaveWorkflowIcon}
          onPress={() => saveAsWorkflow()}
          disabled={steps.length === 0}
        />
      </View>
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

      <View style={styles.actionRow}>
        <StepButton
          testID={ai_troubleshoot_test_ids.back}
          title="Back to the checklist"
          Icon={CloseRoundIcon}
          onPress={backToCauses}
        />
      </View>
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
      <View style={styles.actionRow}>
        <StepButton
          testID={ai_troubleshoot_test_ids.reset}
          title="Diagnose another problem"
          Icon={RefreshIcon}
          onPress={reset}
        />
      </View>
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
      case AiStages.CONVERSATION:
        return renderConversation();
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

  const chatModal = (
    <AiTroubleshootChatModal
      visible={chatOpen}
      onClose={() => setChatOpen(false)}
      onNewChat={onNewChat}
      onShowHistory={onShowHistory}
      panelOpen={panelOpen}
      panelView={panelView}
      onPanelClose={onPanelClose}
      openAnimation={openAnimation}
      onBack={onBack}
      onOpenLink={onOpenLink}
      recordLinks={recordLinks}
      onRenameWorkflow={onRenameWorkflow}
      onDecideAction={decideAiAction}
      partsSuggestion={partsSuggestion}
      onChangeSuggestedPart={updateSuggestedPart}
      onAddSuggestedParts={saveSuggestedParts}
      onDismissPartsSuggestion={dismissPartsSuggestion}
      aiAddedParts={aiAddedParts}
      // Only users who may add workflows get to pick where one goes.
      workOrderChoice={workOrderChoice}
      onPickWorkOrder={onGenerateWorkflow ? pickWorkOrder : undefined}
      onSearchServer={onGenerateWorkflow ? searchServerForWorkOrder : undefined}
      onCancelWorkOrderChoice={cancelWorkOrderChoice}
      // Only once a conversation exists.
      onGenerateWorkflow={stage === AiStages.CONVERSATION ? onGenerateWorkflow : undefined}
      generateLabel={hasExistingWorkflow ? 'Update existing workflow' : 'Generate workflow'}
      onViewWorkflow={canViewWorkflow ? viewWorkflow : undefined}
      title={equipment?.equipment_type || equipment?.name || 'AI Troubleshooting'}
      messages={chatMessages}
      error={chatError}
      // With equipment picked the first message runs a diagnosis; without
      // (customer screen, away from any record) it just starts the chat.
      onSend={stage === AiStages.INTRO ? (equipment ? runDiagnosis : startConversation) : sendChat}
      startingHint={
        equipment
          ? undefined
          : workOrderId
          ? rt('Describe the problem on this work order. No equipment or fault needs to be picked first.')
          : rt('Ask about this customer, their equipment or their work orders, or anything about field service work.')
      }
      loading={chatLoading}
      starting={stage === AiStages.INTRO || stage === AiStages.DIAGNOSING}
      busy={!!linkStatus || chatBusy || stage === AiStages.DIAGNOSING || stage === AiStages.COMPOSING || stage === AiStages.COMMITTING}
      busyLabel={rt(
        linkStatus
          ? linkStatus
          : stage === AiStages.DIAGNOSING
          ? 'Reading the work order…'
          : stage === AiStages.COMPOSING
          ? hasExistingWorkflow
            ? 'Updating the workflow…'
            : 'Building the workflow…'
          : stage === AiStages.COMMITTING
          ? hasExistingWorkflow
            ? 'Updating the workflow on the work order…'
            : 'Adding it to the work order…'
          : toolStatus || 'Thinking…',
      )}
      sessionCost={sessionCost}
      // Before the diagnosis, photos go with it; after, with the next message.
      // Either way the picker saves them to the work order (and its customer)
      // first, so they are in its file room whatever happens to the chat.
      // Without a work order they stay on the device and go with the next
      // message (the first one included), read for a dataplate on the way.
      photos={workOrderId && stage === AiStages.INTRO ? attachments : pendingPhotos}
      onAddPhoto={() => setChatPickerOpen(true)}
      onRemovePhoto={workOrderId && stage === AiStages.INTRO ? removeAttachment : removeChatPhoto}
    >
      <WorkOrderAttachmentPicker
        visible={chatPickerOpen}
        onClose={() => setChatPickerOpen(false)}
        navigation={navigation}
        workOrderId={workOrderId}
        customerNumber={customerNumber}
        displayName={workOrderName}
        onUploaded={stage === AiStages.INTRO ? addAttachment : addChatPhoto}
        // No work order to save to: photos only, kept on the device.
        onPicked={workOrderId ? undefined : addLocalChatPhotos}
      />
      {/* Inside the chat modal so it opens on top of it. */}
      <AiWorkflowViewModal
        visible={!!workflowView?.open}
        onClose={closeWorkflowView}
        loading={!!workflowView?.loading}
        error={workflowView?.error}
        workflow={workflowView?.workflow}
        canEdit={canEditWorkflow}
        onSaveEdit={saveWorkflowEdit}
      />
    </AiTroubleshootChatModal>
  );

  if (asPanel) {
    if (part === 'chat') return chatModal;
    return (
      <View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {renderStage()}
        {part === 'body' ? null : chatModal}
      </View>
    );
  }

  return (
    <View style={onEquipmentScreen ? styles.equipSection : undefined}>
    <Collapse
      key={`ai-troubleshoot-${collapsed}`}
      isExpanded={!collapsed}
      onToggle={onToggle}
    >
      <CollapseHeader>
        {/* Built from the host screen's own header styles so the row height and
            spacing match its neighbours exactly. */}
        <Pressable
          testID={ai_troubleshoot_test_ids.section_toggle}
          accessible={true}
          accessibilityLabel={ai_troubleshoot_test_ids.section_toggle}
          onPress={onToggle}
          style={onEquipmentScreen ? undefined : WoDetailsStyles.collapseHeaderView}
        >
          {onEquipmentScreen ? (
            <View style={styles.equipHeaderRow}>
              <MoleculeIcon width={ICON_SIZE} height={ICON_SIZE} />
              <Text style={styles.equipHeaderTitle}>AI Troubleshooting</Text>
            </View>
          ) : (
            <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
              <View style={WoDetailsStyles.iconTxtView}>
                {/* The molecule is the app's AI mark (AIModal, the AI toggles);
                    the wrench is the workflow icon. */}
                <View style={WoDetailsStyles.mainSub}>
                  <MoleculeIcon width={ICON_SIZE} height={ICON_SIZE} />
                </View>
                <Text style={[WoDetailsStyles.headerTextStyle(), styles.shrinkText]}>
                  AI Troubleshooting
                </Text>
              </View>
            </View>
          )}
        </Pressable>
      </CollapseHeader>
      <CollapseBody>
        <View style={[styles.body, onEquipmentScreen && styles.equipBody]}>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {renderStage()}
        </View>
      </CollapseBody>
    </Collapse>
    </View>
  );
};

export default React.memo(AiTroubleshootSection);

const styles = StyleSheet.create({
  // Equipment Info's section frame (EquipmentWarrantyClaims): 8 above the
  // section, 8 above its header row, the title 4 off the icon, body inset 5.
  equipSection: {
    marginTop: 8,
  },
  equipHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginLeft: 2,
  },
  equipHeaderTitle: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.lg,
    letterSpacing: 0.18,
    color: Colors.black,
    marginLeft: 4,
  },
  equipBody: {
    paddingHorizontal: 5,
  },
  shrinkText: {
    flexShrink: 1,
  },
  body: {
    paddingTop: 6,
    paddingBottom: 12,
  },
  pastSessions: {
    marginTop: 16,
  },
  pastSession: {
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  pastSessionMeta: {
    fontSize: theme.fontSize.xs,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
  },
  pastSessionText: {
    marginTop: 4,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
  },
  attachmentStrip: {
    marginTop: 10,
  },
  noteLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  noteLabel: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    marginBottom: 0,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  // ViewFormButtonComponent viewFormBtnContainerInnerView / viewFormTxt / eyeIcon.
  stepBtnWrap: {
    marginBottom: 4,
    maxWidth: '100%',
  },
  stepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 30,
    minWidth: 120,
    paddingHorizontal: 12,
    backgroundColor: Colors.bgColor,
    borderRadius: 6,
    borderColor: Colors.gray4,
    borderWidth: 1,
  },
  stepBtnOff: {
    opacity: 0.5,
  },
  stepBtnText: {
    flexShrink: 1,
    color: Colors.black,
    letterSpacing: 0.5,
    fontSize: theme.fontSize.sm,
  },
  stepBtnIcon: {
    marginLeft: 5,
    alignSelf: 'center',
    flexShrink: 0,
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
  summary: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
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
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  // The minWidth drops a long confidence line below the title at large text
  // instead of squeezing the title to nothing.
  causeTitle: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 80,
    fontSize: theme.fontSize.base,
    color: Colors.black,
    fontFamily: theme.fontFamily.bold,
  },
  causeConfidence: {
    flexShrink: 1,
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
    flexShrink: 1,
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
    minWidth: 36,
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
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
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
    flexShrink: 0,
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
  // Same size, leading and gap as the lead text it sits above.
  error: {
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
    color: Colors.inred,
    fontFamily: theme.fontFamily.regular,
    marginBottom: 12,
  },
});
