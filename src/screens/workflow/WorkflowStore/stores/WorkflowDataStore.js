// WorkflowDataStore.js
import { create } from 'zustand';
import { produce, original } from 'immer';
import useWorkflowUIStore from './WorkflowUIStore';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';

const useWorkflowDataStore = create((set, get) => ({

    // ───────────────────────────
    // DATA STATE
    // ───────────────────────────
    workflows: [],
    workflowsById: {},
    stepsById: {},
    stepsByWorkflowId: {},

    // ───────────────────────────
    // MUTATORS
    // ───────────────────────────

    setWorkflows: ({ workflows, stepsById, stepsByWorkflowId }) =>
        set(
            produce(draft => {
                draft.workflows = workflows;
                draft.stepsById = stepsById;
                draft.stepsByWorkflowId = stepsByWorkflowId;

                draft.workflowsById = Object.fromEntries(
                    workflows.map(w => [w.work_order_workflow_id, w])
                );
            })
        ),
        
    setNewWorkflow: ({ workflows, stepsById, stepsByWorkflowId }) => {
    try {
        const ui = useWorkflowUIStore.getState();

        const draftState = get();   // snapshot before mutation

        const wasEmptyBeforeInsert = draftState.workflows.length === 0;

        // If no workflows exist earlier → show loading
        if (wasEmptyBeforeInsert) {
            ui.setInitialLoading(true);
        }

        set(
            produce(draft => {

                for (const wf of workflows) {
                    const wfId = wf.work_order_workflow_id;

                    // skip duplicates
                    if (draft.workflowsById[wfId]) continue;

                    // insert workflow
                    draft.workflows.push(wf);

                    // insert steps
                    if (stepsById) {
                        for (const [stepId, stepData] of Object.entries(stepsById)) {
                            draft.stepsById[stepId] = stepData;
                        }
                    }

                    // insert workflow-step relations
                    if (stepsByWorkflowId) {
                        for (const [id, stepIds] of Object.entries(stepsByWorkflowId)) {
                            draft.stepsByWorkflowId[id] = stepIds;
                        }
                    }

                    // map entry LAST
                    draft.workflowsById[wfId] = wf;
                }

            })
        );

        // After insert → turn off loader
        if (wasEmptyBeforeInsert) {
            ui.setInitialLoading(false);
        }

        // Expand newly inserted workflow sections by default
        ui.toggleNewSections(
            workflows.map(wf => String(wf.work_order_workflow_id)),
            { defaultCollapsed: true }
        );

    } catch (error) {
        console.error("Error in setNewWorkflow:", error);
    }
},


    addOrUpdateWorkflows: (updatesArray) =>
  set(
    produce(draft => {
      updatesArray.forEach(update => {
        const workflowId = update.work_order_workflow_id;
        let wf = draft.workflowsById[workflowId];

        if (!wf) {
          // If workflow doesn't exist → create new one
          draft.workflowsById[workflowId] = update;
          draft.workflows.push(update);
          return;
        }

        // If exists → merge fields
        Object.assign(wf, update);

        const index = draft.workflows.findIndex(
          w => w.work_order_workflow_id === workflowId
        );
        if (index !== -1) {
          Object.assign(draft.workflows[index], update);
        }
      });
    })
  ),


    updateStep: (stepId, updater) =>
        set(
            produce(draft => {
                const step = draft.stepsById[stepId];
                if (!step) return;
                if (typeof updater === "function") {
                    // Call user callback and replace the step
                    const updated = updater(step);
                    if (updated && typeof updated === "object") {
                        draft.stepsById[stepId] = updated;
                    }
                } else if (typeof updater === "object") {
                    Object.assign(step, updater);
                }
            })
        ),

    updateWorkflow: (workflowId, updater) =>
    set(
        produce(draft => {
            const wf = draft.workflowsById[workflowId];
            if (!wf) return;

            // If updater is function → compute next state
            if (typeof updater === "function") {
                const updated = updater({ ...wf });
                Object.assign(wf, updated);
                return;
            }

            // If updater is object → merge directly
            Object.assign(wf, updater);
        })
    ),

    updateWorkflowArray: (workflowId, key, fn) =>
        set(
            produce(draft => {
                const wf = draft.workflowsById[workflowId];
                if (!wf) return;

                // Convert draft proxy to plain JS
                const safeArray = Array.isArray(wf[key])
                    ? [...(original(wf[key]) || [])]
                    : [];

                // Run your updater & write back into draft
                wf[key] = fn(safeArray);
            })
        ),
    updateMainWorkflowArray: (workflowId, key, fn) =>
        set(
            produce(draft => {
                const wf = draft.workflows[draft.workflows.findIndex(wf => wf.work_order_workflow_id === workflowId)];
                if (!wf) return;

                // Convert draft proxy to plain JS
                const safeArray = Array.isArray(wf[key])
                    ? [...(original(wf[key]) || [])]
                    : [];

                // Run your updater & write back into draft
                wf[key] = fn(safeArray);
                draft.workflowsById[workflowId] = wf;
            })
        ),

    deleteWorkflow: (workflowId) =>
        set(produce(draft => {
            // remove from array
            draft.workflows = draft.workflows.filter(
                wf => Number(wf.work_order_workflow_id) !== Number(workflowId)
            );

            // remove map entry
            delete draft.workflowsById[Number(workflowId)];

            // remove its steps reference
            delete draft.stepsByWorkflowId[Number(workflowId)];
        })),

    updateStepArray: (stepId, key, fn) =>
        set(
            produce(draft => {
                const step = draft.stepsById[stepId];
                if (!step) return;

                const current = Array.isArray(step[key]) ? [...step[key]] : [];

                // ⚡ Caller decides EVERYTHING (filter, remove, transform, delete, etc.)
                step[key] = fn(current);
            })
        ),


    clearZustData: () => {
        useWorkflowUIStore.getState().clearUI();
        useLabourStore.getState().clearLabourUI();
        set({
            workflows: [],
            stepsById: {},
            stepsByWorkflowId: {},
            workflowsById: {},
        })
    },
}));

export default useWorkflowDataStore;
