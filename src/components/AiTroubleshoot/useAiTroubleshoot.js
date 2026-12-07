// State for the AI troubleshooting flow on the work order and equipment detail
// screens. Kept out of the modal so the screens can open it from anywhere and
// the modal stays presentation only.
//
// The flow is: read the record -> AI answers in plain text and the tech talks
// it through -> the tech decides what to do (today: build a workflow; pick a
// cause -> AI proposes a workflow out of steps that already exist -> tech
// reviews it -> commit). Nothing is written to the work order until that last
// step, so backing out at any point leaves the record untouched.

import { useCallback, useEffect, useRef, useState } from 'react';
import RNFS from 'react-native-fs';
import ImageResizer from 'react-native-image-resizer';
import {
  diagnoseEquipmentProblem,
  composeTroubleshootingWorkflow,
  createTroubleshootingWorkflow,
  sendTroubleshootChat,
  getTroubleshootChat,
  getConversationWorkflow,
  editConversationWorkflow,
  recordTroubleshootFiles,
  getTroubleshootSessions,
  startTroubleshootSession,
  renameAiWorkflow,
  saveTroubleshootingWorkflowTemplate,
  suggestConversationParts,
} from '../../services/AIServices';
import { getStepsByIds } from '../../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import { insertWorkflowData, downloadFormAttributeByWorkOrder } from '../../services/WorkFlowService';
import { EventRegister } from 'react-native-event-listeners';
import { useWorkOrderListStore } from '../../screens/workorder/Store/WorkOrderListStore';
import { processStepInstructionAttachments } from '../../services/AttachmentServices';
import { localdbStepSummary } from '../../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import { localdbStepChoice } from '../../sqlDatabase/LocalDbComponents/DbWorkFlowStepChoice';
import useAiToolLoop from './useAiToolLoop';
import { readDataplatePhoto } from './tools/readDataplatePhoto';
import {
  addSuggestedParts,
  findDeviceParts,
  withDeviceStock,
  loadAiAddedParts,
} from './tools/suggestedParts';
import usePartsStore from '../../store/PartsStore';
import { getRecentRecords } from '../../store/AiAssistantStore';
import {
  findConversationWorkOrders,
  searchServerWorkOrders,
  prepareWorkOrderCandidate,
} from './tools/conversationWorkOrders';
import db from '../../sqlDatabase/SqliteMainDb';
import { getRolePermission } from '../../utils/rolePermissions';
import { uploadTransactions } from '../../services/TransactionUploader';
import { getTransactions } from '../../services/DbInteractor';
import { downloadWorkOrderWorkflows } from '../../services/WorkOrderService';
import { localdbMultiplePdfs } from '../../sqlDatabase/LocalDbComponents/DbMultiplePdfs';
import { renameText } from '../../Hooks/usePageNames';

// The work order's number (what the workflow download asks for).
const interfaceNumberOf = workOrderId =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT interface_number FROM work_order WHERE work_order_id = ? LIMIT 1',
        [workOrderId],
        (_tx, res) => resolve(res.rows.length ? res.rows.item(0).interface_number : null),
        () => {
          resolve(null);
          return false;
        },
      );
    });
  });

// After a refine: the work order steps and workflow steps the server removed.
// Only steps with nothing recorded are ever removed there.
const removeRefinedSteps = (woStepIds = [], stepIds = []) =>
  new Promise(resolve => {
    db.transaction(
      tx => {
        (woStepIds || []).forEach(id =>
          tx.executeSql('DELETE FROM work_order_workflow_step WHERE work_order_workflow_step_id = ?', [String(id)]),
        );
        (stepIds || []).forEach(id => {
          tx.executeSql('DELETE FROM workflow_step_choice WHERE workflow_step_id = ?', [id]);
          tx.executeSql('DELETE FROM workflow_step WHERE workflow_step_id = ?', [id]);
        });
      },
      () => resolve(),
      () => resolve(),
    );
  });

// A new AI workflow's step rows, given the details the Workflows tab draws a
// step from when the create response left them out: the step's template
// (attribute) and its choices (choice_attribute). Rows that already have them
// are left alone.
const fillMissingStepDetails = (workflowData = [], templateSteps = [], templateChoices = []) => {
  const templates = new Map((templateSteps || []).map(s => [Number(s?.workflow_step_id), s]));
  const rows = (workflowData || []).flatMap(wf => wf?.Steps ?? []);
  if (!rows.length || !templates.size) return Promise.resolve();
  return new Promise(resolve => {
    db.transaction(
      tx => {
        rows.forEach(row => {
          const template = templates.get(Number(row?.workflow_step_id));
          if (!template || !row?.work_order_workflow_step_id) return;
          const choices = (templateChoices || []).filter(
            c => Number(c?.workflow_step_id) === Number(row.workflow_step_id),
          );
          tx.executeSql(
            `UPDATE work_order_workflow_step
                SET attribute = CASE WHEN attribute IS NULL OR attribute IN ('', '[]', 'null') THEN ? ELSE attribute END,
                    choice_attribute = CASE WHEN choice_attribute IS NULL OR choice_attribute IN ('', '[]', 'null') THEN ? ELSE choice_attribute END
              WHERE work_order_workflow_step_id = ?`,
            [JSON.stringify([template]), JSON.stringify(choices), String(Math.trunc(Number(row.work_order_workflow_step_id)))],
          );
        });
      },
      error => {
        console.error('[AI] filling step details failed:', error);
        resolve();
      },
      () => resolve(),
    );
  });
};

// Stages, in the order they happen. The modal renders off this rather than off
// a pile of booleans, which is what keeps "loading" and "has a result" from
// ever being true at the same time.
// Sent when the AI adds a workflow to a work order: { workOrderId }.
export const AI_WORKFLOW_ADDED_EVENT = 'AI_WORKFLOW_ADDED';

// Updating the conversation's existing AI workflow in place ("Update existing
// workflow") is on hold: while false, Generate always adds a new workflow to
// the work order and never asks the server to replace or refine one.
const AI_WORKFLOW_UPDATE_ENABLED = false;

export const AiStages = {
  INTRO: 'intro',
  DIAGNOSING: 'diagnosing',
  // The diagnosis came back as text and the conversation is open. Nothing is
  // built until the technician asks for it.
  CONVERSATION: 'conversation',
  CAUSES: 'causes',
  COMPOSING: 'composing',
  PREVIEW: 'preview',
  COMMITTING: 'committing',
  // Naming and saving the checklist as a reusable workflow. Separate from
  // COMMITTING because the two are different outcomes: one puts the steps on
  // this work order, the other adds a choice to everybody's workflow list.
  SAVING_TEMPLATE: 'savingTemplate',
  DONE: 'done',
  TEMPLATE_SAVED: 'templateSaved',
};

// Photos go to the AI as base64 in a JSON body, so each is shrunk first. 2048 /
// 80% matches what the dataplate scan sends and keeps detail a tech would point
// at. Capped at a handful: past that the request grows without the AI seeing
// anything new.
const AI_IMAGE_MAX_SIDE = 2048;
const AI_IMAGE_QUALITY = 80;
const AI_IMAGE_LIMIT = 4;

