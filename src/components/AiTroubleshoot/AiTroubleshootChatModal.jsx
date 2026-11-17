// The AI troubleshooting conversation, full screen. It lives in a modal rather
// than inline in the section because the section sits inside the detail page's
// ScrollView, where the keyboard covers the input and the page will not scroll
// it into view. Here the input is pinned to the bottom and rides the keyboard.
//
// Presentation only - the messages and sendChat come from useAiTroubleshoot.

import React from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Image,
  ActivityIndicator,
  Platform,
  StyleSheet,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import MoleculeIcon from '../../assets/Images/Molecule.svg';
import CloseXIcon from '../../assets/Images/CloseX.svg';
import SendIcon from '../../assets/Images/send.svg';
import GalleryAddIcon from '../../assets/Images/GalleryAdd.svg';
import PlusIcon from '../../assets/Images/plus.svg';
import HistoryIcon from '../../assets/Images/clock.svg';
import WrenchIcon from '../../assets/Images/WrenchOutline.svg';
import Colors from '../../utils/Colors';
import { theme } from '../../theme';
import Strings from '../../utils/Strings';
import { ai_troubleshoot_test_ids } from '../../utils/AutomationTestId';
import AiActionCard from './AiActionCard';
import AiPartsCard from './AiPartsCard';
import AiAddedPartsCard from './AiAddedPartsCard';
import { aiWorkflowName } from './AiWorkflowMark';
import ModalHeader from '../molecules/ModalHeader';

const ICON_SIZE = 24;

