import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import { updateWorkflowStepContact } from '../../../../services/WorkFlowService';
import { updateStepContactId, updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { itemValidation } from './workflowStepUtils';
import { processWorkflowCompletion } from './CompletionUtils/wfCompleteEvaluation';

// Contacts tied to a "Create Contact" step live on the step as `contacts`, rebuilt
// from work_order_workflow_step.contact_id when the Workflows screen loads.
// A step holds one contact: attaching another replaces it (as a workflow's
// equipment does).
// The store is updated regardless of the API response; the local row only
// once the server has accepted the change, so the two can't disagree after a reload.
// The step then completes itself when it passes validation (a contact, plus any
// required note/attachment), and is uncompleted when the contact is removed -
// as the Create Equipment step does (createWorkflowEquipFun).

// forceIncomplete: removing the contact always unchecks the step, as removing
// equipment does, without depending on validation.
const refreshStepCompletion = async ({ workorderStepId, sono, assignmentId, forceIncomplete = false }) => {
  try {
    const currentStep = useWorkflowDataStore.getState().stepsById[workorderStepId];
    if (!currentStep) return;
    const validationErrors = itemValidation({ ...currentStep }, true, true);
    const stepComplete = !forceIncomplete && validationErrors.length === 0 ? 1 : 0;
    const specificStep = { ...currentStep, step_complete: stepComplete };
    useWorkflowDataStore.getState().updateStep(workorderStepId, specificStep);
    // updateStepComplete's flag is "incomplete": true writes step_complete 0.
    await updateStepComplete(workorderStepId, !stepComplete);
    await processWorkflowCompletion({ specificStep, sono, assignmentId });
  } catch (error) {
    // The step keeps its previous completion state.
  }
};

const saveStepContactLocally = async (response, workorderStepId, contactId) => {
  if (response?.success === false) return;
  await updateStepContactId(workorderStepId, contactId).catch(() => {
    // The store still shows the change; the next sync brings the row in line.
  });
};

export const attachContactToStep = async ({ sono, woWfId, workorderStepId, contact, assignmentId }) => {
  if (!workorderStepId || !contact) return null;
  const response = await updateWorkflowStepContact({
    woId: sono,
    woWfId,
    woStepId: workorderStepId,
    contactId: contact?.contact_id,
  });
  await saveStepContactLocally(response, workorderStepId, contact?.contact_id);
  useWorkflowDataStore.getState().updateStep(workorderStepId, {
    contact_id: contact?.contact_id ?? null,
    contacts: [contact],
  });
  // Only once the contact is actually saved (same condition as the local row).
  if (response?.success !== false) {
    await refreshStepCompletion({ workorderStepId, sono, assignmentId });
  }
  return response;
};

// The step holds one contact, so detaching clears it on the server (ContactId null).
// Like removing equipment, the step is unchecked first: the contact is cleared in
// the store and refreshStepCompletion sends upDateStep '0' before the contact
// update. That update's socket echo then carries '0' instead of the old '1' and
// doesn't re-check the step.
export const detachContactFromStep = async ({ sono, woWfId, workorderStepId, contact, assignmentId }) => {
  if (!workorderStepId || !contact) return null;
  const step = useWorkflowDataStore.getState().stepsById[workorderStepId];
  const contacts = (step?.contacts || []).filter(
    it => String(it?.contact_id) !== String(contact?.contact_id),
  );
  useWorkflowDataStore.getState().updateStep(workorderStepId, { contact_id: null, contacts });
  await refreshStepCompletion({ workorderStepId, sono, assignmentId, forceIncomplete: true });

  const response = await updateWorkflowStepContact({
    woId: sono,
    woWfId,
    woStepId: workorderStepId,
    contactId: null,
  });
  await saveStepContactLocally(response, workorderStepId, null);
  return response;
};
