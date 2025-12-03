// WorkflowDataStore.js
import { create } from 'zustand';
import { produce } from 'immer';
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

    updateStep: (stepId, updates) =>
        set(
            produce(draft => {
                const step = draft.stepsById[stepId];
                if (step) Object.assign(step, updates);
            })
        ),

    updateWorkflow: (workflowId, updates) =>
        set(
            produce(draft => {
                const wf = draft.workflowsById[workflowId];
                if (wf) Object.assign(wf, updates);
            })
        ),

    updateWorkflowArray: (workflowId, key, fn) =>
        set(
            produce(draft => {
                const wf = draft.workflowsById[workflowId];
                if (!wf) return;
                const current = Array.isArray(wf[key]) ? [...wf[key]] : [];
                wf[key] = fn(current);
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