const isImage = att =>
  String(att?.file_type || att?.attachment_type || '')
    .toLowerCase()
    .startsWith('image');

const attachmentKey = att =>
  String(
    att?.attachment_name ?? att?.file_name ?? att?.filename ?? att?.id ?? '',
  );

const toBase64ForAi = async att => {
  const source = att?.local_path || att?.original_file_path;
  if (!source) return null;
  try {
    const resized = await ImageResizer.createResizedImage(
      source,
      AI_IMAGE_MAX_SIDE,
      AI_IMAGE_MAX_SIDE,
      'JPEG',
      AI_IMAGE_QUALITY,
    );
    const path = (resized?.path || resized?.uri || '').replace('file://', '');
    try {
      return await RNFS.readFile(path, 'base64');
    } finally {
      RNFS.unlink(path).catch(() => {});
    }
  } catch (err) {
    console.error('[AI] could not read attachment for diagnosis:', err);
    return null;
  }
};

// The work order and its equipment as this device's database has them, for a
// screen whose context arrived without them (see useAiTroubleshoot).
const readWorkOrderRecord = workOrderId =>
  new Promise(resolve => {
    const record = { workOrder: null, equipmentList: [] };
    db.readTransaction(
      tx => {
        tx.executeSql(
          'SELECT * FROM work_order WHERE CAST(work_order_id AS INTEGER) = CAST(? AS INTEGER) LIMIT 1',
          [workOrderId],
          (_tx, res) => {
            record.workOrder = res.rows.length ? res.rows.item(0) : null;
          },
        );
        tx.executeSql(
          `SELECT e.* FROM work_order_equipment we JOIN equipment e ON e.equipment_id = we.equipment_id
            WHERE CAST(we.work_order_id AS INTEGER) = CAST(? AS INTEGER)`,
          [workOrderId],
          (_tx, res) => {
            for (let i = 0; i < res.rows.length; i++) record.equipmentList.push(res.rows.item(i));
          },
        );
      },
      () => resolve(record),
      () => resolve(record),
    );
  });

const NO_EQUIPMENT = [];

