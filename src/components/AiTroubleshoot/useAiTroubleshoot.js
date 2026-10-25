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
  recordTroubleshootFiles,
  getTroubleshootSessions,
  startTroubleshootSession,
  renameAiWorkflow,
  saveTroubleshootingWorkflowTemplate,
} from '../../services/AIServices';
import { getStepsByIds } from '../../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import { insertWorkflowData } from '../../services/WorkFlowService';
import { EventRegister } from 'react-native-event-listeners';
import { useWorkOrderListStore } from '../../screens/workorder/Store/WorkOrderListStore';
import { processStepInstructionAttachments } from '../../services/AttachmentServices';
import { localdbStepSummary } from '../../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import { localdbStepChoice } from '../../sqlDatabase/LocalDbComponents/DbWorkFlowStepChoice';
import useConversationTranscript from './useConversationTranscript';
import db from '../../sqlDatabase/SqliteMainDb';
import { getRolePermission } from '../../utils/rolePermissions';
import { uploadTransactions } from '../../services/TransactionUploader';
import { getTransactions } from '../../services/DbInteractor';
import { downloadWorkOrderWorkflows } from '../../services/WorkOrderService';
import { localdbMultiplePdfs } from '../../sqlDatabase/LocalDbComponents/DbMultiplePdfs';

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

// Stages, in the order they happen. The modal renders off this rather than off
// a pile of booleans, which is what keeps "loading" and "has a result" from
// ever being true at the same time.
// Sent when the AI adds a workflow to a work order: { workOrderId }.
export const AI_WORKFLOW_ADDED_EVENT = 'AI_WORKFLOW_ADDED';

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

