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
import { buildLineNumberMap, isNonEmptyArray, isNonEmptyObject, toFiniteNumber } from './StoreHelpers';

const useWorkflowAsyncStore = create(() => ({

  // ───────────────────────────
  // MAIN FETCH
  // ───────────────────────────
  fetchWorkflows: async (sono, assignmentId) => {
    const setUI = useWorkflowUIStore.getState();
    const setData = useWorkflowDataStore.getState();

    setUI.setLoading(true);
    setUI.setInitialLoading(true);

    try {
      const { workflows, stepsById, stepsByWorkflowId } =
        await fetchNormalizedWorkflows(sono, assignmentId);
      setData.setWorkflows({ workflows, stepsById, stepsByWorkflowId });
      setUI.initExpandedSteps(Object.keys(stepsById));
    } catch (err) {
      console.error("fetchWorkflows error", err);
    } finally { 
      setUI.setLoading(false);
      setUI.setInitialLoading(false);
    }
  },


  // ───────────────────────────
  // BATCH UPDATE ADD/REMOVE/MERGE WORKFLOWS (NULL-SAFE)
  // ───────────────────────────
  batchUpdateWorkflows: async ({
    sono,
    newWorkflowIds = [],
    preNotesEdit = {},
    combinedLineData = [],
    removeIds = [],
    assignmentId = null
  }) => {
    const dataStore = useWorkflowDataStore;
    // const setUI = useWorkflowUIStore.getState();
    try {
      // --------------- FETCH (only if we have usable IDs) ----------------
      let fetched = [];
      if (isNonEmptyArray(newWorkflowIds)) {
        const ids = newWorkflowIds
          .filter((id) => id !== null && id !== undefined && String(id).trim() !== '');
        if (ids.length > 0) {
          fetched = await Promise.all(ids.map((id) => fetchSingleNormalizedWorkflow(sono, id, assignmentId)));
        }
      }

      // --------------- MERGE FETCHED ----------------
      const mergedWF = [];
      const mergedStepsById = {};
      const mergedStepsByWfId = {};

      if (isNonEmptyArray(fetched)) {
        for (const pack of fetched) {
          if (!pack) continue;
          const { workflows, stepsById, stepsByWorkflowId } = pack;
          if (isNonEmptyArray(workflows) && workflows[0]) mergedWF.push(workflows[0]);
          if (stepsById && typeof stepsById === 'object') Object.assign(mergedStepsById, stepsById);
          if (stepsByWorkflowId && typeof stepsByWorkflowId === 'object') {
            Object.assign(mergedStepsByWfId, stepsByWorkflowId);
          }
        }
      }

      // --------------- PRECOMPUTE HELPERS ----------------
      const removedArray = 
        (removeIds ?? [])
          .filter((id) => id !== null && id !== undefined)
      ;
      const removeSet = new Set(removedArray);

      const hasRemovals = removeSet.size > 0;
      const hasAdds = isNonEmptyArray(mergedWF);
      const hasStepMerges = isNonEmptyObject(mergedStepsById) || isNonEmptyObject(mergedStepsByWfId);
      const hasNotesEdit = isNonEmptyObject(preNotesEdit);
      const lineMap = buildLineNumberMap(combinedLineData);
      const hasLineData = lineMap.size > 0;

      // --------------- APPLY IN ONE STATE UPDATE ----------------
      console.log('[batchUpdate] mergedStepsByWfId keys:', Object.keys(mergedStepsByWfId));
      for (const [k, v] of Object.entries(mergedStepsByWfId)) {
        console.log('[batchUpdate] wfId', k, '→ tree top-level count:', Array.isArray(v) ? v.length : v, JSON.stringify(v).substring(0, 300));
      }
      dataStore.setState(
        produce((draft) => {
          draft.workflows = draft.workflows || [];
          draft.stepsById = draft.stepsById || {};
          draft.stepsByWorkflowId = draft.stepsByWorkflowId || {};

          // 1) REMOVE workflows and their steps (if requested)
          if (hasRemovals) {
            // remove workflows
            draft.workflows = draft.workflows.filter((w) => {
              const woWfIdNum = Number(w.work_order_workflow_id);
              const idNum = Number.isNaN(woWfIdNum) ? w.work_order_workflow_id : toFiniteNumber(w && w.work_order_workflow_id);
              return !removeSet.has(idNum);
            });

            // remove steps linked to removed workflows
            removeSet.forEach((idNum) => {
              const wfIdStr = String(idNum);
              const wfKey =
                draft.stepsByWorkflowId[wfIdStr] !== undefined
                  ? wfIdStr
                  : (draft.stepsByWorkflowId[idNum] !== undefined ? idNum : null);

              if (wfKey !== null) {
                const stepIds = draft.stepsByWorkflowId[wfKey] || [];
                stepIds.forEach((sid) => {
                  delete draft.stepsById[sid];
                });
                delete draft.stepsByWorkflowId[wfKey];
              }
            });
          }

          // 2) ADD workflows (new ones only)
          if (hasAdds) {
            draft.workflows.forEach((wf, idx) => {
              const byId = draft.workflowsById[String(wf.work_order_workflow_id)];
              if (byId) draft.workflows[idx] = byId;
            });

            const existingIds = new Set(draft.workflows.map((w) => String(w.work_order_workflow_id)));
            mergedWF.forEach((wf) => {
              const wfIdStr = String(wf.work_order_workflow_id);
              if (!existingIds.has(wfIdStr)) {
                draft.workflows.push(wf);
              }
            });
          }

          // 3) MERGE steps
          if (hasStepMerges) {
            if (isNonEmptyObject(mergedStepsById)) {
              Object.assign(draft.stepsById, mergedStepsById);
            }
            if (isNonEmptyObject(mergedStepsByWfId)) {
              Object.assign(draft.stepsByWorkflowId, mergedStepsByWfId);
            }
          }

          // 4) APPLY notes
          if (hasNotesEdit) {
            draft.workflows.forEach((wf) => {
              const keyStr = String(wf.work_order_workflow_id);
              // accept both string and numeric keys
              const keyNumStr = Number.isFinite(Number(wf.work_order_workflow_id))
                ? String(Number(wf.work_order_workflow_id))
                : null;

              const note = preNotesEdit[keyStr] ?? (keyNumStr ? preNotesEdit[keyNumStr] : undefined);
              if (note !== undefined) {
                wf.workflow_note = note;
              }
            });
          }

          // 5) APPLY line numbers
          if (hasLineData) {
            draft.workflows.forEach((wf) => {
              const wfIdStr = String(wf.work_order_workflow_id);
              const ln =
                lineMap.get(wfIdStr) ??
                (wf && wf.uuid_id ? lineMap.get(String(wf.uuid_id)) : undefined);

              if (ln !== undefined) {
                wf.line_number = ln;
              }
            });
          }

          // 6) REBUILD workflowsById (normalize keys to strings)
          // Before overwriting, capture non-empty array fields that were written
          // by updateWorkflowArray (e.g. Equipments) and are absent from draft.workflows.
          const savedArrayFields = {};
          for (const [id, wf] of Object.entries(draft.workflowsById)) {
            const arrays = {};
            for (const [k, v] of Object.entries(wf)) {
              if (Array.isArray(v) && v.length > 0) arrays[k] = [...v];
            }
            if (Object.keys(arrays).length > 0) savedArrayFields[id] = arrays;
          }

          draft.workflowsById = Object.fromEntries(
            draft.workflows.map((w) => [String(w.work_order_workflow_id), w])
          );

          // Restore arrays that draft.workflows had empty but workflowsById had populated.
          for (const [id, arrays] of Object.entries(savedArrayFields)) {
            const wf = draft.workflowsById[id];
            if (!wf) continue;
            for (const [k, v] of Object.entries(arrays)) {
              if (!Array.isArray(wf[k]) || wf[k].length === 0) wf[k] = v;
            }
          }

          // 7) PRECOMPUTE RENDER ORDER by line_number (stable tie-breaker)
          const sorted = [...draft.workflows].sort((a, b) => {
            const la = toFiniteNumber(a && a.line_number);
            const lb = toFiniteNumber(b && b.line_number);
            if (la !== lb) return la - lb;

            const ida = toFiniteNumber(a && a.work_order_workflow_id);
            const idb = toFiniteNumber(b && b.work_order_workflow_id);
            if (ida !== idb) return ida - idb;

            return String(a && a.work_order_workflow_id)
              .localeCompare(String(b && b.work_order_workflow_id));
          });

        })
      );

      // Initialize expandedSteps for newly added steps so series children show open
      if (isNonEmptyObject(mergedStepsById)) {
        useWorkflowUIStore.getState().initExpandedSteps(Object.keys(mergedStepsById));
      }

      const afterState = dataStore.getState().stepsByWorkflowId;
      for (const k of Object.keys(mergedStepsByWfId)) {
        console.log('[batchUpdate] AFTER setState wfId', k, '→ top-level count:', Array.isArray(afterState[k]) ? afterState[k].length : 'missing', JSON.stringify(afterState[k]).substring(0, 300));
      }
    } catch (e) {
      console.error('batchUpdateWorkflows error', e);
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
  fetchIncompleteWorkflowsSteps: async (sono, WorkflowId, stepComp, stepReq, assignmentId) => {
    const setUI = useWorkflowUIStore.getState();
    const setData = useWorkflowDataStore.getState();

    setUI.setLoading(true);
    setUI.setInitialLoading(true);

    try {
      const res = await fetchIncompleteNormalizedWorkflows(
        sono, WorkflowId, stepComp, stepReq, assignmentId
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
  fetchNonCompletedWorkflows: async (sono, stepReq, openFlag, assignmentId) => {
    const setUI = useWorkflowUIStore.getState();
    const setData = useWorkflowDataStore.getState();

    setUI.setLoading(true);
    setUI.setInitialLoading(true);

    try {
      const res = await fetchNonCompletedNormalizedWorkflows(
        sono, stepReq, openFlag, assignmentId
      );
      setData.setWorkflows(res);
    } finally {
      setUI.setLoading(false);
      setUI.setInitialLoading(false);
    }
  }
}));

export default useWorkflowAsyncStore;