const useAiTroubleshoot = ({
  workOrder: screenWorkOrder,
  equipmentList: screenEquipmentList = NO_EQUIPMENT,
  workOrderId,
  onCommitted,
  // Where conversations and their files belong: the work order, or the
  // equipment record (chatting from the equipment screen), the customer, or
  // 'none' (away from any record). Defaults to the work order when there is one.
  scope,
  customerId,
  // The sponsor has the Parts package: the AI may offer parts to add.
  partsEnabled = false,
}) => {
  const onCustomer = scope === 'customer';
  const onNoRecord = scope === 'none';
  const onEquipment =
    !onCustomer && !onNoRecord && (scope === 'equipment' || !workOrderId);

  // A work order just created opens before the work order list's store has
  // it, so its screen hands over no work order fields and no equipment, and
  // the AI would diagnose from nothing. Read them from the device's database
  // instead (again when the assistant opens: the rows land moments after).
  const [dbRecord, setDbRecord] = useState(null);
  const needsDbRecord =
    !!workOrderId && !onCustomer && !onNoRecord && !onEquipment &&
    (!screenWorkOrder || screenEquipmentList.length === 0);
  // Returns what it read (null when the screen's context is complete).
  const refreshRecord = useCallback(async () => {
    if (!needsDbRecord) return null;
    const record = await readWorkOrderRecord(workOrderId);
    setDbRecord(record);
    return record;
  }, [needsDbRecord, workOrderId]);
  useEffect(() => {
    refreshRecord();
  }, [refreshRecord]);
  const workOrder = screenWorkOrder ?? dbRecord?.workOrder ?? undefined;
  const equipmentList =
    screenEquipmentList.length > 0 ? screenEquipmentList : dbRecord?.equipmentList ?? NO_EQUIPMENT;
  const [stage, setStage] = useState(AiStages.INTRO);
  const [error, setError] = useState('');

  // Which piece of equipment the diagnosis is about. With only one in scope (a
  // work order with one unit, or the equipment screen itself) it is that one and
  // the tech never sees a choice; with several there is no safe guess, so the
  // intro asks. Derived rather than seeded in state: the list arrives after the
  // first render, so a one-time initial value would stay null.
  const [pickedEquipment, setEquipment] = useState(null);
  const equipment =
    pickedEquipment ?? (equipmentList.length === 1 ? equipmentList[0] : null);

  // Work order attachments added from this section, in the order they were
  // added. They are real attachments on the work order (and its customer); the
  // section only remembers which ones to show here and send to the AI.
  const [attachments, setAttachments] = useState([]);
  const [technicianNote, setTechnicianNote] = useState('');

  // Returned by the diagnose call and carried through the rest of the flow, so
  // the workflow and the eventual resolution hang off the exact answer that
  // produced them.
  const [sessionId, setSessionId] = useState(null);

  const [summary, setSummary] = useState('');
  const [fieldNotes, setFieldNotes] = useState([]);
  const [causes, setCauses] = useState([]);
  const [selectedCause, setSelectedCause] = useState(null);

  const [workflowLabel, setWorkflowLabel] = useState('');
  const [steps, setSteps] = useState([]);
  // The AI's diagnostic tree for the proposed steps (answers that open
  // follow-up steps). Sent only while the top level is still as proposed.
  const [stepTree, setStepTree] = useState([]);
  // Steps the AI asked for that this device has not synced. Surfaced rather
  // than dropped silently - a gap in a diagnostic sequence is something the
  // tech needs to know about before they start working through it.
  const [missingStepIds, setMissingStepIds] = useState([]);

  // The workflow this checklist was saved as, once it has been.
  const [savedTemplate, setSavedTemplate] = useState(null);

  // Follow-up chat about this diagnosis. The server keeps the conversation;
  // this is the copy on screen. Answers are always short (the server's rule);
  // the technician asks in their message when they want more.
  const [chatMessages, setChatMessages] = useState([]);
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState('');
  const [sessionCost, setSessionCost] = useState(null);
  // Photos added in the conversation for the next message. Each is already a
  // work order attachment (saved by the picker); this is what goes to the AI.
  const [pendingPhotos, setPendingPhotos] = useState([]);
  // Bumped to (re)load the conversation for sessionId, so reopening the one
  // already showing still fetches it.
  const [chatReload, setChatReload] = useState(0);
  const [chatLoading, setChatLoading] = useState(false);
  // The work order, equipment and customer this conversation is tied to, as
  // links the user may open.
  const [recordLinks, setRecordLinks] = useState([]);
  // The work order and equipment the conversation itself is about, so actions
  // on it work wherever it was opened from (history, another screen).
  const [sessionRecord, setSessionRecord] = useState(null);
  // Latest generateWorkflow, for the chat to call when the AI asks the app to
  // build or revise the workflow (it is defined after sendChat).
  const generateRef = useRef(null);
  // One build at a time: a second tap, or the AI asking while one runs,
  // would otherwise add a second workflow.
  const generating = useRef(false);
  // Set when this device just created the session and already holds its
  // messages, so the load does not replace them mid-send.
  const skipNextLoad = useRef(false);
  // A conversation tied to no work order: the work orders on this device it
  // mentions, offered when a workflow is to be built, and the one picked.
  const [workOrderChoice, setWorkOrderChoice] = useState(null);
  const [pickedTarget, setPickedTarget] = useState(null);

  // The AI's calls to this device (local data lookups, actions the technician
  // approves). They default to the conversation's own work order and
  // equipment, else the screen's; read through a ref because a call finishes
  // after renders that may have moved on.
  const toolContext = useRef({});
  toolContext.current = {
    sessionId,
    workOrderId: sessionRecord?.workOrderId ?? workOrderId ?? pickedTarget?.workOrderId,
    equipment: sessionRecord?.equipment ?? equipment ?? pickedTarget?.equipment,
    customerId,
  };
  const getToolContext = useCallback(() => toolContext.current, []);

  // Parts the AI picked for the work order, shown as a card for the
  // technician to confirm: { status: 'loading' | 'ready' | 'saving' | 'saved',
  // workOrderId, parts, note, error, result }. Nothing is added until they do.
  const [partsSuggestion, setPartsSuggestion] = useState(null);
  const canSuggestParts =
    partsEnabled &&
    getRolePermission('aiAssistant.parts.suggest') &&
    getRolePermission('parts.cart.add') &&
    getRolePermission('parts.cart.save');
  const suggestPartsRef = useRef(null);
  suggestPartsRef.current = async terms => {
    const { sessionId: activeSession, workOrderId: targetWorkOrderId } = toolContext.current;
    if (!canSuggestParts || !activeSession) return;
    setPartsSuggestion({ status: 'loading', parts: [], terms });
    const deviceCandidates = await findDeviceParts(terms);
    const result = await suggestConversationParts(activeSession, {
      workOrderId: targetWorkOrderId,
      terms,
      deviceCandidates,
    });
    if (!result.success) {
      setPartsSuggestion({ status: 'ready', parts: [], terms, error: result.error });
      return;
    }
    const parts = await withDeviceStock(result.data?.parts || []);
    setPartsSuggestion({
      status: 'ready',
      workOrderId: result.data?.work_order_id ?? targetWorkOrderId,
      parts,
      terms,
      note: result.data?.note || '',
    });
  };
  // Tick a part on or off, or change its quantity.
  const updateSuggestedPart = useCallback((partNumber, patch) => {
    setPartsSuggestion(prev =>
      prev
        ? { ...prev, parts: prev.parts.map(p => (p.part_number === partNumber ? { ...p, ...patch } : p)) }
        : prev,
    );
  }, []);
  const saveSuggestedParts = useCallback(async () => {
    const current = partsSuggestion;
    if (!current || current.status !== 'ready') return false;
    setPartsSuggestion({ ...current, status: 'saving', error: '' });
    const outcome = await addSuggestedParts(current.workOrderId, current.parts, sessionId);
    setPartsSuggestion(
      outcome.ok
        ? { ...current, status: 'saved', result: outcome }
        : { ...current, status: 'ready', error: outcome.error },
    );
    return outcome.ok;
  }, [partsSuggestion, sessionId]);
  const dismissPartsSuggestion = useCallback(() => setPartsSuggestion(null), []);
  // Picks belong to one conversation.
  useEffect(() => setPartsSuggestion(null), [sessionId]);

  // The parts the AI added in this conversation still on the work order (see
  // loadAiAddedParts), reloaded when the conversation changes and whenever
  // parts change on a work order (an add from here, the Registry tab, ...).
  const [aiAddedParts, setAiAddedParts] = useState([]);
  const partsChangeSignal = usePartsStore(state => state.partsChangeSignal);
  useEffect(() => setAiAddedParts([]), [sessionId]);
  useEffect(() => {
    if (!sessionId || !canSuggestParts) return undefined;
    let current = true;
    loadAiAddedParts(sessionId, interfaceNumberOf).then(list => {
      if (current) setAiAddedParts(list);
    });
    return () => {
      current = false;
    };
  }, [sessionId, canSuggestParts, partsChangeSignal]);

  // Every AI answer, from a message or from tool results.
  const onAiReply = useCallback(data => {
    setSessionCost(data?.session_cost_usd ?? null);
    // The technician agreed and the AI asked the app to build it: the same
    // as tapping Generate Workflow, for users who may add workflows.
    if (
      data?.action === 'build_workflow' &&
      getRolePermission('aiAssistant.generateWorkflow')
    ) {
      generateRef.current?.();
    }
    // The AI named the parts needed: look them up and show the picks.
    if (Array.isArray(data?.suggest_parts?.terms) && data.suggest_parts.terms.length > 0) {
      suggestPartsRef.current?.(data.suggest_parts.terms);
    }
  }, []);
  const toolLoop = useAiToolLoop({
    setChatMessages,
    setChatBusy,
    setChatError,
    getContext: getToolContext,
    onReply: onAiReply,
  });

  // Earlier conversations: this work order's on the work order screen, the
  // equipment's (from any work order) on the equipment screen.
  const [pastSessions, setPastSessions] = useState([]);
  const scopeEquipmentId = onEquipment
    ? equipmentList[0]?.equipment_id ?? null
    : null;
  const scopeWorkOrderId =
    onEquipment || onCustomer || onNoRecord ? null : workOrderId;
  const scopeCustomerId = onCustomer ? customerId ?? null : null;
  const [pastSessionsLoaded, setPastSessionsLoaded] = useState(false);
  const loadPastSessions = useCallback(async () => {
    if (!scopeWorkOrderId && !scopeEquipmentId && !scopeCustomerId) {
      setPastSessionsLoaded(true);
      return [];
    }
    const result = await getTroubleshootSessions({
      workOrderId: scopeWorkOrderId,
      equipmentId: scopeEquipmentId,
      customerId: scopeCustomerId,
    });
    const sessions = result.success ? result.data?.sessions || [] : [];
    if (result.success) setPastSessions(sessions);
    setPastSessionsLoaded(true);
    return sessions;
  }, [scopeWorkOrderId, scopeEquipmentId, scopeCustomerId]);
  useEffect(() => {
    loadPastSessions();
  }, [loadPastSessions]);

  // Every conversation this user has had, from anywhere in the app.
  const [historySessions, setHistorySessions] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    const result = await getTroubleshootSessions({ limit: 50 });
    setHistoryLoading(false);
    if (result.success) setHistorySessions(result.data?.sessions || []);
  }, []);

  const resetState = useCallback(() => {
    setStage(AiStages.INTRO);
    setError('');
    setEquipment(null);
    setAttachments([]);
    setTechnicianNote('');
    setSessionId(null);
    setSummary('');
    setFieldNotes([]);
    setCauses([]);
    setSelectedCause(null);
    setWorkflowLabel('');
    setSteps([]);
    setStepTree([]);
    setMissingStepIds([]);
    setSavedTemplate(null);
    setChatMessages([]);
    setChatError('');
    setSessionCost(null);
    setPendingPhotos([]);
    setRecordLinks([]);
    setSessionRecord(null);
  }, []);

  // Starting over. The conversation itself is kept on the server (history).
  const startOver = useCallback(() => {
    resetState();
  }, [resetState]);

  // From WorkOrderAttachmentPicker, once per uploaded file. Shaped like the
  // records the attachment strip and the library already use.
  const addAttachment = useCallback(
    ({ attachmentRecord, localPath, sasUrl }) => {
      if (!attachmentRecord) return;
      setAttachments(prev => [
        ...prev,
        {
          ...attachmentRecord,
          file_path: attachmentRecord?.path_url,
          original_file_path: localPath || sasUrl,
          local_path: localPath,
          id: attachmentRecord?.attachment_id,
        },
      ]);
    },
    [],
  );

  // A photo for the next chat message, from WorkOrderAttachmentPicker.
  const addChatPhoto = useCallback(
    ({ attachmentRecord, localPath, sasUrl }) => {
      if (!attachmentRecord) return;
      setPendingPhotos(prev => [
        ...prev,
        {
          ...attachmentRecord,
          original_file_path: localPath || sasUrl,
          local_path: localPath,
          id: attachmentRecord?.attachment_id,
        },
      ]);
    },
    [],
  );

  // Takes it off the next message only; it stays on the work order.
  // Photos in a conversation tied to no work order (WorkOrderAttachmentPicker's
  // onPicked, which uploads nothing): kept
  // on the device, sent to the AI with the next message, and read for a
  // dataplate whose serial and model the "which work order?" lookup uses.
  const addLocalChatPhotos = useCallback(async paths => {
    // The photo is added whether or not a dataplate could be read from it.
    const readPlate = async path => {
      try {
        return await readDataplatePhoto(path);
      } catch (err) {
        console.error('[AI] reading the photo failed:', err?.message);
        return null;
      }
    };
    const photos = await Promise.all(
      (paths || []).map(async (path, i) => ({
        attachment_name: `ai_local_${Date.now()}_${i}`,
        local_path: path,
        original_file_path: path,
        file_type: 'image/jpeg',
        local_only: true,
        dataplate: await readPlate(path),
      })),
    );
    setPendingPhotos(prev => [...prev, ...photos].slice(0, AI_IMAGE_LIMIT));
  }, []);

  const removeChatPhoto = useCallback(key => {
    setPendingPhotos(prev =>
      prev.filter(p => attachmentKey(p) !== String(key ?? '')),
    );
  }, []);

  // From the strip's delete flow, after the attachment itself was deleted.
  const removeAttachment = useCallback(attachName => {
    const key = String(attachName ?? '');
    if (!key) return;
    setAttachments(prev => prev.filter(att => attachmentKey(att) !== key));
  }, []);

  // Stage 1. Everything it sends is read off the record already on screen, so
  // this runs with no input from the tech at all. The tech's description, when
  // there is one, is typed into the conversation and arrives as `note`; it is
  // the first message, and the diagnosis is the reply to it.
  const runDiagnosis = useCallback(
    async (note = technicianNote) => {
      if (!equipment) {
        setError('Pick the equipment this problem is on.');
        return false;
      }
      if (!getRolePermission('aiAssistant.chat')) return false;

      const text = String(note || '').trim();
      setTechnicianNote(text);
      setError('');
      setChatError('');
      setChatMessages(
        text ? [{ message_id: 'note', role: 'user', content: text }] : [],
      );
      setStage(AiStages.DIAGNOSING);

      const images = (
        await Promise.all(
          attachments
            .filter(isImage)
            .slice(0, AI_IMAGE_LIMIT)
            .map(toBase64ForAi),
        )
      ).filter(Boolean);

      const result = await diagnoseEquipmentProblem({
        workOrderId,
        workOrder,
        equipment,
        technicianNote: text,
        base64Images: images,
      });

      if (!result.success) {
        setError(result.error);
        setChatError(result.error);
        setChatMessages([]);
        setStage(AiStages.INTRO);
        return false;
      }

      const newSessionId = result.data?.troubleshoot_session_id ?? null;
      setSessionId(newSessionId);
      if (newSessionId && attachments.length > 0) {
        recordTroubleshootFiles(newSessionId, {
          attachmentIds: attachments.map(a => a.attachment_id),
        });
      }
      setSummary(result.data?.summary || '');
      setFieldNotes(result.data?.field_notes || []);
      setCauses(result.data?.causes || []);
      // The first answer is text: it opens the conversation.
      const reply = result.data?.reply || result.data?.summary || '';
      setChatMessages(prev => [
        ...prev,
        ...(reply
          ? [
              {
                message_id: result.data?.message_id ?? 'opening',
                role: 'model',
                content: reply,
              },
            ]
          : []),
      ]);
      setStage(AiStages.CONVERSATION);
      loadPastSessions();
      return true;
    },
    [
      workOrderId,
      workOrder,
      equipment,
      technicianNote,
      attachments,
      loadPastSessions,
    ],
  );

  // Reopen an earlier conversation and carry on from where it stopped. The
  // messages and causes load with the session (the effect below).
  const openSession = useCallback(
    session => {
      const id = session?.troubleshoot_session_id;
      if (!id) return;
      resetState();
      const match = equipmentList.find(
        e => Number(e?.equipment_id) === Number(session?.equipment_id),
      );
      if (match) setEquipment(match);
      setSessionId(id);
      setChatReload(n => n + 1);
      setStage(AiStages.CONVERSATION);
    },
    [resetState, equipmentList],
  );

  // Stage 2. The proposed steps are resolved against the local library before
  // anything is shown, so the preview only ever lists steps that will really
  // render.
  const chooseCause = useCallback(
    async (cause, target) => {
      setError('');
      setSelectedCause(cause);
      setStage(AiStages.COMPOSING);

      const result = await composeTroubleshootingWorkflow({
        workOrderId: target?.workOrderId ?? workOrderId,
        workOrder,
        equipment: target?.equipment ?? equipment,
        cause,
        troubleshootSessionId: sessionId,
      });

      if (!result.success) {
        setError(result.error);
        setStage(AiStages.CAUSES);
        return;
      }

      const proposed = result.data?.steps || [];
      // Library steps the AI reused are resolved against this device's copy;
      // steps it wrote do not exist yet (the server creates them with the
      // workflow), so they are carried as they are, keyed by position.
      const { steps: localSteps, missingIds } = await getStepsByIds(
        proposed.map(s => s?.workflow_step_id).filter(id => id != null),
      );
      const localById = new Map(localSteps.map(s => [Number(s.workflow_step_id), s]));

      const label =
        result.data?.workflow_label || cause?.title || 'AI Troubleshooting';
      const built = proposed
        .map((p, i) => {
          if (p?.workflow_step_id == null) {
            return {
              workflow_step_id: `new-${i}`,
              step_name: p?.step_name || 'Step',
              step_type: p?.step_type || '',
              ai_reason: p?.reason || '',
              ai_new: true,
            };
          }
          const local = localById.get(Number(p.workflow_step_id));
          return local ? { ...local, ai_reason: p?.reason || '' } : null;
        })
        .filter(Boolean);
      setWorkflowLabel(label);
      setSteps(built);
      const tree = Array.isArray(result.data?.tree) ? result.data.tree : [];
      setStepTree(tree);
      setMissingStepIds(missingIds);
      setStage(AiStages.PREVIEW);
      // From the conversation, the server names the cause it built for, so
      // the approved workflow is kept under that fault, not "conversation".
      const resolvedCause =
        cause?.id === 'conversation' && result.data?.cause_id
          ? {
              id: result.data.cause_id,
              title: result.data.cause_title || label,
            }
          : cause;
      if (resolvedCause !== cause) setSelectedCause(resolvedCause);
      return { label, steps: built, cause: resolvedCause, target, tree };
    },
    [workOrderId, workOrder, equipment, sessionId],
  );

  const removeStep = useCallback(stepId => {
    setSteps(prev =>
      prev.filter(s => Number(s.workflow_step_id) !== Number(stepId)),
    );
  }, []);

  // Move a step one place up (-1) or down (+1). The section renders inside a
  // page ScrollView, where a drag-to-reorder list would be a nested
  // VirtualizedList and would fight the page scroll, so ordering is done with
  // buttons instead.
  const moveStep = useCallback((index, delta) => {
    setSteps(prev => {
      const target = index + delta;
      if (
        index < 0 ||
        index >= prev.length ||
        target < 0 ||
        target >= prev.length
      ) {
        return prev;
      }
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }, []);

  const backToCauses = useCallback(() => {
    setError('');
    setStage(AiStages.CAUSES);
  }, []);

  // Back to talking it through, from picking a cause for a workflow.
  const backToConversation = useCallback(() => {
    setError('');
    setStage(AiStages.CONVERSATION);
  }, []);

  // Save the approved checklist as a reusable workflow. Deliberately NOT part
  // of commit: adding steps to this work order and adding a choice to every
  // technician's workflow list are different decisions, and a technician fixing
  // one unit should not silently change what the whole company sees.
  const saveAsWorkflow = useCallback(
    async ({ name, workflowFolderId } = {}) => {
      if (steps.length === 0) {
        setError('There are no steps to save.');
        return null;
      }

      const workflowName = (name || workflowLabel || '').trim();
      if (!workflowName) {
        setError('Give the workflow a name before saving it.');
        return null;
      }

      setError('');
      setStage(AiStages.SAVING_TEMPLATE);

      const result = await saveTroubleshootingWorkflowTemplate({
        name: workflowName,
        note: selectedCause?.title || '',
        stepIds: steps.map(s => s.workflow_step_id),
        workflowFolderId,
        troubleshootSessionId: sessionId,
      });

      if (!result.success) {
        setError(result.error);
        setStage(AiStages.PREVIEW);
        return null;
      }

      setSavedTemplate(result.data);
      setStage(AiStages.TEMPLATE_SAVED);
      return result.data;
    },
    [steps, workflowLabel, selectedCause, sessionId],
  );

  // Commit. The server builds the work order workflow and hands back the same
  // shape the normal add-workflow call returns, so it is persisted through the
  // existing write path instead of a second one that could drift from it.
  const commit = useCallback(
    async built => {
      const useSteps = built?.steps ?? steps;
      const useLabel = built?.label ?? workflowLabel;
      const useCause = built?.cause ?? selectedCause;
      const useTree = built?.tree ?? stepTree;
      // The tree belongs to the proposed order; after the tech reorders or
      // removes steps it no longer fits, and the workflow is built flat.
      const treeKey = (node, i) => (node?.workflow_step_id != null ? String(node.workflow_step_id) : `new-${i}`);
      const treeFits =
        useTree.length === useSteps.length &&
        useTree.every((node, i) => treeKey(node, i) === String(useSteps[i]?.workflow_step_id));
      // Steps the AI wrote only exist through the tree; without it they cannot be built.
      if (!treeFits && useSteps.some(s => s.ai_new)) {
        setError('This workflow has new steps the AI wrote; build it again instead of editing the list.');
        return false;
      }
      if (useSteps.length === 0) {
        setError('Add at least one step before saving.');
        return false;
      }

      setError('');
      setStage(AiStages.COMMITTING);

      // Refining the conversation's workflow: what the technician recorded on
      // this device goes up first, so the server knows which steps to keep.
      if (built?.replaceWorkOrderWorkflowId) {
        await uploadTransactions();
        const pending = await getTransactions();
        if (pending?.length) {
          setError(
            'Some results recorded on this device have not uploaded yet. Connect to the internet and try again, so none of them are lost.',
          );
          setStage(AiStages.PREVIEW);
          return false;
        }
      }

      const result = await createTroubleshootingWorkflow({
        workOrderId: built?.target?.workOrderId ?? workOrderId,
        equipment: built?.target?.equipment ?? equipment,
        cause: useCause,
        workflowLabel: useLabel,
        stepIds: useSteps.filter(s => !s.ai_new).map(s => s.workflow_step_id),
        stepReasons: useSteps.filter(s => !s.ai_new).map(s => s.ai_reason || null),
        troubleshootSessionId: sessionId,
        tree: treeFits ? useTree : undefined,
        replaceWorkOrderWorkflowId: built?.replaceWorkOrderWorkflowId,
      });

      if (!result.success) {
        setError(result.error);
        setStage(AiStages.PREVIEW);
        return false;
      }

      try {
        const workflowData = result.data?.workflowData ?? [];
        // A diagnostic tree comes with its template steps and choices: the
        // device decides from these whether an answer opens follow-up steps.
        const templateSteps = result.data?.template_steps;
        const templateChoices = result.data?.template_choices;
        if (Array.isArray(templateSteps) && templateSteps.length > 0)
          await localdbStepSummary(templateSteps);
        if (Array.isArray(templateChoices) && templateChoices.length > 0)
          await localdbStepChoice(templateChoices);
        // The AI generated a form for its Complete Form step: bring the
        // sponsor's forms down now, so the step opens it.
        // Also each form step's own file, as login prefetches them, for the
        // steps the server has one for (the form's copy covers the rest).
        if (Array.isArray(templateSteps) && templateSteps.some(s => s?.step_type === 'Complete Form')) {
          localdbMultiplePdfs().catch(err => console.error('[AI] form download failed:', err));
          const formWoId = built?.target?.workOrderId ?? workOrderId;
          if (formWoId) {
            downloadFormAttributeByWorkOrder(String(Math.trunc(Number(formWoId)))).catch(err =>
              console.error('[AI] form step download failed:', err?.message),
            );
          }
        }
        if (result.data?.refined_work_order_workflow_id) {
          // Refined in place on the server: drop the steps it took out, then
          // bring the work order's workflows down again. Every result is
          // already on the server (uploaded above), so nothing is overwritten.
          await removeRefinedSteps(
            result.data?.removed_work_order_workflow_step_ids,
            result.data?.removed_workflow_step_ids,
          );
          const refinedWoId = built?.target?.workOrderId ?? workOrderId;
          const downloaded = await downloadWorkOrderWorkflows(
            await interfaceNumberOf(refinedWoId),
            refinedWoId,
          );
          if (!downloaded) throw new Error('Could not download the updated workflow.');
        } else {
          // The work order's workflows from the server, as the refine path
          // does, rather than the create response: its steps come without the
          // details the Workflows tab draws a step from (attribute,
          // choice_attribute), and the server's socket push of the same new
          // rows usually lands first, which a plain insert of them collides
          // with. The download replaces whatever is there.
          const createdWoId = built?.target?.workOrderId ?? workOrderId;
          const downloaded = await downloadWorkOrderWorkflows(
            await interfaceNumberOf(createdWoId),
            createdWoId,
          ).catch(() => false);
          if (!downloaded) {
            // Failing that, from the response, with the step details filled
            // in from the template steps it carried.
            await insertWorkflowData(workflowData, workflowData);
            await fillMissingStepDetails(workflowData, templateSteps, templateChoices);
          }
        }

        // A revision replaced the earlier AI workflow on the server; drop this
        // device's copy so the Workflows tab does not show both.
        const replacedId = result.data?.replaced_work_order_workflow_id;
        if (replacedId) {
          await new Promise(resolve => {
            db.transaction(
              tx => {
                tx.executeSql(
                  'DELETE FROM work_order_workflow_step WHERE work_order_workflow_id = ?',
                  [replacedId],
                );
                tx.executeSql(
                  'DELETE FROM work_order_workflow WHERE work_order_workflow_id = ?',
                  [replacedId],
                );
              },
              () => resolve(),
              () => resolve(),
            );
          });
        }

        // Step instructions can carry attachments; fetching them now means the
        // tech is not waiting on a download when they open the first step.
        const newStepIds = [];
        for (const wf of workflowData) {
          for (const step of wf?.Steps ?? []) {
            if (step?.workflow_step_id) {
              newStepIds.push({ workflow_step_id: step.workflow_step_id });
            }
          }
        }
        if (newStepIds.length > 0) {
          await processStepInstructionAttachments(newStepIds);
        }
      } catch (err) {
        // The workflow exists on the server at this point. Saying it failed
        // would push the tech to add it again and end up with two copies, so
        // this reports a sync problem instead.
        console.error('[AI] persisting AI workflow failed:', err);
        const message = renameText(
          'The workflow was saved but could not be loaded on this device. Refresh the work order.',
        );
        setError(message);
        // Built from the conversation, this is where the technician is looking.
        setChatError(message);
        setStage(AiStages.PREVIEW);
        return false;
      }

      // Show it straight away: the work order card's workflow count, and its
      // Workflows tab if that work order is open (WorkFlow.js listens).
      const committedWoId = built?.target?.workOrderId ?? workOrderId;
      // Keyed like the card's own id ("84948", never "84948.0").
      useWorkOrderListStore
        .getState()
        .getWoStatsBasedOnId?.(String(Math.trunc(Number(committedWoId))), { workflow: true });
      EventRegister.emit(AI_WORKFLOW_ADDED_EVENT, { workOrderId: committedWoId });

      setStage(AiStages.DONE);
      onCommitted?.();
      return true;
    },
    [
      steps,
      stepTree,
      workOrderId,
      equipment,
      selectedCause,
      workflowLabel,
      sessionId,
      onCommitted,
    ],
  );

  // Reopening a diagnosis shows the conversation it already has.
  useEffect(() => {
    if (!sessionId) return;
    if (skipNextLoad.current) {
      skipNextLoad.current = false;
      return;
    }
    let cancelled = false;
    setChatLoading(true);
    getTroubleshootChat(sessionId).then(result => {
      if (cancelled) return;
      setChatLoading(false);
      if (!result.success) {
        setChatError(
          'Could not load this conversation. Check the connection and try again.',
        );
        return;
      }
      setChatError('');
      setChatMessages(result.data?.messages || []);
      setSessionCost(result.data?.session_cost_usd ?? null);
      if (Array.isArray(result.data?.causes)) setCauses(result.data.causes);
      setRecordLinks(result.data?.record_links || []);
      setSessionRecord({
        workOrderId: result.data?.work_order_id ?? null,
        equipment: result.data?.equipment ?? null,
        // The AI workflow this conversation built (what a revision replaces).
        workOrderWorkflowId: result.data?.work_order_workflow_id ?? null,
        // Whether that workflow is still on the work order (null: an older
        // server that does not say; treated as still there).
        workOrderWorkflowExists: result.data?.work_order_workflow_exists ?? null,
        // The conversation's AI workflow itself, viewable even when its work
        // order copy was deleted.
        aiWorkflowId: result.data?.ai_workflow_id ?? null,
      });
    });
    return () => {
      cancelled = true;
      setChatLoading(false);
    };
  }, [sessionId, chatReload]);

  const sendChat = useCallback(
    async (text, sessionOverride) => {
      const message = String(text || '').trim();
      const photos = pendingPhotos;
      const activeSession = sessionOverride ?? sessionId;
      if (
        (!message && photos.length === 0) ||
        !activeSession ||
        chatBusy ||
        !getRolePermission('aiAssistant.chat')
      )
        return false;
      setChatError('');
      setChatBusy(true);
      setPendingPhotos([]);
      // Show the technician's message straight away; the reply follows.
      const pendingId = `pending-${Date.now()}`;
      setChatMessages(prev => [
        ...prev,
        { message_id: pendingId, role: 'user', content: message, photos },
      ]);
      const images = (
        await Promise.all(
          photos.filter(isImage).slice(0, AI_IMAGE_LIMIT).map(toBase64ForAi),
        )
      ).filter(Boolean);
      const now = new Date();
      const result = await sendTroubleshootChat({
        troubleshootSessionId: activeSession,
        message,
        base64Images: images,
        tools: toolLoop.toolSpecs(),
        toolResults: toolLoop.expirePending(),
        recentRecords: await getRecentRecords(),
        clientDate: [
          now.getFullYear(),
          String(now.getMonth() + 1).padStart(2, '0'),
          String(now.getDate()).padStart(2, '0'),
        ].join('-'),
      });
      setChatBusy(false);
      if (!result.success) {
        setChatMessages(prev => prev.filter(m => m.message_id !== pendingId));
        setPendingPhotos(photos);
        setChatError(result.error);
        return false;
      }
      setChatMessages(prev =>
        prev.map(m =>
          m.message_id === pendingId
            ? { ...m, message_id: result.data?.user_message_id ?? pendingId }
            : m,
        ),
      );
      // Photos kept only on the device (no work order) are not attachments.
      const attachmentIds = photos.map(p => p.attachment_id).filter(Boolean);
      if (attachmentIds.length > 0) {
        recordTroubleshootFiles(activeSession, { attachmentIds });
      }
      loadPastSessions();
      // Shows the reply and runs any tools it asked for, until the AI has
      // answered or is waiting on the technician to approve a change.
      await toolLoop.handleResponse(result.data, activeSession);
      return true;
    },
    [sessionId, chatBusy, pendingPhotos, loadPastSessions, toolLoop],
  );

  // Generate Workflow: build a workflow from this conversation out of the
  // sponsor's existing steps and add it to the work order in one go - the
  // same server call as approving the preview, so it is a normal work order
  // workflow (synced to everyone assigned) tied to this equipment, and the
  // approved sequence is kept for the next technician with this fault.
  // The conversation's own work order and equipment win; the screen's are the
  // fallback for a conversation started here a moment ago.
  // A conversation tied to no work order (started away from any record) builds
  // on the one the technician picked from what it mentioned (pickWorkOrder).
  const ownWorkOrderId = sessionRecord?.workOrderId ?? workOrderId;
  const generateTarget = ownWorkOrderId
    ? {
        workOrderId: ownWorkOrderId,
        equipment: sessionRecord?.equipment ?? equipment,
      }
    : { workOrderId: pickedTarget?.workOrderId, equipment: pickedTarget?.equipment };
  // A work order is enough: a conversation about the work order alone (no
  // equipment, no picked fault) builds a workflow that is not tied to a unit.
  // Without one, Generate asks which work order (see generateWorkflow).
  const canGenerateWorkflow = !!sessionId;
  // The conversation already has its AI workflow on the work order: the
  // button updates that one in place instead of building a new one. On hold
  // (AI_WORKFLOW_UPDATE_ENABLED): every build adds a new workflow.
  const hasExistingWorkflow =
    AI_WORKFLOW_UPDATE_ENABLED &&
    !!sessionId &&
    !!sessionRecord?.workOrderWorkflowId &&
    sessionRecord?.workOrderWorkflowExists !== false;

  // Global Search for the work order this conversation means, when it is not
  // on this device (or none of the ones here is it). Offers what it finds in
  // the same "which work order?" card.
  const searchServerForWorkOrder = useCallback(async () => {
    setChatError('');
    setWorkOrderChoice(prev => ({
      candidates: prev?.candidates || [],
      searchedServer: false,
      status: renameText('Searching all work orders…'),
    }));
    const { candidates, equipment: equipmentOnly } = await searchServerWorkOrders(chatMessages);
    if (candidates.length > 0) {
      setWorkOrderChoice({ candidates, searchedServer: true, status: '' });
      return;
    }
    setWorkOrderChoice(null);
    const unit = equipmentOnly[0];
    setChatError(
      unit
        ? `Found ${[unit.equipment_type, unit.serial_number].filter(Boolean).join(' ')}` +
            renameText(', but no work order for it. ' +
            'Create a work order for it, or mention the work order number, and try again.')
        : renameText('This conversation is not tied to a work order, and no work order matches it on this device or the server. ' +
            "Open the work order, or mention its number or the equipment's serial number, and try again."),
    );
  }, [chatMessages]);

  const generateWorkflow = useCallback(async targetOverride => {
    if (generating.current) return false;
    const target = targetOverride?.workOrderId ? targetOverride : generateTarget;
    if (!target.workOrderId) {
      // Not tied to a work order: offer the ones on this device that the
      // conversation mentions (equipment serial or model, work order number),
      // one per work order when the equipment is on several. With none here,
      // Global Search looks on the server. Asked even for a single match - a
      // workflow on the wrong work order is worse than one more tap.
      setChatError('');
      const candidates = await findConversationWorkOrders(chatMessages);
      if (candidates.length > 0) {
        setWorkOrderChoice({ candidates, searchedServer: false, status: '' });
      } else {
        await searchServerForWorkOrder();
      }
      return false;
    }
    setChatError('');
    setWorkOrderChoice(null);
    generating.current = true;
    try {
      // Built from the conversation as it stands, not the first diagnosis.
      const cause = { id: 'conversation', title: '' };
      const built = await chooseCause(cause, target);
      if (built)
        built.replaceWorkOrderWorkflowId = hasExistingWorkflow
          ? sessionRecord?.workOrderWorkflowId ?? null
          : null;
      if (!built || built.steps.length === 0) {
        setChatError('No matching steps were found to build a workflow from.');
        setStage(AiStages.CONVERSATION);
        return false;
      }
      const ok = await commit(built);
      // Either way the conversation carries on, reloaded to show the message
      // the server posted with the workflow's name and steps. Also when this
      // device could not save it: the workflow can exist on the server all
      // the same, and the conversation should say so.
      setStage(AiStages.CONVERSATION);
      setChatReload(n => n + 1);
      return ok;
    } finally {
      generating.current = false;
    }
    // generateTarget is rebuilt each render from these.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    sessionRecord,
    workOrderId,
    equipment,
    pickedTarget,
    chatMessages,
    searchServerForWorkOrder,
    selectedCause,
    causes,
    workflowLabel,
    chooseCause,
    commit,
  ]);
  generateRef.current = generateWorkflow;

  // The technician's answer to "which work order?": downloaded first when it
  // is only on the server, then built on, and kept for the rest of this
  // conversation so the question is not asked again.
  const pickWorkOrder = useCallback(
    async candidate => {
      if (!candidate?.workOrderId) return;
      setChatError('');
      if (candidate.source === 'server') {
        setWorkOrderChoice(prev => prev && { ...prev, status: `${renameText('Downloading work order')} ${candidate.interfaceNumber}…` });
      }
      let target;
      try {
        target = await prepareWorkOrderCandidate(candidate, chatMessages);
      } catch (e) {
        setWorkOrderChoice(prev => prev && { ...prev, status: '' });
        setChatError(e?.message || renameText('Could not get that work order onto this device.'));
        return;
      }
      setPickedTarget(target);
      setWorkOrderChoice(null);
      generateRef.current?.(target);
    },
    [chatMessages],
  );
  const cancelWorkOrderChoice = useCallback(() => setWorkOrderChoice(null), []);

  // View the workflow this conversation generated, read-only, straight from
  // the server: it does not have to be on the work order (or this device).
  const canViewWorkflow =
    !!sessionId &&
    (!!sessionRecord?.aiWorkflowId || !!sessionRecord?.workOrderWorkflowId);
  const [workflowView, setWorkflowView] = useState({
    open: false,
    loading: false,
    error: '',
    workflow: null,
  });
  const viewWorkflow = useCallback(async () => {
    if (!sessionId) return;
    const forSession = sessionId;
    setWorkflowView({ open: true, loading: true, error: '', workflow: null });
    const result = await getConversationWorkflow(forSession);
    setWorkflowView(prev =>
      prev.open
        ? {
            open: true,
            loading: false,
            error: result.success ? '' : result.error,
            workflow: result.success ? result.data : null,
          }
        : prev,
    );
  }, [sessionId]);
  const closeWorkflowView = useCallback(
    () => setWorkflowView({ open: false, loading: false, error: '', workflow: null }),
    [],
  );

  // Edit the conversation's workflow by hand (AiWorkflowEditor), for users
  // with the key; the server checks it too and says whether this workflow
  // can be edited (still on the work order, an AI workflow of its own).
  const canEditWorkflow =
    !!workflowView?.workflow?.editable && getRolePermission('aiAssistant.workflows.edit');
  // Saves the edit, then brings this device in line the way a refine does
  // (commit): drop the steps the server removed and download the work
  // order's workflows again. Returns { ok, error }.
  const saveWorkflowEdit = useCallback(
    async edited => {
      if (!sessionId) return { ok: false, error: 'This conversation has no workflow yet.' };
      // What the technician recorded on this device goes up first, so the
      // server keeps those steps as they are.
      await uploadTransactions();
      const pending = await getTransactions();
      if (pending?.length) {
        return {
          ok: false,
          error:
            'Some results recorded on this device have not uploaded yet. Connect to the internet and try again, so none of them are lost.',
        };
      }
      const result = await editConversationWorkflow(sessionId, edited);
      if (!result.success) return { ok: false, error: result.error };

      const data = result.data || {};
      const woId =
        sessionRecord?.workOrderId ?? data.workflowData?.[0]?.WoWorkflow?.work_order_id ?? workOrderId;
      try {
        if (Array.isArray(data.template_steps) && data.template_steps.length > 0)
          await localdbStepSummary(data.template_steps);
        if (Array.isArray(data.template_choices) && data.template_choices.length > 0)
          await localdbStepChoice(data.template_choices);
        await removeRefinedSteps(data.removed_work_order_workflow_step_ids, data.removed_workflow_step_ids);
        if (woId) {
          // The AI form is rebuilt with the steps; its file comes down as on
          // login, for the form step to open.
          if ((data.template_steps || []).some(s => s?.step_type === 'Complete Form')) {
            localdbMultiplePdfs().catch(err => console.error('[AI] form download failed:', err));
            downloadFormAttributeByWorkOrder(String(Math.trunc(Number(woId)))).catch(err =>
              console.error('[AI] form step download failed:', err?.message),
            );
          }
          const downloaded = await downloadWorkOrderWorkflows(await interfaceNumberOf(woId), woId);
          if (!downloaded) throw new Error('Could not download the updated workflow.');
        }
      } catch (err) {
        // Saved on the server: say so, rather than invite a second save.
        console.error('[AI] loading the edited workflow failed:', err);
        setChatReload(n => n + 1);
        return {
          ok: false,
          saved: true,
          error: renameText('The workflow was saved but could not be loaded on this device. Refresh the work order.'),
        };
      }
      if (woId) {
        useWorkOrderListStore
          .getState()
          .getWoStatsBasedOnId?.(String(Math.trunc(Number(woId))), { workflow: true });
        EventRegister.emit(AI_WORKFLOW_ADDED_EVENT, { workOrderId: woId });
      }
      // The conversation's "Updated the workflow" message, and the view as saved.
      setChatReload(n => n + 1);
      viewWorkflow();
      return { ok: true };
    },
    [sessionId, sessionRecord, workOrderId, viewWorkflow],
  );

  // Rename a workflow this conversation added: on the server, then on this
  // device's copy so the Workflows tab shows it straight away.
  const renameWorkflow = useCallback(async (workOrderWorkflowId, name) => {
    const text = String(name || '').trim();
    if (!workOrderWorkflowId || !text) return false;
    setChatError('');
    setChatBusy(true);
    const result = await renameAiWorkflow(workOrderWorkflowId, text);
    setChatBusy(false);
    if (!result.success) {
      setChatError(result.error);
      return false;
    }
    const label = result.data?.label_workflow;
    if (label) {
      db.transaction(tx => {
        tx.executeSql(
          'UPDATE work_order_workflow SET label_workflow = ? WHERE work_order_workflow_id = ?',
          [label, workOrderWorkflowId],
        );
      });
    }
    setChatReload(n => n + 1);
    return true;
  }, []);

  // A conversation without a diagnosis: on a customer's screen, away from any
  // record, or on a record with no equipment picked. The session is created,
  // then the first message goes through the normal chat call.
  const startConversation = useCallback(
    async text => {
      const message = String(text || '').trim();
      // A photo alone (a dataplate, say) is enough to start on.
      if ((!message && pendingPhotos.length === 0) || !getRolePermission('aiAssistant.chat'))
        return false;
      setChatError('');
      setChatBusy(true);
      const started = await startTroubleshootSession({
        workOrderId: onNoRecord || onCustomer ? null : workOrderId,
        equipmentId: equipment?.equipment_id,
        customerId: scopeCustomerId,
      });
      setChatBusy(false);
      const id = started.data?.troubleshoot_session_id;
      if (!started.success || !id) {
        setChatError(started.error || 'Could not start a conversation.');
        return false;
      }
      skipNextLoad.current = true;
      setSessionId(id);
      setStage(AiStages.CONVERSATION);
      return sendChat(message, id);
    },
    [onNoRecord, onCustomer, workOrderId, equipment, scopeCustomerId, sendChat, pendingPhotos.length],
  );

  return {
    stage,
    error,
    equipment,
    equipmentList,
    setEquipment,
    attachments,
    technicianNote,
    sessionId,
    chatMessages,
    chatBusy,
    chatError,
    sendChat,
    addLocalChatPhotos,
    refreshRecord,
    workOrderChoice,
    pickWorkOrder,
    searchServerForWorkOrder,
    cancelWorkOrderChoice,
    decideAiAction: toolLoop.decideAction,
    partsSuggestion,
    updateSuggestedPart,
    saveSuggestedParts,
    dismissPartsSuggestion,
    aiAddedParts,
    toolStatus: toolLoop.toolStatus,
    sessionCost,
    pendingPhotos,
    addChatPhoto,
    removeChatPhoto,
    pastSessions,
    pastSessionsLoaded,
    loadPastSessions,
    openSession,
    startConversation,
    chatLoading,
    recordLinks,
    generateWorkflow,
    canGenerateWorkflow,
    hasExistingWorkflow,
    canViewWorkflow,
    workflowView,
    viewWorkflow,
    closeWorkflowView,
    canEditWorkflow,
    saveWorkflowEdit,
    renameWorkflow,
    sessionWorkOrderId: generateTarget.workOrderId,
    historySessions,
    historyLoading,
    loadHistory,
    summary,
    fieldNotes,
    causes,
    selectedCause,
    workflowLabel,
    steps,
    missingStepIds,
    reset: startOver,
    setTechnicianNote,
    addAttachment,
    removeAttachment,
    runDiagnosis,
    chooseCause,
    backToCauses,
    backToConversation,
    removeStep,
    moveStep,
    commit,
    savedTemplate,
    saveAsWorkflow,
  };
};

export default useAiTroubleshoot;