const useAiTroubleshoot = ({
  workOrder,
  equipmentList = [],
  workOrderId,
  onCommitted,
  // Where conversations and their files belong: the work order, or the
  // equipment record (chatting from the equipment screen), the customer, or
  // 'none' (away from any record). Defaults to the work order when there is one.
  scope,
  customerId,
}) => {
  const onCustomer = scope === 'customer';
  const onNoRecord = scope === 'none';
  const onEquipment =
    !onCustomer && !onNoRecord && (scope === 'equipment' || !workOrderId);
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
  const [transcriptAttachmentId, setTranscriptAttachmentId] = useState(null);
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

  // The conversation's copy in the record's file room, saved when it goes quiet.
  const { saveTranscript } = useConversationTranscript({
    sessionId,
    messages: chatMessages,
    equipment,
    // The transcript goes to the equipment's files when chatting from there.
    workOrderId: onEquipment ? null : workOrderId,
    workOrderName: workOrder?.work_order_name || workOrder?.name,
    transcriptAttachmentId,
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
    setTranscriptAttachmentId(null);
    setRecordLinks([]);
    setSessionRecord(null);
  }, []);

  // Starting over or switching conversations saves the one being left first.
  const startOver = useCallback(() => {
    saveTranscript();
    resetState();
  }, [saveTranscript, resetState]);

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
      saveTranscript();
      resetState();
      const match = equipmentList.find(
        e => Number(e?.equipment_id) === Number(session?.equipment_id),
      );
      if (match) setEquipment(match);
      setSessionId(id);
      setChatReload(n => n + 1);
      setStage(AiStages.CONVERSATION);
    },
    [resetState, saveTranscript, equipmentList],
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
        if (Array.isArray(templateSteps) && templateSteps.some(s => s?.step_type === 'Complete Form'))
          localdbMultiplePdfs().catch(err => console.error('[AI] form download failed:', err));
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
          await insertWorkflowData(workflowData, workflowData);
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
        setError(
          'The workflow was saved but could not be loaded on this device. Refresh the work order.',
        );
        setStage(AiStages.PREVIEW);
        return false;
      }

      // Show it straight away: the work order card's workflow count, and its
      // Workflows tab if that work order is open (WorkFlow.js listens).
      const committedWoId = built?.target?.workOrderId ?? workOrderId;
      useWorkOrderListStore.getState().getWoStatsBasedOnId?.(committedWoId, { workflow: true });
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
      setTranscriptAttachmentId(result.data?.transcript_attachment_id ?? null);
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
      if ((!message && photos.length === 0) || !activeSession || chatBusy)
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
      const result = await sendTroubleshootChat({
        troubleshootSessionId: activeSession,
        message,
        base64Images: images,
      });
      setChatBusy(false);
      if (!result.success) {
        setChatMessages(prev => prev.filter(m => m.message_id !== pendingId));
        setPendingPhotos(photos);
        setChatError(result.error);
        return false;
      }
      setChatMessages(prev => [
        ...prev.map(m =>
          m.message_id === pendingId
            ? { ...m, message_id: result.data?.user_message_id ?? pendingId }
            : m,
        ),
        {
          message_id: result.data?.message_id,
          role: 'model',
          content: result.data?.reply,
          links: result.data?.links || [],
          estimated_cost_usd: result.data?.usage?.estimated_cost_usd,
        },
      ]);
      setSessionCost(result.data?.session_cost_usd ?? null);
      if (photos.length > 0) {
        recordTroubleshootFiles(activeSession, {
          attachmentIds: photos.map(p => p.attachment_id),
        });
      }
      loadPastSessions();
      // The technician agreed and the AI asked the app to build it: the same
      // as tapping Generate Workflow, for users who may add workflows.
      if (
        result.data?.action === 'build_workflow' &&
        getRolePermission('workOrders.details.tabs.workflows.create')
      ) {
        generateRef.current?.();
      }
      return true;
    },
    [sessionId, chatBusy, pendingPhotos, loadPastSessions],
  );

  // Generate Workflow: build a workflow from this conversation out of the
  // sponsor's existing steps and add it to the work order in one go - the
  // same server call as approving the preview, so it is a normal work order
  // workflow (synced to everyone assigned) tied to this equipment, and the
  // approved sequence is kept for the next technician with this fault.
  // The conversation's own work order and equipment win; the screen's are the
  // fallback for a conversation started here a moment ago.
  const generateTarget = {
    workOrderId: sessionRecord?.workOrderId ?? workOrderId,
    equipment: sessionRecord?.equipment ?? equipment,
  };
  // A work order is enough: a conversation about the work order alone (no
  // equipment, no picked fault) builds a workflow that is not tied to a unit.
  const canGenerateWorkflow = !!sessionId && !!generateTarget.workOrderId;
  // The conversation already has its AI workflow on the work order: the
  // button updates that one in place instead of building a new one.
  const hasExistingWorkflow =
    !!sessionId &&
    !!sessionRecord?.workOrderWorkflowId &&
    sessionRecord?.workOrderWorkflowExists !== false;

  const generateWorkflow = useCallback(async () => {
    if (generating.current) return false;
    if (!generateTarget.workOrderId) {
      setChatError('This conversation needs a work order to generate a workflow.');
      return false;
    }
    setChatError('');
    generating.current = true;
    try {
      // Built from the conversation as it stands, not the first diagnosis.
      const cause = { id: 'conversation', title: '' };
      const built = await chooseCause(cause, generateTarget);
      if (built)
        built.replaceWorkOrderWorkflowId =
          sessionRecord?.workOrderWorkflowId ?? null;
      if (!built || built.steps.length === 0) {
        setChatError('No matching steps were found to build a workflow from.');
        setStage(AiStages.CONVERSATION);
        return false;
      }
      const ok = await commit(built);
      // Either way the conversation carries on; on success it reloads to show
      // the message the server posted with the workflow's name and steps.
      setStage(AiStages.CONVERSATION);
      if (ok) setChatReload(n => n + 1);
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
    selectedCause,
    causes,
    workflowLabel,
    chooseCause,
    commit,
  ]);
  generateRef.current = generateWorkflow;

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
      if (!message) return false;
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
    [onNoRecord, onCustomer, workOrderId, equipment, scopeCustomerId, sendChat],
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
