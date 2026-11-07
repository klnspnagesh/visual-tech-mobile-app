// The floating AI assistant: one button over the whole app once signed in. It
// replaces the AI Troubleshooting sections that used to sit inside the work
// order and equipment pages.
//
// On a screen that registered a record (useRegisterAiContext: a work order, a
// piece of equipment) the panel can start a diagnosis about it: pick equipment,
// photos, diagnose, earlier conversations, building a workflow. Anywhere, the
// history icon lists every conversation this user has had and reopens one. The
// conversation itself replaces the panel while open. Each record gets its own
// session, keyed by the context, so moving to another work order starts fresh
// and saves the one being left.

import React from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import MoleculeIcon from '../../assets/Images/Molecule.svg';
import CloseXIcon from '../../assets/Images/CloseX.svg';
import HistoryIcon from '../../assets/Images/clock.svg';
import PlusIcon from '../../assets/Images/plus.svg';
import Colors from '../../utils/Colors';
import { theme } from '../../theme';
import { ai_troubleshoot_test_ids } from '../../utils/AutomationTestId';
import { useGlobalSessionStore } from '../../store/globalStore';
import { useCurrentAiContext } from '../../store/AiAssistantStore';
import useIsConnected from '../atoms/useIsConnected';
import { UseAppContext } from '../../screens/AppContextLogin/LoginAppContext';
import useAiTroubleshoot, { AiStages } from './useAiTroubleshoot';
import AiTroubleshootSection from './AiTroubleshootSection';
import { toPlainText } from './AiTroubleshootChatModal';
import openAiRecord from './openAiRecord';
import AiWorkOrderPicker from './AiWorkOrderPicker';
import { getRolePermission, useRolePermission } from '../../utils/rolePermissions';
import { useWoListOrderStore } from '../../screens/workorder/Store/WoListOrderStore';

// Off any record: history only, nothing to diagnose.
const NO_RECORD = { key: 'no_record', scope: 'none', equipmentList: [] };

const FAB_SIZE = 56;
// Just above the bottom tab bar (49 high), in the corner.
const FAB_BOTTOM = 60;
// Content width on tablets: readable lines instead of edge to edge.
export const AI_CONTENT_MAX_WIDTH = 760;
const ICON_SIZE = 26;

// What the assistant shows. The panel views (history, the work order picker,
// a record's intro) and the conversation share one window (the chat modal).
export const AiView = {
  CLOSED: 'closed',
  HISTORY: 'history',
  PICKER: 'picker',
  INTRO: 'intro',
  CHAT: 'chat',
};

