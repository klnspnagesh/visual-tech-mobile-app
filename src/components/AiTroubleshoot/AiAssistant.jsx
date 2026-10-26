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
import { Modal, View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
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
import { getRolePermission } from '../../utils/rolePermissions';

// Off any record: history only, nothing to diagnose.
const NO_RECORD = { key: 'no_record', scope: 'none', equipmentList: [] };

const FAB_SIZE = 56;
// Just above the bottom tab bar (49 high), in the corner.
const FAB_BOTTOM = 60;
// Content width on tablets: readable lines instead of edge to edge.
export const AI_CONTENT_MAX_WIDTH = 760;
const ICON_SIZE = 26;

const AiAssistantSession = ({ context, navigation, subscribedPackages }) => {
  const controller = useAiTroubleshoot({
    workOrder: context.workOrder,
    equipmentList: context.equipmentList || [],
    workOrderId: context.workOrderId,
    scope: context.scope,
    customerId: context.customerId,
  });
  const [panelOpen, setPanelOpen] = React.useState(false);
  // The conversation replaces the panel while it is open; closing it closes
  // the assistant (one tap back to the screen). One modal at a time: the
  // keyboard handling does not reach a modal opened inside another.
  const [chatOpen, setChatOpen] = React.useState(false);
  // While a linked record is being found or downloaded: what the chat says.
  const [linkStatus, setLinkStatus] = React.useState('');
  const setConversationOpen = React.useCallback(next => {
    setChatOpen(next);
    if (next) setPanelOpen(false);
  }, []);

  const hasRecord = context.key !== NO_RECORD.key;
  // History is the panel's whole content off a record, and a toggle on one.
  const [showHistory, setShowHistory] = React.useState(false);
  const historyVisible = showHistory || !hasRecord;
  const { loadHistory } = controller;
  React.useEffect(() => {
    if (panelOpen && historyVisible) loadHistory();
  }, [panelOpen, historyVisible, loadHistory]);

  // Off a record: the history. On one: straight into this user's latest
  // conversation about it, or a new one when there is none yet.
  const open = async () => {
    if (!hasRecord) {
      setPanelOpen(true);
      return;
    }
    if (controller.stage !== AiStages.INTRO) {
      setConversationOpen(true);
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
      setConversationOpen(true);
    } else {
      newChat(record?.equipmentList);
    }
  };

  // A fresh conversation about this record. With several pieces of equipment
  // the panel asks which one first; otherwise straight to describing it.
  // `freshEquipment`: the list just read by open(), which this render's
  // controller does not have yet.
  const newChat = freshEquipment => {
    controller.reset();
    setShowHistory(false);
    const equipment =
      Array.isArray(freshEquipment) && freshEquipment.length ? freshEquipment : controller.equipmentList || [];
    if (context.scope !== 'customer' && equipment.length > 1) {
      setChatOpen(false);
      setPanelOpen(true);
    } else {
      setConversationOpen(true);
    }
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
    if (opened) {
      setChatOpen(false);
      setPanelOpen(false);
    }
  };

  // Generate Workflow: for a conversation about a work order, with or without
  // a piece of equipment (wherever it was opened from), for a user who may add workflows
  // to a work order. On success, when that work order is the one on screen,
  // the assistant closes and its Workflows tab opens on the new workflow;
  // otherwise the conversation stays open with its "Open work order" link.
  const canGenerate =
    controller.canGenerateWorkflow &&
    getRolePermission('workOrders.details.tabs.workflows.create');
  // The conversation stays open and shows the new workflow (name and steps)
  // with a link to the work order's Workflows tab.
  const generateWorkflow = async () => {
    await controller.generateWorkflow();
  };

  // From inside a conversation: back to the list of all of them.
  const showHistoryFromChat = () => {
    setChatOpen(false);
    setShowHistory(true);
    setPanelOpen(true);
  };

  const openFromHistory = session => {
    controller.openSession(session);
    setShowHistory(false);
    setConversationOpen(true);
  };

  const renderHistory = () => (
    <View>
      <Text style={styles.sectionLabel}>Your conversations</Text>
      {!hasRecord ? (
        <Text style={styles.hint}>
          Tap + to ask anything, or open a work order or a piece of equipment to diagnose it.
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
            onPress={() => openFromHistory(session)}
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
    onChatOpenChange: setConversationOpen,
    onNewChat: newChat,
    onShowHistory: showHistoryFromChat,
    onOpenLink: openLink,
    linkStatus,
    onGenerateWorkflow: canGenerate ? generateWorkflow : undefined,
    onRenameWorkflow: getRolePermission('workOrders.details.tabs.workflows.create')
      ? controller.renameWorkflow
      : undefined,
  };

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

      <Modal
        visible={panelOpen}
        animationType="slide"
        statusBarTranslucent
        navigationBarTranslucent
        supportedOrientations={['portrait', 'landscape']}
        onRequestClose={() => setPanelOpen(false)}
      >
        <SafeAreaProvider>
          <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
            <View style={styles.header}>
              <MoleculeIcon width={24} height={24} />
              <Text style={styles.title} numberOfLines={1}>
                AI Assistant
              </Text>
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
              {hasRecord ? (
                <Pressable
                  testID={ai_troubleshoot_test_ids.history}
                  accessible={true}
                  accessibilityLabel={ai_troubleshoot_test_ids.history}
                  onPress={() => setShowHistory(v => !v)}
                  hitSlop={10}
                  style={[styles.headerBtn, showHistory && styles.headerBtnOn]}
                >
                  <HistoryIcon width={24} height={24} />
                </Pressable>
              ) : null}
              <Pressable
                testID={ai_troubleshoot_test_ids.panel_close}
                accessible={true}
                accessibilityLabel={ai_troubleshoot_test_ids.panel_close}
                onPress={() => setPanelOpen(false)}
                hitSlop={10}
              >
                <CloseXIcon width={24} height={24} />
              </Pressable>
            </View>
            {context.label && !historyVisible ? (
              <Text style={styles.subtitle}>{context.label}</Text>
            ) : null}
            <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
              {historyVisible ? renderHistory() : <AiTroubleshootSection {...sectionProps} part="body" />}
            </ScrollView>
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>

      <AiTroubleshootSection {...sectionProps} part="chat" />
    </>
  );
};

const AiAssistant = ({ navigation }) => {
  const registered = useCurrentAiContext();
  const isPasscodeVerified = useGlobalSessionStore(state => state.isPasscodeVerified);
  const isConnected = useIsConnected();
  const { subscribedPackages } = UseAppContext();
  // Signed in, online, and the sponsor is on the AI package - the same gate as
  // every other AI entry point.
  if (!isPasscodeVerified || !isConnected || !subscribedPackages?.hasAI) return null;
  const context = registered ?? NO_RECORD;
  return (
    <AiAssistantSession
      key={context.key}
      context={context}
      navigation={navigation}
      subscribedPackages={subscribedPackages}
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
  },
  title: {
    flex: 1,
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
