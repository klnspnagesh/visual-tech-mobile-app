// WorkflowDataStore.js
import { create } from 'zustand';
import { produce, original } from 'immer';
import useWorkflowUIStore from './WorkflowUIStore';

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
            set(
                produce(draft => {

                    for (const wf of workflows) {
                        const wfId = wf.work_order_workflow_id;

                        if (draft.workflowsById && draft.workflowsById[wfId]) continue;

                        draft.workflows.push(wf);
                        if (stepsById) {
                            for (const [stepId, stepData] of Object.entries(stepsById)) {
                                draft.stepsById[stepId] = stepData;
                            }
                        }
                        if (stepsByWorkflowId) {
                            for (const [id, stepIds] of Object.entries(stepsByWorkflowId)) {
                                draft.stepsByWorkflowId[id] = stepIds;
                            }
                        }
                        draft.workflowsById[wfId] = wf;
                    }

                })
            )
        } catch (error) {
            console.error("Error in setNewWorkflow:", error);
        }
    },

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

    deleteWorkflow: (workflowId) =>
        set(produce(draft => {
            // remove from array
            draft.workflows = draft.workflows.filter(
                wf => wf.work_order_workflow_id !== workflowId
            );

            // remove map entry
            delete draft.workflowsById[workflowId];

            // remove its steps reference
            delete draft.stepsByWorkflowId[workflowId];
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
        set({
            workflows: [],
            stepsById: {},
            stepsByWorkflowId: {},
            workflowsById: {},
        })
    },
}));

export default useWorkflowDataStore;