const AiAssistantSession = ({
  context,
  navigation,
  subscribedPackages,
  // Away from any record: a work order picked to diagnose (AiWorkOrderPicker)
  // becomes the assistant's record.
  onPickWorkOrder,
  // Where a session the assistant opens itself starts (a picked work order's
  // diagnosis, or the picker on coming back from it) and the views Back
  // steps through from there. Such a session opens without sliding in again.
  initialView = AiView.CLOSED,
  initialBackStack = [],
  // Back from the first view of such a session: to where it came from (the
  // picker), instead of closing the assistant.
  onBackFromStart,
  // The assistant was closed.
  onDismiss,
}) => {
  const controller = useAiTroubleshoot({
    workOrder: context.workOrder,
    equipmentList: context.equipmentList || [],
    workOrderId: context.workOrderId,
    scope: context.scope,
    customerId: context.customerId,
    partsEnabled: !!subscribedPackages?.hasVisualTechParts,
  });
  // Moving to another view remembers the one left, and the device's Back
  // returns to it; Back from the first view closes the assistant (back to
  // the screen it was opened on). The close icon always closes it.
  const [view, setView] = React.useState(initialView);
  const viewRef = React.useRef(initialView);
  const backStack = React.useRef(initialBackStack);
  const canChat = useRolePermission('aiAssistant.chat');
  const show = React.useCallback(next => {
    const target = next === AiView.CHAT && !canChat ? AiView.HISTORY : next;
    viewRef.current = target;
    setView(target);
  }, [canChat]);
  const go = React.useCallback(
    next => {
      const current = viewRef.current;
      if (next === current) return;
      if (current !== AiView.CLOSED) backStack.current = [...backStack.current, current];
      show(next);
    },
    [show],
  );
  // Opening from the assistant's button: a fresh trail.
  const start = React.useCallback(
    next => {
      backStack.current = [];
      show(next);
    },
    [show],
  );
  const close = React.useCallback(() => {
    backStack.current = [];
    show(AiView.CLOSED);
  }, [show]);
  const back = React.useCallback(() => {
    const previous = backStack.current[backStack.current.length - 1];
    if (previous) {
      backStack.current = backStack.current.slice(0, -1);
      show(previous);
    } else if (onBackFromStart) {
      onBackFromStart();
    } else {
      close();
    }
  }, [show, close, onBackFromStart]);

  const panelOpen = view === AiView.HISTORY || view === AiView.PICKER || view === AiView.INTRO;
  const chatOpen = view === AiView.CHAT;
  // While a linked record is being found or downloaded: what the chat says.
  const [linkStatus, setLinkStatus] = React.useState('');
  // From the section: Diagnose problem / a finished diagnosis open the
  // conversation; its close icon closes the assistant.
  const setConversationOpen = React.useCallback(
    next => (next ? go(AiView.CHAT) : close()),
    [go, close],
  );
  // No slide when a session opens itself; the usual slide once it has been
  // closed.
  const [openAnimation, setOpenAnimation] = React.useState(
    initialView === AiView.CLOSED ? 'slide' : 'none',
  );
  const wasOpen = React.useRef(initialView !== AiView.CLOSED);
  React.useEffect(() => {
    if (view !== AiView.CLOSED) {
      wasOpen.current = true;
    } else if (wasOpen.current) {
      wasOpen.current = false;
      setOpenAnimation('slide');
      onDismiss?.();
    }
  }, [view, onDismiss]);

  // A picked work order's earlier conversations, as when the assistant is
  // opened on its screen.
  React.useEffect(() => {
    if (initialView === AiView.INTRO) controller.loadPastSessions();
    // Once, for the session the pick opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasRecord = context.key !== NO_RECORD.key;
  const picking = view === AiView.PICKER;
  const historyVisible = view === AiView.HISTORY;
  const { loadHistory } = controller;
  React.useEffect(() => {
    if (historyVisible) loadHistory();
  }, [historyVisible, loadHistory]);

  // Off a record: the history. On one: straight into this user's latest
  // conversation about it, or a new one when there is none yet.
  const open = async () => {
    if (!hasRecord) {
      start(AiView.HISTORY);
      return;
    }
    if (controller.stage !== AiStages.INTRO) {
      start(AiView.CHAT);
      return;
    }
    // A work order created moments ago reaches the assistant without its
    // fields and equipment; read them now that they are on the device.
    const record = await controller.refreshRecord();
    const sessions = controller.pastSessionsLoaded
      ? controller.pastSessions
      : await controller.loadPastSessions();
    if (sessions?.length > 0) {
      controller.openSession(sessions[0]);
      start(AiView.CHAT);
    } else {
      newChat(record?.equipmentList, { fresh: true });
    }
  };

  // A fresh conversation about this record. With several pieces of equipment
  // the panel asks which one first; otherwise straight to describing it.
  // `freshEquipment`: the list just read by open(), which this render's
  // controller does not have yet. `fresh`: opened from the assistant's button.
  const newChat = (freshEquipment, { fresh = false } = {}) => {
    const to = fresh ? start : go;
    // Away from any record: which work order? (or just a question).
    if (!hasRecord) {
      to(AiView.PICKER);
      return;
    }
    controller.reset();
    const equipment =
      Array.isArray(freshEquipment) && freshEquipment.length ? freshEquipment : controller.equipmentList || [];
    to(context.scope !== 'customer' && equipment.length > 1 ? AiView.INTRO : AiView.CHAT);
  };

  // A record the AI linked to (openAiRecord): opened straight away when it is
  // on the device, downloaded and opened when it is a work order that is not,
  // otherwise through global search. Permissions are checked first.
  // The chat stays up, saying what is happening, until the record opens.
  const openLink = async link => {
    if (!link || linkStatus) return;
    const opened = await openAiRecord(link, navigation, subscribedPackages, {
      onStatus: setLinkStatus,
    });
    setLinkStatus('');
    // Not allowed to open it (or nothing to search by): the chat stays.
    if (opened) close();
  };

  // Generate Workflow: for a conversation about a work order, with or without
  // a piece of equipment (wherever it was opened from), for a user who may add workflows
  // to a work order. On success, when that work order is the one on screen,
  // the assistant closes and its Workflows tab opens on the new workflow;
  // otherwise the conversation stays open with its "Open work order" link.
  const canGenerate =
    controller.canGenerateWorkflow &&
    getRolePermission('aiAssistant.generateWorkflow');
  // The conversation stays open and shows the new workflow (name and steps)
  // with a link to the work order's Workflows tab.
  const generateWorkflow = async () => {
    await controller.generateWorkflow();
  };

  // From inside a conversation: back to the list of all of them.
  const showHistoryFromChat = () => go(AiView.HISTORY);

  // From the work order picker: a conversation about no work order.
  const justAsk = () => {
    controller.reset();
    go(AiView.CHAT);
  };

  const openFromHistory = session => {
    controller.openSession(session);
    go(AiView.CHAT);
  };

  const renderHistory = () => (
    <View>
      <Text style={styles.sectionLabel}>Your conversations</Text>
      {!hasRecord ? (
        <Text style={styles.hint}>
          Tap + to pick a work order to diagnose, or to ask anything.
        </Text>
      ) : null}
      {controller.historyLoading && controller.historySessions.length === 0 ? (
        <Text style={styles.hint}>Loading…</Text>
      ) : controller.historySessions.length === 0 ? (
        <Text style={styles.hint}>No conversations yet.</Text>
      ) : (
        controller.historySessions.map(session => (
          <Pressable
            key={String(session.troubleshoot_session_id)}
            testID={ai_troubleshoot_test_ids.history_session(session.troubleshoot_session_id)}
            accessible={true}
            accessibilityLabel={ai_troubleshoot_test_ids.history_session(session.troubleshoot_session_id)}
            onPress={canChat ? () => openFromHistory(session) : undefined}
            style={styles.historyRow}
          >
            <Text style={styles.historyMeta}>
              {new Date(session.created_date).toLocaleDateString()}
              {session.equipment_type ? ` · ${session.equipment_type}` : ''}
              {session.work_order_id ? ` · Work order ${session.work_order_id}` : ''}
              {` · ${session.message_count} message${session.message_count === 1 ? '' : 's'}`}
            </Text>
            {session.last_reply ? (
              <Text style={styles.historyText} numberOfLines={2}>
                {toPlainText(session.last_reply)}
              </Text>
            ) : null}
          </Pressable>
        ))
      )}
    </View>
  );

  const sectionProps = {
    asPanel: true,
    controller,
    navigation,
    workOrderId: context.workOrderId,
    customerNumber: context.customerNumber,
    workOrderName: context.workOrderName,
    chatOpen,
    canChat,
    onChatOpenChange: setConversationOpen,
    onNewChat: newChat,
    onShowHistory: showHistoryFromChat,
    onOpenLink: openLink,
    linkStatus,
    onGenerateWorkflow: canGenerate ? generateWorkflow : undefined,
    onRenameWorkflow: getRolePermission('aiAssistant.generateWorkflow')
      ? controller.renameWorkflow
      : undefined,
  };

  // The panel: the record's intro (equipment, photos, Diagnose problem) or the
  // history. Shown inside the conversation's own window rather than as a
  // second modal, so moving between them swaps the content in place instead
  // of one screen sliding away while the other slides in.
  const panelView = (
    <>
      <View style={styles.header}>
        <MoleculeIcon width={24} height={24} />
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
          AI Assistant
        </Text>
        {canChat && (
          <Pressable
            testID={ai_troubleshoot_test_ids.new_chat}
            accessible={true}
            accessibilityLabel={ai_troubleshoot_test_ids.new_chat}
            onPress={newChat}
            hitSlop={10}
            style={styles.headerBtn}
          >
            <PlusIcon width={24} height={24} />
          </Pressable>
        )}
        {hasRecord || picking ? (
          <Pressable
            testID={ai_troubleshoot_test_ids.history}
            accessible={true}
            accessibilityLabel={ai_troubleshoot_test_ids.history}
            // Picking a work order: back to the list of conversations.
            onPress={() => (historyVisible ? back() : go(AiView.HISTORY))}
            hitSlop={10}
            style={[styles.headerBtn, historyVisible && styles.headerBtnOn]}
          >
            <HistoryIcon width={24} height={24} />
          </Pressable>
        ) : null}
        <Pressable
          testID={ai_troubleshoot_test_ids.panel_close}
          accessible={true}
          accessibilityLabel={ai_troubleshoot_test_ids.panel_close}
          onPress={close}
          hitSlop={10}
        >
          <CloseXIcon width={24} height={24} />
        </Pressable>
      </View>
      {context.label && !historyVisible ? (
        <Text style={styles.subtitle}>{context.label}</Text>
      ) : null}
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {historyVisible ? (
          renderHistory()
        ) : picking ? (
          <AiWorkOrderPicker onPick={wo => onPickWorkOrder?.(wo)} onJustAsk={canChat ? justAsk : undefined} />
        ) : (
          <AiTroubleshootSection {...sectionProps} part="body" />
        )}
      </ScrollView>
    </>
  );

  return (
    <>
      <Pressable
        testID={ai_troubleshoot_test_ids.fab}
        accessible={true}
        accessibilityLabel={ai_troubleshoot_test_ids.fab}
        onPress={open}
        style={styles.fab}
        hitSlop={6}
      >
        <MoleculeIcon width={ICON_SIZE} height={ICON_SIZE} />
      </Pressable>

      <AiTroubleshootSection
        {...sectionProps}
        part="chat"
        panelOpen={panelOpen}
        panelView={panelView}
        onPanelClose={close}
        onBack={back}
        openAnimation={openAnimation}
      />
    </>
  );
};

// A work order picked in the assistant away from any record, as the context a
// work order screen would register for it. Its fields and equipment are read
// from the device by useAiTroubleshoot (as for a just-created work order).
const pickedWorkOrderContext = wo => ({
  key: `work_order_${wo.workOrderId}`,
  scope: 'workOrder',
  label: wo.customerName || wo.name,
  equipmentList: [],
  workOrderId: wo.workOrderId,
  customerNumber: wo.customerId,
  workOrderName: wo.name,
});

const AiAssistant = ({ navigation }) => {
  const registered = useCurrentAiContext();
  const isPasscodeVerified = useGlobalSessionStore(state => state.isPasscodeVerified);
  const isConnected = useIsConnected();
  const { subscribedPackages } = UseAppContext();
  // A work order picked from the assistant's own list, until the assistant is
  // closed. A screen's own record still wins.
  const [picked, setPicked] = React.useState(null);
  // Back from a picked work order's diagnosis: the picker again (and Back
  // from there, the conversations), in the session about no record.
  const [resume, setResume] = React.useState(null);
  const clearPicked = React.useCallback(() => setPicked(null), []);
  const clearResume = React.useCallback(() => setResume(null), []);
  const backToPicker = React.useCallback(() => {
    setPicked(null);
    setResume({ view: AiView.PICKER, stack: [AiView.HISTORY] });
  }, []);
  const canViewAi = useRolePermission('aiAssistant.view');
  // Out of the way of the Reset/Cancel/Save row while the work order list is reordered.
  const isReorderingList = useWoListOrderStore(state => state.isReordering);
  // Signed in, online, the sponsor is on the AI package, and this role may see
  // the assistant at all - the same gate as every other AI entry point.
  if (!isPasscodeVerified || !isConnected || !subscribedPackages?.hasAI || !canViewAi || isReorderingList) return null;
  const context = registered ?? picked ?? NO_RECORD;
  const isPicked = !registered && !!picked;
  const isResumed = !registered && !picked && !!resume;
  return (
    <AiAssistantSession
      key={context.key}
      context={context}
      navigation={navigation}
      subscribedPackages={subscribedPackages}
      onPickWorkOrder={wo => {
        setResume(null);
        setPicked(pickedWorkOrderContext(wo));
      }}
      initialView={isPicked ? AiView.INTRO : isResumed ? resume.view : AiView.CLOSED}
      initialBackStack={isResumed ? resume.stack : []}
      onBackFromStart={isPicked ? backToPicker : undefined}
      onDismiss={isPicked ? clearPicked : isResumed ? clearResume : undefined}
    />
  );
};

export default AiAssistant;

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 12,
    bottom: FAB_BOTTOM,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: Colors.black,
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    zIndex: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.TXTINPT,
  },
  title: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    fontSize: theme.fontSize.lg,
    color: Colors.black,
    fontFamily: theme.fontFamily.black,
  },
  subtitle: {
    paddingHorizontal: 16,
    paddingTop: 8,
    fontSize: theme.fontSize.sm,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
  },
  body: {
    padding: 16,
    paddingBottom: 32,
    width: '100%',
    maxWidth: AI_CONTENT_MAX_WIDTH,
    alignSelf: 'center',
  },
  headerBtn: {
    padding: 4,
    borderRadius: 6,
  },
  headerBtnOn: {
    backgroundColor: Colors.bgColor,
  },
  sectionLabel: {
    fontSize: theme.fontSize.md,
    color: Colors.black,
    fontFamily: theme.fontFamily.bold,
    marginBottom: 8,
  },
  hint: {
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
    marginBottom: 12,
  },
  historyRow: {
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  historyMeta: {
    fontSize: theme.fontSize.xs,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
  },
  historyText: {
    marginTop: 4,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
  },
});
