// WorkflowAsyncStore.js
import { create } from 'zustand';
import { produce } from 'immer';
import useWorkflowDataStore from "./WorkflowDataStore";
import useWorkflowUIStore from "./WorkflowUIStore";

import {
  fetchNormalizedWorkflows,
  fetchSingleNormalizedWorkflow,
  fetchIncompleteNormalizedWorkflows,
  fetchNonCompletedNormalizedWorkflows,
  fetchSeriesChildrenNormalized,
} from "../Services/workflowDbService";

const useWorkflowAsyncStore = create(() => ({

  // ───────────────────────────
  // MAIN FETCH
  // ───────────────────────────
  fetchWorkflows: async (sono) => {
    const setUI = useWorkflowUIStore.getState();
    const setData = useWorkflowDataStore.getState();

    setUI.setLoading(true);
    setUI.setInitialLoading(true);

    try {
      const { workflows, stepsById, stepsByWorkflowId } =
        await fetchNormalizedWorkflows(sono);
      setData.setWorkflows({ workflows, stepsById, stepsByWorkflowId });
    } catch (err) {
      console.error("fetchWorkflows error", err);
    }

    setUI.setLoading(false);
    setUI.setInitialLoading(false);
  },

  // ───────────────────────────
  // BATCH UPDATE ADD WORKFLOWS
  // ───────────────────────────
  batchUpdateWorkflows: async ({
    sono,
    newWorkflowIds = [],
    preNotesEdit = {},
    combinedLineData = [],
    removeIds = []
  }) => {
    const dataStore = useWorkflowDataStore;

    try {
      const fetched = await Promise.all(
        newWorkflowIds.map(id => fetchSingleNormalizedWorkflow(sono, id))
      );
      const mergedWF = [];
      const mergedStepsById = {};
      const mergedStepsByWfId = {};

      for (const { workflows, stepsById, stepsByWorkflowId } of fetched) {
        if (workflows?.[0]) mergedWF.push(workflows[0]);

        Object.assign(mergedStepsById, stepsById);
        Object.assign(mergedStepsByWfId, stepsByWorkflowId);
      }

      // apply batch changes
      dataStore.setState(
        produce(draft => {
          // remove
          const removeSet = new Set(removeIds.map(Number));
          draft.workflows = draft.workflows.filter(
            w => !removeSet.has(Number(w.work_order_workflow_id))
          );
          removeSet.forEach(id => {
            (draft.stepsByWorkflowId[id] || []).forEach(sid => {
              delete draft.stepsById[sid];
            });
            delete draft.stepsByWorkflowId[id];
          });

          // add workflows
          const existingIds = new Set(
            draft.workflows.map(w => w.work_order_workflow_id)
          );
          mergedWF.forEach(wf => {
            if (!existingIds.has(wf.work_order_workflow_id)) {
              draft.workflows.push(wf);
            }
          });

          // merge steps
          Object.assign(draft.stepsById, mergedStepsById);
          Object.assign(draft.stepsByWorkflowId, mergedStepsByWfId);

          // update notes
          draft.workflows.forEach(wf => {
            const n = preNotesEdit[wf.work_order_workflow_id];
            if (n !== undefined) wf.workflow_note = n;
          });

          // update line numbers
          draft.workflows.forEach(wf => {
            const match = combinedLineData.find(
              c =>
                Number(c.work_order_workflow_id) === Number(wf.work_order_workflow_id) ||
                (c.uuid_id && wf.work_order_workflow_id === c.uuid_id)
            );
            if (match) wf.line_number = match.line_number;
          });

          // rebuild workflowsById
          draft.workflowsById = Object.fromEntries(
            draft.workflows.map(w => [w.work_order_workflow_id, w])
          );
        })
      );

    } catch (e) {
      console.error("batchUpdateWorkflows error", e);
    }
  },

  // ───────────────────────────
  // LOAD SERIES CHILDREN
  // ───────────────────────────
  loadSeriesChildren: async (sono, parentStepId, workflowId, seriesNum, requiredOnly = true) => {
    const dataStore = useWorkflowDataStore;

    try {
      const { newSteps, childIds } = await fetchSeriesChildrenNormalized(
        sono, workflowId, seriesNum, requiredOnly, parentStepId
      );

      if (!childIds.length) return;

      dataStore.setState(
        produce(draft => {
          const parent = draft.stepsById[parentStepId];
          if (!parent) return;

          const prev = parent.childrenIds || [];
          const next = childIds;

          const removed = prev.filter(id => !next.includes(id));

          parent.childrenIds = next;

          Object.assign(draft.stepsById, newSteps);

          removed.forEach(id => delete draft.stepsById[id]);
        })
      );
    } catch (e) {
      console.error("loadSeriesChildren error", e);
    }
  },

  // ───────────────────────────
  // INCOMPLETE WORKFLOWS
  // ───────────────────────────
  fetchIncompleteWorkflowsSteps: async (sono, WorkflowId, stepComp, stepReq) => {
    const setUI = useWorkflowUIStore.getState();
    const setData = useWorkflowDataStore.getState();

    setUI.setLoading(true);
    setUI.setInitialLoading(true);

    try {
      const res = await fetchIncompleteNormalizedWorkflows(
        sono, WorkflowId, stepComp, stepReq
      );
      setData.setWorkflows(res);
    } finally {
      setUI.setLoading(false);
      setUI.setInitialLoading(false);
    }
  },

  // ───────────────────────────
  // NON-COMPLETED WORKFLOWS
  // ───────────────────────────
  fetchNonCompletedWorkflows: async (sono, stepReq, openFlag) => {
    const setUI = useWorkflowUIStore.getState();
    const setData = useWorkflowDataStore.getState();

    setUI.setLoading(true);
    setUI.setInitialLoading(true);

    try {
      const res = await fetchNonCompletedNormalizedWorkflows(
        sono, stepReq, openFlag
      );
      setData.setWorkflows(res);
    } finally {
      setUI.setLoading(false);
      setUI.setInitialLoading(false);
    }
  }
}));

export default useWorkflowAsyncStore;