// The AI is asked for plain text, but a stray markdown reply should still read
// cleanly rather than show asterisks.
export const toPlainText = text =>
  String(text ?? '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/^\s*[*-]\s+/gm, '• ')
    .replace(/^#+\s*/gm, '');

const photoKey = photo =>
  String(photo?.attachment_name ?? photo?.file_name ?? photo?.id ?? '');
const photoUri = photo => {
  const path = photo?.local_path || photo?.original_file_path || '';
  return path.startsWith('http') || path.startsWith('file://') ? path : `file://${path}`;
};

// One option in "which work order?": its number, then what tells it apart -
// the equipment that matched (or its name, or customer), status and date.
const workOrderChoiceLabel = candidate => {
  const unit = candidate.equipment
    ? [candidate.equipment.equipment_type, candidate.equipment.serial_number].filter(Boolean).join(' ')
    : '';
  const date = candidate.date ? new Date(candidate.date) : null;
  return [
    `Work order ${candidate.interfaceNumber}`,
    unit || candidate.name,
    candidate.customerName,
    candidate.status,
    date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString() : '',
  ]
    .filter(Boolean)
    .join(' · ');
};

// A deleted workflow's message keeps its text but loses Open / Rename.
// The buttons under a message. Its workflow link becomes "View workflow" when
// the workflow can be viewed (the header carries the workflow itself, by name,
// to open its tab); a workflow deleted from the work order keeps only that,
// since the AI's copy of it can still be viewed.
const visibleLinks = (message, canView) =>
  (message.links || []).flatMap(link => {
    if (link.type === 'workflow') {
      if (canView) return [{ type: 'view_workflow', label: 'View workflow' }];
      return message.workflow_deleted ? [] : [link];
    }
    if (link.type === 'rename_workflow' && message.workflow_deleted) return [];
    return [link];
  });

// More than two records under a message are search results: listed one per
// line with their details, rather than as "Open …" buttons.
const SEARCH_RESULT_MIN = 3;

// The workflow this conversation put on the work order, for the header: the
// link that opens it and its latest name (from "Added the workflow "…"" and any
// later "Renamed the workflow to "…""). Null when there is none, or it was
// deleted from the work order.
const WORKFLOW_NAMED = /(?:Added|Updated) the workflow "([^"]+)"|Renamed the workflow to "([^"]+)"/;
const conversationWorkflow = messages => {
  let found = null;
  for (const message of messages || []) {
    const link = (message.links || []).find(l => l.type === 'workflow');
    const named = String(message.content ?? '').match(WORKFLOW_NAMED);
    if (link) {
      found = { link, name: named?.[1] || named?.[2] || 'Workflow', deleted: !!message.workflow_deleted };
    } else if (found && named?.[2]) {
      found = { ...found, name: named[2] };
    }
  }
  if (!found || found.deleted) return null;
  return { ...found, name: aiWorkflowName(found.name) ?? found.name };
};

// Keeps the input above the keyboard. On Android this edge-to-edge modal gets
// the keyboard's height measured above the navigation bar while the screen
// height includes it, so the view would stop one navigation bar short (the
// whole input on a 3-button bar). The bottom inset is that bar: it goes in as
// the offset. Rendered inside the modal's SafeAreaProvider, which is what
// knows the modal window's insets.
const ChatKeyboardAvoidingView = ({ style, children }) => {
  const { bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={style}
      behavior={Platform.OS === 'ios' ? 'padding' : 'translate-with-padding'}
      keyboardVerticalOffset={Platform.OS === 'android' ? bottom : 0}
    >
      {children}
    </KeyboardAvoidingView>
  );
};

const AiTroubleshootChatModal = ({
  visible,
  onClose,
  title,
  messages,
  busy,
  error,
  onSend,
  sessionCost,
  // Before the diagnosis the box describes the problem, and sending it runs
  // the diagnosis; it may be sent empty to diagnose from the record alone.
  starting = false,
  busyLabel = 'Thinking…',
  // What the starting screen says; the default is the diagnosis wording.
  startingHint,
  // The conversation is being fetched.
  loading = false,
  // Photos waiting to go with the next message, and how to add or drop one.
  // onAddPhoto is absent when there is no work order to save photos to.
  photos = [],
  onAddPhoto,
  onRemovePhoto,
  // Header actions: start a new conversation, see all of them. Each is
  // hidden when not given.
  onNewChat,
  onShowHistory,
  // Opens a record the AI linked to ({ type, search, label }).
  onOpenLink,
  // The work order / equipment / customer this conversation is tied to.
  recordLinks = [],
  // Generate Workflow (above the input); hidden when not given. Its label says
  // whether it builds a workflow or updates the one this conversation already
  // has on the work order.
  onGenerateWorkflow,
  generateLabel = 'Generate workflow',
  // View the workflow this conversation generated (read-only); hidden when
  // not given.
  onViewWorkflow,
  // Rename a workflow from its message: (workOrderWorkflowId, name) => ok.
  onRenameWorkflow,
  // Approve or reject a change the AI proposed: (action, approve).
  onDecideAction,
  // The parts the AI picked for the work order (see AiPartsCard), and how to
  // change a pick, add the kept ones or dismiss them.
  partsSuggestion,
  onChangeSuggestedPart,
  onAddSuggestedParts,
  onDismissPartsSuggestion,
  // The parts the AI added in this conversation still on the work order.
  aiAddedParts = [],
  // The assistant's panel, rendered in this modal's window instead of the
  // conversation while panelOpen and the conversation is closed.
  panelOpen = false,
  panelView = null,
  onPanelClose,
  openAnimation = 'slide',
  // The device's Back: the previous view when given, else close.
  onBack,
  // A conversation tied to no work order, building a workflow: the work
  // orders on this device it mentions, to pick from (candidate) or dismiss.
  // { candidates, searchedServer, status }; onSearchServer runs Global Search.
  workOrderChoice,
  onPickWorkOrder,
  onSearchServer,
  onCancelWorkOrderChoice,
  // The photo picker, rendered inside this modal so it opens on top of it.
  children,
}) => {
  const [draft, setDraft] = React.useState('');
  const scrollRef = React.useRef(null);

  // The box empties as soon as the message is sent and stays locked until the
  // reply lands; a failed send puts the text back so nothing is lost.
  // Renaming a workflow uses the same box: its Rename link switches the box
  // over, sending applies the name.
  const [renameTarget, setRenameTarget] = React.useState(null);
  const handleLink = link => {
    if (link?.type === 'view_workflow') {
      onViewWorkflow?.();
      return;
    }
    if (link?.type === 'rename_workflow') {
      if (onRenameWorkflow && link.id) {
        setRenameTarget(link.id);
        setDraft('');
      }
      return;
    }
    onOpenLink?.(link);
  };

  // Always land on the latest message: when the conversation opens, and when
  // its messages finish loading (content size alone misses a reopen whose
  // messages were already there).
  const scrollToLatest = React.useCallback(() => {
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: false }));
  }, []);
  React.useEffect(() => {
    if (!visible) return undefined;
    const t = setTimeout(scrollToLatest, 150);
    return () => clearTimeout(t);
  }, [visible, messages.length, loading, scrollToLatest]);

  const send = async () => {
    if (renameTarget) {
      const name = draft.trim();
      if (!name || busy) return;
      setDraft('');
      const ok = await onRenameWorkflow(renameTarget, name);
      if (ok) setRenameTarget(null);
      else setDraft(name);
      return;
    }
    const text = draft;
    if (busy || (!starting && !text.trim() && photos.length === 0)) return;
    setDraft('');
    if (!(await onSend(text))) setDraft(text);
  };

  const workflowChip = React.useMemo(() => conversationWorkflow(messages), [messages]);

  // The assistant's panel (intro / history) in this same window when it is
  // open and the conversation is not: one modal for both, so moving between
  // them swaps the content instead of one screen sliding out and another in.
  const showPanel = !visible && panelOpen && !!panelView;

  return (
    <Modal
      visible={visible || showPanel}
      animationType={openAnimation}
      // keyboard-controller only tracks the keyboard in an Android modal
      // window that draws edge to edge; without these the input stays under it.
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onBack || (showPanel ? onPanelClose : onClose)}
    >
      {/* The modal is its own window drawn under the status and navigation
          bars, so it measures its own safe area: the app's insets are 0 there. */}
      <SafeAreaProvider>
      <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      {showPanel ? (
        <View style={styles.screen}>{panelView}</View>
      ) : (
      <ChatKeyboardAvoidingView style={styles.screen}>
        <ModalHeader
          left={<MoleculeIcon width={ICON_SIZE} height={ICON_SIZE} />}
          title={
            <Text style={[styles.title, styles.headerTitleText]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
              {title || 'AI Troubleshooting'}
            </Text>
          }
          right={
            onShowHistory || onNewChat ? (
              <View style={styles.headerActions}>
                {onShowHistory ? (
                  <Pressable
                    testID={ai_troubleshoot_test_ids.chat_history}
                    accessible={true}
                    accessibilityLabel={ai_troubleshoot_test_ids.chat_history}
                    onPress={onShowHistory}
                    disabled={busy}
                    hitSlop={10}
                  >
                    <HistoryIcon width={ICON_SIZE} height={ICON_SIZE} />
                  </Pressable>
                ) : null}
                {onNewChat ? (
                  <Pressable
                    testID={ai_troubleshoot_test_ids.chat_new}
                    accessible={true}
                    accessibilityLabel={ai_troubleshoot_test_ids.chat_new}
                    onPress={onNewChat}
                    disabled={busy}
                    hitSlop={10}
                  >
                    <PlusIcon width={ICON_SIZE} height={ICON_SIZE} />
                  </Pressable>
                ) : null}
              </View>
            ) : null
          }
          onClose={onClose}
          closeTestID={ai_troubleshoot_test_ids.chat_close}
          closeIcon={<CloseXIcon width={ICON_SIZE} height={ICON_SIZE} color={Colors.modalHeaderText} />}
          style={styles.headerBar}
        />
        {/* <View style={styles.header}> */}
        {/*   <MoleculeIcon width={ICON_SIZE} height={ICON_SIZE} /> */}
        {/*   <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}> */}
        {/*     {title || 'AI Troubleshooting'} */}
        {/*   </Text> */}
        {/*   {onShowHistory ? ( */}
        {/*     <Pressable */}
        {/*       testID={ai_troubleshoot_test_ids.chat_history} */}
        {/*       accessible={true} */}
        {/*       accessibilityLabel={ai_troubleshoot_test_ids.chat_history} */}
        {/*       onPress={onShowHistory} */}
        {/*       disabled={busy} */}
        {/*       hitSlop={10} */}
        {/*     > */}
        {/*       <HistoryIcon width={ICON_SIZE} height={ICON_SIZE} /> */}
        {/*     </Pressable> */}
        {/*   ) : null} */}
        {/*   {onNewChat ? ( */}
        {/*     <Pressable */}
        {/*       testID={ai_troubleshoot_test_ids.chat_new} */}
        {/*       accessible={true} */}
        {/*       accessibilityLabel={ai_troubleshoot_test_ids.chat_new} */}
        {/*       onPress={onNewChat} */}
        {/*       disabled={busy} */}
        {/*       hitSlop={10} */}
        {/*     > */}
        {/*       <PlusIcon width={ICON_SIZE} height={ICON_SIZE} /> */}
        {/*     </Pressable> */}
        {/*   ) : null} */}
        {/*   <Pressable */}
        {/*     testID={ai_troubleshoot_test_ids.chat_close} */}
        {/*     accessible={true} */}
        {/*     accessibilityLabel={ai_troubleshoot_test_ids.chat_close} */}
        {/*     onPress={onClose} */}
        {/*     hitSlop={10} */}
        {/*   > */}
            {/* <CloseXIcon width={ICON_SIZE} height={ICON_SIZE} color={Colors.modalHeaderText} /> */}
        {/*     <CloseXIcon width={ICON_SIZE} height={ICON_SIZE} /> */}
        {/*   </Pressable> */}
        {/* </View> */}

        {onOpenLink && (recordLinks.length > 0 || workflowChip) ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.recordScroll}
            contentContainerStyle={styles.recordRow}
            keyboardShouldPersistTaps="handled"
          >
            {/* The workflow this conversation added, by name and highlighted:
                opens it on the work order's Workflows tab. */}
            {workflowChip ? (
              <Pressable
                testID={ai_troubleshoot_test_ids.chat_workflow_chip}
                accessible={true}
                accessibilityLabel={ai_troubleshoot_test_ids.chat_workflow_chip}
                onPress={() => onOpenLink(workflowChip.link)}
                disabled={busy}
                style={[styles.linkBtn, styles.linkBtnOn]}
              >
                <Text style={[styles.linkText, styles.linkTextOn]} numberOfLines={1}>
                  {workflowChip.name}
                </Text>
              </Pressable>
            ) : null}
            {recordLinks.map(link => (
              <Pressable
                key={`${link.type}_${link.search}`}
                testID={ai_troubleshoot_test_ids.chat_record_link(link.type)}
                accessible={true}
                accessibilityLabel={ai_troubleshoot_test_ids.chat_record_link(link.type)}
                onPress={() => onOpenLink(link)}
                disabled={busy}
                style={styles.linkBtn}
              >
                <Text style={styles.linkText} numberOfLines={1}>
                  {link.type === 'customer' ? 'Customer: ' : ''}
                  {link.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        <ScrollView
          ref={scrollRef}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
          onLayout={scrollToLatest}
        >
          {starting && messages.length === 0 && !busy ? (
            <Text style={styles.hint}>
              {startingHint ||
                'The work order, the equipment record and its history are read automatically. ' +
                  'Describe what you are seeing or hearing on site, or send without a message to ' +
                  'diagnose from the record alone.'}
            </Text>
          ) : null}
          {loading && messages.length === 0 ? (
            <View style={styles.busy}>
              <ActivityIndicator size="small" color={Colors.blue7} />
              <Text style={styles.busyText}>Loading the conversation…</Text>
            </View>
          ) : null}
          {messages.map(message => (
            <View
              key={String(message.message_id)}
              testID={ai_troubleshoot_test_ids.chat_message(message.message_id)}
              style={[styles.bubble, message.role === 'user' ? styles.bubbleUser : styles.bubbleModel]}
            >
              {message.photos?.length > 0 ? (
                <View style={styles.photoRow}>
                  {message.photos.map(photo => (
                    <Image
                      key={photoKey(photo)}
                      source={{ uri: photoUri(photo) }}
                      style={styles.bubblePhoto}
                    />
                  ))}
                </View>
              ) : null}
              {message.content ? (
                <Text style={styles.bubbleText} selectable>
                  {toPlainText(message.content)}
                </Text>
              ) : null}
              {message.workflow_deleted ? (
                // The workflow this message added was deleted from the work
                // order since: say so instead of offering to open or rename it.
                <Text
                  testID={ai_troubleshoot_test_ids.chat_workflow_deleted(message.message_id)}
                  accessible={true}
                  accessibilityLabel={ai_troubleshoot_test_ids.chat_workflow_deleted(message.message_id)}
                  style={styles.deletedText}
                >
                  {Strings.AI_WORKFLOW_DELETED}
                </Text>
              ) : null}
              {onOpenLink && visibleLinks(message, !!onViewWorkflow).length >= SEARCH_RESULT_MIN ? (
                <View style={styles.resultList}>
                  {visibleLinks(message, !!onViewWorkflow).map((link, index) => (
                    <Pressable
                      key={`${link.type}_${index}`}
                      testID={ai_troubleshoot_test_ids.chat_found_record(message.message_id, index)}
                      accessible={true}
                      accessibilityLabel={ai_troubleshoot_test_ids.chat_found_record(message.message_id, index)}
                      onPress={() => handleLink(link)}
                      disabled={busy}
                      style={[styles.linkBtn, styles.resultBtn]}
                    >
                      <Text style={styles.linkText} numberOfLines={2}>
                        {link.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : onOpenLink && visibleLinks(message, !!onViewWorkflow).length > 0 ? (
                <View style={styles.linkRow}>
                  {visibleLinks(message, !!onViewWorkflow).map((link, index) => (
                    <Pressable
                      key={`${link.type}_${index}`}
                      testID={ai_troubleshoot_test_ids.chat_link(message.message_id, index)}
                      accessible={true}
                      accessibilityLabel={ai_troubleshoot_test_ids.chat_link(message.message_id, index)}
                      onPress={() => handleLink(link)}
                      style={styles.linkBtn}
                    >
                      <Text style={styles.linkText} numberOfLines={1}>
                        {link.type === 'workflow' || link.type === 'rename_workflow' || link.type === 'view_workflow'
                          ? link.label
                          : `Open ${link.label}`}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              {(message.actions || []).map(action => (
                <AiActionCard
                  key={String(action.tool_call_id)}
                  action={action}
                  onDecide={onDecideAction}
                  disabled={busy}
                />
              ))}
              {__DEV__ && message.role === 'model' && message.estimated_cost_usd != null ? (
                <Text style={styles.bubbleCost}>${Number(message.estimated_cost_usd).toFixed(5)}</Text>
              ) : null}
            </View>
          ))}
          {busy ? (
            <View style={styles.busy}>
              <ActivityIndicator size="small" color={Colors.blue7} />
              <Text style={styles.busyText}>{busyLabel}</Text>
            </View>
          ) : null}
          {aiAddedParts.length ? <AiAddedPartsCard parts={aiAddedParts} /> : null}
          {partsSuggestion && onAddSuggestedParts ? (
            <AiPartsCard
              suggestion={partsSuggestion}
              onChange={onChangeSuggestedPart}
              onAdd={onAddSuggestedParts}
              onDismiss={onDismissPartsSuggestion}
              disabled={busy}
            />
          ) : null}
          {workOrderChoice && onPickWorkOrder ? (
            <View style={styles.choiceCard}>
              <Text style={styles.choiceTitle}>
                {workOrderChoice.candidates?.length
                  ? 'This conversation is not tied to a work order. Build the workflow on:'
                  : 'This conversation is not tied to a work order.'}
              </Text>
              {(workOrderChoice.candidates || []).map(candidate => (
                <Pressable
                  key={candidate.workOrderId}
                  testID={ai_troubleshoot_test_ids.work_order_choice(candidate.workOrderId)}
                  accessible={true}
                  accessibilityLabel={ai_troubleshoot_test_ids.work_order_choice(candidate.workOrderId)}
                  onPress={() => onPickWorkOrder(candidate)}
                  disabled={busy || !!workOrderChoice.status}
                  style={[styles.linkBtn, styles.choiceBtn, workOrderChoice.status && styles.sendOff]}
                >
                  <Text style={styles.linkText} numberOfLines={3}>
                    {workOrderChoiceLabel(candidate)}
                  </Text>
                  {candidate.source === 'server' ? (
                    <Text style={styles.choiceNote}>Not on this device yet: it will be downloaded</Text>
                  ) : null}
                </Pressable>
              ))}
              {workOrderChoice.status ? (
                <View style={styles.busy}>
                  <ActivityIndicator size="small" color={Colors.blue7} />
                  <Text style={styles.busyText}>{workOrderChoice.status}</Text>
                </View>
              ) : !workOrderChoice.searchedServer && onSearchServer ? (
                <Pressable
                  testID={ai_troubleshoot_test_ids.work_order_choice_search}
                  accessible={true}
                  accessibilityLabel={ai_troubleshoot_test_ids.work_order_choice_search}
                  onPress={onSearchServer}
                  disabled={busy}
                  hitSlop={8}
                >
                  <Text style={styles.linkText}>Not listed? Search all work orders</Text>
                </Pressable>
              ) : null}
              <Pressable
                testID={ai_troubleshoot_test_ids.work_order_choice_cancel}
                accessible={true}
                accessibilityLabel={ai_troubleshoot_test_ids.work_order_choice_cancel}
                onPress={onCancelWorkOrderChoice}
                hitSlop={8}
              >
                <Text style={styles.choiceCancel}>Not now</Text>
              </Pressable>
            </View>
          ) : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {__DEV__ && sessionCost != null ? (
            <Text style={styles.cost}>Session cost so far: ${Number(sessionCost).toFixed(4)}</Text>
          ) : null}
        </ScrollView>

        {photos.length > 0 ? (
          <View style={[styles.photoRow, styles.pendingPhotos]}>
            {photos.map(photo => (
              <View key={photoKey(photo)}>
                <Image source={{ uri: photoUri(photo) }} style={styles.pendingPhoto} />
                <Pressable
                  testID={ai_troubleshoot_test_ids.chat_photo_remove(photoKey(photo))}
                  accessible={true}
                  accessibilityLabel={ai_troubleshoot_test_ids.chat_photo_remove(photoKey(photo))}
                  onPress={() => onRemovePhoto?.(photoKey(photo))}
                  disabled={busy}
                  hitSlop={8}
                  style={styles.photoRemove}
                >
                  <CloseXIcon width={14} height={14} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
        {renameTarget ? (
          <View style={styles.renameBar}>
            <Text style={styles.renameText}>Type the new name for the workflow</Text>
            <Pressable
              testID={ai_troubleshoot_test_ids.chat_rename_cancel}
              accessible={true}
              accessibilityLabel={ai_troubleshoot_test_ids.chat_rename_cancel}
              onPress={() => setRenameTarget(null)}
              hitSlop={8}
            >
              <CloseXIcon width={16} height={16} />
            </Pressable>
          </View>
        ) : null}
        <View style={styles.inputRow}>
          {/* Generate workflow sits with the input; the workflow it adds shows
              in the header by name, and its message offers View workflow. */}
          {onGenerateWorkflow && !renameTarget ? (
            <Pressable
              testID={ai_troubleshoot_test_ids.chat_generate_workflow}
              accessible={true}
              accessibilityLabel={ai_troubleshoot_test_ids.chat_generate_workflow}
              accessibilityHint={generateLabel}
              onPress={onGenerateWorkflow}
              disabled={busy}
              hitSlop={8}
              style={[styles.sendBtn, busy && styles.sendOff]}
            >
              <WrenchIcon width={ICON_SIZE} height={ICON_SIZE} />
            </Pressable>
          ) : null}
          {onAddPhoto ? (
            <Pressable
              testID={ai_troubleshoot_test_ids.chat_attach_photo}
              accessible={true}
              accessibilityLabel={ai_troubleshoot_test_ids.chat_attach_photo}
              onPress={onAddPhoto}
              disabled={busy}
              hitSlop={8}
              style={[styles.sendBtn, busy && styles.sendOff]}
            >
              <GalleryAddIcon width={ICON_SIZE} height={ICON_SIZE} />
            </Pressable>
          ) : null}
          <TextInput
            testID={ai_troubleshoot_test_ids.chat_input}
            accessible={true}
            accessibilityLabel={ai_troubleshoot_test_ids.chat_input}
            style={[styles.input, busy && styles.inputLocked]}
            value={draft}
            onChangeText={setDraft}
            editable={!busy}
            placeholder={
              busy
                ? 'Waiting for the AI…'
                : renameTarget
                ? 'New workflow name'
                : starting
                ? 'What is going on? (optional)'
                : 'Reply to the AI'
            }
            placeholderTextColor={Colors.gray3}
            multiline
          />
          <Pressable
            testID={ai_troubleshoot_test_ids.chat_send}
            accessible={true}
            accessibilityLabel={ai_troubleshoot_test_ids.chat_send}
            onPress={send}
            disabled={busy || (!starting && !draft.trim() && photos.length === 0)}
            hitSlop={8}
            style={[
              styles.sendBtn,
              (busy || (!starting && !draft.trim() && photos.length === 0)) && styles.sendOff,
            ]}
          >
            <SendIcon width={ICON_SIZE} height={ICON_SIZE} />
          </Pressable>
        </View>
      </ChatKeyboardAvoidingView>
      )}
      {children}
      </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
};

export default AiTroubleshootChatModal;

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
  // ModalHeader overrides: keep the old header's padding, no gap below.
  headerBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 0,
  },
  headerTitleText: {
    color: Colors.modalHeaderText,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  list: {
    flex: 1,
  },
  // Capped on tablets so lines stay readable; full width on phones.
  listContent: {
    padding: 16,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  bubble: {
    maxWidth: '88%',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 8,
    borderWidth: 1,
  },
  bubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.bgColor,
    borderColor: Colors.gray4,
  },
  bubbleModel: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.white,
    borderColor: Colors.TXTINPT,
  },
  bubbleText: {
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
  },
  renameBar: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: Colors.bgColor,
    borderTopWidth: 1,
    borderTopColor: Colors.TXTINPT,
  },
  renameText: {
    flexShrink: 1,
    fontSize: theme.fontSize.xs,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
  },
  recordScroll: {
    flexGrow: 0,
    borderBottomWidth: 1,
    borderBottomColor: Colors.TXTINPT,
  },
  recordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  linkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  linkBtn: {
    borderWidth: 1,
    borderColor: Colors.blue7,
    borderRadius: 14,
    paddingVertical: 4,
    paddingHorizontal: 10,
    maxWidth: '100%',
  },
  resultList: {
    gap: 6,
    marginTop: 8,
  },
  resultBtn: {
    borderRadius: 8,
    paddingVertical: 6,
  },
  deletedText: {
    marginTop: 6,
    fontStyle: 'italic',
    color: Colors.gray10,
  },
  linkText: {
    fontSize: theme.fontSize.xs,
    color: Colors.blue7,
    fontFamily: theme.fontFamily.medium,
  },
  // The header's workflow chip.
  linkBtnOn: {
    backgroundColor: Colors.blue7,
  },
  linkTextOn: {
    color: Colors.white,
  },
  bubbleCost: {
    marginTop: 4,
    fontSize: theme.fontSize.xs,
    color: Colors.gray3,
    fontFamily: theme.fontFamily.regular,
  },
  hint: {
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
    marginBottom: 12,
  },
  busy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  busyText: {
    flexShrink: 1,
    fontSize: theme.fontSize.sm,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
  },
  choiceCard: {
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    gap: 8,
  },
  choiceTitle: {
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.medium,
  },
  choiceBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  choiceNote: {
    marginTop: 2,
    fontSize: theme.fontSize.xs,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
  },
  choiceCancel: {
    fontSize: theme.fontSize.sm,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.medium,
  },
  error: {
    fontSize: theme.fontSize.sm,
    color: Colors.inred,
    fontFamily: theme.fontFamily.regular,
    marginBottom: 8,
  },
  cost: {
    fontSize: theme.fontSize.xs,
    color: Colors.gray3,
    fontFamily: theme.fontFamily.regular,
  },
  inputRow: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.TXTINPT,
    backgroundColor: Colors.white,
  },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    maxHeight: 120,
    minHeight: 44,
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
  },
  photoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  bubblePhoto: {
    width: 96,
    height: 96,
    borderRadius: 6,
    marginBottom: 6,
  },
  pendingPhotos: {
    paddingHorizontal: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.TXTINPT,
  },
  pendingPhoto: {
    width: 64,
    height: 64,
    borderRadius: 6,
  },
  photoRemove: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: Colors.white,
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.gray4,
  },
  inputLocked: {
    backgroundColor: Colors.bgColor,
  },
  // A floor, not a fixed box: the icon inside grows with the icon setting.
  sendBtn: {
    minHeight: 44,
    minWidth: 44,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendOff: {
    opacity: 0.4,
  },
});
