// State for the AI troubleshooting flow on the work order and equipment detail
// screens. Kept out of the modal so the screens can open it from anywhere and
// the modal stays presentation only.
//
// The flow is: read the record -> AI says what is likely wrong -> tech picks a
// cause -> AI proposes a workflow out of steps that already exist -> tech
// reviews it -> commit. Nothing is written to the work order until that last
// step, so backing out at any point leaves the record untouched.

import { useCallback, useState } from 'react';
import RNFS from 'react-native-fs';
import ImageResizer from 'react-native-image-resizer';
import {
  diagnoseEquipmentProblem,
  composeTroubleshootingWorkflow,
  createTroubleshootingWorkflow,
  saveTroubleshootingWorkflowTemplate,
} from '../../services/AIServices';
import { getStepsByIds } from '../../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import { insertWorkflowData } from '../../services/WorkFlowService';
import { processStepInstructionAttachments } from '../../services/AttachmentServices';

// Stages, in the order they happen. The modal renders off this rather than off
// a pile of booleans, which is what keeps "loading" and "has a result" from
// ever being true at the same time.
export const AiStages = {
  INTRO: 'intro',
  DIAGNOSING: 'diagnosing',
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
  String(att?.file_type || att?.attachment_type || '').toLowerCase().startsWith('image');

const attachmentKey = att =>
  String(att?.attachment_name ?? att?.file_name ?? att?.filename ?? att?.id ?? '');

const toBase64ForAi = async att => {
  const source = att?.local_path || att?.original_file_path;
  if (!source) return null;
  try {
    const resized = await ImageResizer.createResizedImage(
      source, AI_IMAGE_MAX_SIDE, AI_IMAGE_MAX_SIDE, 'JPEG', AI_IMAGE_QUALITY,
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
}) => {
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
  // Steps the AI asked for that this device has not synced. Surfaced rather
  // than dropped silently - a gap in a diagnostic sequence is something the
  // tech needs to know about before they start working through it.
  const [missingStepIds, setMissingStepIds] = useState([]);

  // The workflow this checklist was saved as, once it has been.
  const [savedTemplate, setSavedTemplate] = useState(null);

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
    setMissingStepIds([]);
    setSavedTemplate(null);
  }, []);

  // From WorkOrderAttachmentPicker, once per uploaded file. Shaped like the
  // records the attachment strip and the library already use.
  const addAttachment = useCallback(({ attachmentRecord, localPath, sasUrl }) => {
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
  }, []);

  // From the strip's delete flow, after the attachment itself was deleted.
  const removeAttachment = useCallback(attachName => {
    const key = String(attachName ?? '');
    if (!key) return;
    setAttachments(prev => prev.filter(att => attachmentKey(att) !== key));
  }, []);

  // Stage 1. Everything it sends is read off the record already on screen, so
  // this runs with no input from the tech at all.
  const runDiagnosis = useCallback(async () => {
    if (!equipment) {
      setError('Pick the equipment this problem is on.');
      return;
    }

    setError('');
    setStage(AiStages.DIAGNOSING);

    const images = (
      await Promise.all(attachments.filter(isImage).slice(0, AI_IMAGE_LIMIT).map(toBase64ForAi))
    ).filter(Boolean);

    const result = await diagnoseEquipmentProblem({
      workOrderId,
      workOrder,
      equipment,
      technicianNote,
      base64Images: images,
    });

    if (!result.success) {
      setError(result.error);
      setStage(AiStages.INTRO);
      return;
    }

    setSessionId(result.data?.troubleshoot_session_id ?? null);
    setSummary(result.data?.summary || '');
    setFieldNotes(result.data?.field_notes || []);
    setCauses(result.data?.causes || []);
    setStage(AiStages.CAUSES);
  }, [workOrderId, workOrder, equipment, technicianNote, attachments]);

  // Stage 2. The proposed steps are resolved against the local library before
  // anything is shown, so the preview only ever lists steps that will really
  // render.
  const chooseCause = useCallback(
    async cause => {
      setError('');
      setSelectedCause(cause);
      setStage(AiStages.COMPOSING);

      const result = await composeTroubleshootingWorkflow({
        workOrderId,
        workOrder,
        equipment,
        cause,
        troubleshootSessionId: sessionId,
      });

      if (!result.success) {
        setError(result.error);
        setStage(AiStages.CAUSES);
        return;
      }

      const proposed = result.data?.steps || [];
      const { steps: localSteps, missingIds } = await getStepsByIds(
        proposed.map(s => s?.workflow_step_id),
      );

      // Carry the AI's reason for each step through to the preview - it is the
      // only thing that tells the tech why a step is in the list.
      const reasonById = new Map(
        proposed.map(s => [Number(s?.workflow_step_id), s?.reason || '']),
      );

      setWorkflowLabel(result.data?.workflow_label || cause?.title || 'AI Troubleshooting');
      setSteps(
        localSteps.map(step => ({
          ...step,
          ai_reason: reasonById.get(Number(step.workflow_step_id)) || '',
        })),
      );
      setMissingStepIds(missingIds);
      setStage(AiStages.PREVIEW);
    },
    [workOrderId, workOrder, equipment, sessionId],
  );

  const removeStep = useCallback(stepId => {
    setSteps(prev => prev.filter(s => Number(s.workflow_step_id) !== Number(stepId)));
  }, []);

  // Move a step one place up (-1) or down (+1). The section renders inside a
  // page ScrollView, where a drag-to-reorder list would be a nested
  // VirtualizedList and would fight the page scroll, so ordering is done with
  // buttons instead.
  const moveStep = useCallback((index, delta) => {
    setSteps(prev => {
      const target = index + delta;
      if (index < 0 || index >= prev.length || target < 0 || target >= prev.length) {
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
  const commit = useCallback(async () => {
    if (steps.length === 0) {
      setError('Add at least one step before saving.');
      return;
    }

    setError('');
    setStage(AiStages.COMMITTING);

    const result = await createTroubleshootingWorkflow({
      workOrderId,
      equipment,
      cause: selectedCause,
      workflowLabel,
      stepIds: steps.map(s => s.workflow_step_id),
      stepReasons: steps.map(s => s.ai_reason || null),
      troubleshootSessionId: sessionId,
    });

    if (!result.success) {
      setError(result.error);
      setStage(AiStages.PREVIEW);
      return;
    }

    try {
      const workflowData = result.data?.workflowData ?? [];
      await insertWorkflowData(workflowData, workflowData);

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
      setError('The workflow was created but could not be saved to this device. Refresh the work order.');
      setStage(AiStages.PREVIEW);
      return;
    }

    setStage(AiStages.DONE);
    onCommitted?.();
  }, [steps, workOrderId, equipment, selectedCause, workflowLabel, sessionId, onCommitted]);

  return {
    stage,
    error,
    equipment,
    equipmentList,
    setEquipment,
    attachments,
    technicianNote,
    summary,
    fieldNotes,
    causes,
    selectedCause,
    workflowLabel,
    steps,
    missingStepIds,
    reset: resetState,
    setTechnicianNote,
    addAttachment,
    removeAttachment,
    runDiagnosis,
    chooseCause,
    backToCauses,
    removeStep,
    moveStep,
    commit,
    savedTemplate,
    saveAsWorkflow,
  };
};

export default useAiTroubleshoot;
