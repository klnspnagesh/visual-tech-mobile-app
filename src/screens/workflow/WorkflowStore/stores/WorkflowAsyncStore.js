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
import { workflowCmpltStatus } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';

const useWorkflowAsyncStore = create(() => ({

  // ───────────────────────────
  // MAIN FETCH
  // ───────────────────────────
  fetchWorkflows: async (sono, assignmentId) => {
    const setUI = useWorkflowUIStore.getState();
    const setData = useWorkflowDataStore.getState();

    setUI.setLoading(true);
    setUI.setInitialLoading(true);
    setUI.clearRemainingViews();

    try {
      const { workflows, stepsById, stepsByWorkflowId } =
        await fetchNormalizedWorkflows(sono, assignmentId);
      setData.setWorkflows({ workflows, stepsById, stepsByWorkflowId });
      setUI.initExpandedSteps(Object.keys(stepsById));

      // Collect all automation workflow IDs from loaded steps.
      // These were excluded from getWoWorkFlow (response_workflow_id IS NULL filter)
      // so they're absent from workflowsById. Register them via batchUpdateWorkflows
      // as childWorkflowIds so NestedWorkflowSection can find them without a render loop.
      const automationWfIdSet = new Set();
      for (const step of Object.values(stepsById)) {
        for (const id of (step.automation_work_flow_ids || [])) {
          if (id != null) { automationWfIdSet.add(String(id)); }
        }
      }
      if (automationWfIdSet.size > 0) {
        await useWorkflowAsyncStore.getState().batchUpdateWorkflows({
          sono,
          newWorkflowIds: [],
          childWorkflowIds: [...automationWfIdSet],
          assignmentId,
        });
      }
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
    childWorkflowIds = [],  // fetched for step data but NOT added as top-level sections
    preNotesEdit = {},
    combinedLineData = [],
    removeIds = [],
    assignmentId = null
  }) => {
    const dataStore = useWorkflowDataStore;
    // const setUI = useWorkflowUIStore.getState();
    try {
      // --------------- FETCH (regular + child workflows) ----------------
      const allFetchIds = [...newWorkflowIds, ...childWorkflowIds]
        .filter((id) => id !== null && id !== undefined && String(id).trim() !== '');

      let fetched = [];
      if (allFetchIds.length > 0) {
        fetched = await Promise.all(allFetchIds.map((id) => fetchSingleNormalizedWorkflow(sono, id, assignmentId)));
      }

      // --------------- MERGE FETCHED ----------------
      const childIdSet = new Set(childWorkflowIds.map(String));
      const mergedWF = [];
      const mergedChildWF = [];  // automation workflows — workflowsById only, not workflows[]
      const mergedStepsById = {};
      const mergedStepsByWfId = {};

      if (isNonEmptyArray(fetched)) {
        for (const pack of fetched) {
          if (!pack) continue;
          const { workflows, stepsById, stepsByWorkflowId } = pack;
          if (isNonEmptyArray(workflows) && workflows[0]) {
            const isChild = childIdSet.has(String(workflows[0].work_order_workflow_id));
            if (!isChild) {
              mergedWF.push(workflows[0]);
            } else {
              // child workflows: not a top-level section but need to be in workflowsById
              // so SectionHeaderItems can find the workflow name/data
              mergedChildWF.push(workflows[0]);
            }
          }
          if (stepsById && typeof stepsById === 'object') Object.assign(mergedStepsById, stepsById);
          if (stepsByWorkflowId && typeof stepsByWorkflowId === 'object') {
            Object.assign(mergedStepsByWfId, stepsByWorkflowId);
          }
        }
      }

      // --------------- PRECOMPUTE HELPERS ----------------
      // Also evict any child (automation) workflows from draft.workflows so they
      // don't appear as top-level sections. Steps are re-merged from the fresh
      // fetch in step 3, so nothing is lost.
      const removedArray =
        [...(removeIds ?? []), ...childWorkflowIds]
          .filter((id) => id !== null && id !== undefined)
      ;
      // Normalise to strings so Set.has() works regardless of the caller's type
      const removeSet = new Set(removedArray.map(String));

      const hasRemovals = removeSet.size > 0;
      const hasAdds = isNonEmptyArray(mergedWF);
      const hasStepMerges = isNonEmptyObject(mergedStepsById) || isNonEmptyObject(mergedStepsByWfId);
      const hasNotesEdit = isNonEmptyObject(preNotesEdit);
      const lineMap = buildLineNumberMap(combinedLineData);
      const hasLineData = lineMap.size > 0;

      // --------------- APPLY IN ONE STATE UPDATE ----------------

      dataStore.setState(
        produce((draft) => {
          draft.workflows = draft.workflows || [];
          draft.stepsById = draft.stepsById || {};
          draft.stepsByWorkflowId = draft.stepsByWorkflowId || {};

          // 1) REMOVE workflows and their steps (if requested)
          if (hasRemovals) {
            // remove workflows — compareSet contains strings; use String() for consistent lookup
            draft.workflows = draft.workflows.filter((w) => {
              return !removeSet.has(String(w.work_order_workflow_id));
            });

            // remove steps linked to removed workflows
            removeSet.forEach((wfIdStr) => {
              const stepIds = draft.stepsByWorkflowId[wfIdStr] || [];
              stepIds.forEach((sid) => {
                delete draft.stepsById[sid];
              });
              delete draft.stepsByWorkflowId[wfIdStr];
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
          // Before overwriting, capture:
          // (a) non-empty array fields written by updateWorkflowArray (e.g. Equipments)
          // (b) child-only WFs that are NOT being removed this round — e.g. when a nested
          //     Yes/No step adds its own automation WFs, sibling automation WFs registered
          //     by the parent step must survive the rebuild.
          const savedArrayFields = {};
          const prevChildOnlyWFs = {};
          const mainWfIdSet = new Set(draft.workflows.map(w => String(w.work_order_workflow_id)));
          for (const [id, wf] of Object.entries(draft.workflowsById)) {
            const arrays = {};
            for (const [k, v] of Object.entries(wf)) {
              if (Array.isArray(v) && v.length > 0) arrays[k] = [...v];
            }
            if (Object.keys(arrays).length > 0) savedArrayFields[id] = arrays;

            if (!mainWfIdSet.has(id) && !removeSet.has(id)) {
              prevChildOnlyWFs[id] = wf;
            }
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

          // Restore child-only WFs from the previous state that aren't being replaced.
          for (const [id, wf] of Object.entries(prevChildOnlyWFs)) {
            if (!draft.workflowsById[id]) {
              draft.workflowsById[id] = wf;
            }
          }

          // Register child (automation) workflows in workflowsById so
          // SectionHeaderItems can read their name/data when rendered inline.
          // Always overwrite — this data was just re-fetched, so it's fresher than prevChildOnlyWFs.
          for (const wf of mergedChildWF) {
            draft.workflowsById[String(wf.work_order_workflow_id)] = wf;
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

      // Start automation (child) workflow sections expanded by default
      if (mergedChildWF.length > 0) {
        useWorkflowUIStore.getState().toggleNewSections(
          mergedChildWF.map(wf => String(wf.work_order_workflow_id)),
          { defaultCollapsed: true }
        );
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

      const childIdSet = new Set(childIds.map(String));

      dataStore.setState(
        produce(draft => {
          const parent = draft.stepsById[parentStepId];
          if (!parent) return;

          parent.childrenIds = childIds;
          Object.assign(draft.stepsById, newSteps);

          // Filter the Series node's children in the workflow tree so the UI
          // shows only the incomplete/required children that loadSeriesChildren
          // returned — without deleting step data from stepsById (which would
          // cause WorkFlowSteps to return null and break other renderers).
          const wfNodes = draft.stepsByWorkflowId[String(workflowId)]
                       ?? draft.stepsByWorkflowId[workflowId];
          if (Array.isArray(wfNodes)) {
            const filterSeriesNode = (nodes) => {
              for (const node of nodes) {
                if (String(node.id) === String(parentStepId)) {
                  node.children = (node.children || []).filter(
                    child => childIdSet.has(String(child.id))
                  );
                  return;
                }
                filterSeriesNode(node.children || []);
              }
            };
            filterSeriesNode(wfNodes);
          }
        })
      );
    } catch (e) {
      console.error("loadSeriesChildren error", e);
    }
  },

  loadIncompleteWorkflowSteps: async (sono, workflowId, stepComp, stepReq, assignmentId, _visited = new Set()) => {
    const dataStore = useWorkflowDataStore;
    _visited.add(String(workflowId));

    try {
      let { stepsById: newSteps, stepsByWorkflowId: newTree } =
        await fetchIncompleteNormalizedWorkflows(sono, workflowId, stepComp, stepReq, assignmentId);

      let filteredNodes = newTree[workflowId] ?? newTree[String(workflowId)] ?? [];

      if (filteredNodes.length === 0 && stepReq) {
        const openResult = await fetchIncompleteNormalizedWorkflows(sono, workflowId, stepComp, false, assignmentId);
        newSteps = openResult.stepsById;
        newTree = openResult.stepsByWorkflowId;
        filteredNodes = newTree[workflowId] ?? newTree[String(workflowId)] ?? [];
      }

      if (filteredNodes.length === 0) {
        dataStore.getState().updateWorkflow(workflowId, { workflow_complete: 1 });
        await workflowCmpltStatus(workflowId, 1);
        return;
      }

      const automationIds = new Set();
      for (const step of Object.values(newSteps || {})) {
        for (const wfId of (step.automation_work_flow_ids || [])) {
          if (wfId != null) { automationIds.add(String(wfId)); }
        }
      }
      if (automationIds.size > 0) {
        await useWorkflowAsyncStore.getState().batchUpdateWorkflows({
          sono,
          newWorkflowIds: [],
          childWorkflowIds: [...automationIds],
          assignmentId,
        });
      }

      dataStore.setState(
        produce((draft) => {
          if (isNonEmptyObject(newSteps)) {
            Object.assign(draft.stepsById, newSteps);
          }

          const existingKey = Object.prototype.hasOwnProperty.call(draft.stepsByWorkflowId, String(workflowId))
            ? String(workflowId)
            : Object.prototype.hasOwnProperty.call(draft.stepsByWorkflowId, workflowId)
              ? workflowId
              : String(workflowId);

          draft.stepsByWorkflowId[existingKey] = filteredNodes;
        })
      );

      // Marks this workflow as "view remaining" — RecursiveStep hides any of its
      // steps that are already complete. stepsByWorkflowId above is the same key
      // every other renderer already reads, so nothing downstream needs to know
      // this fetch was a filtered one instead of a normal one.
      useWorkflowUIStore.getState().setRemainingView(workflowId, true);

      const { workflowsById } = useWorkflowDataStore.getState();
      for (const childWfId of automationIds) {
        if (_visited.has(childWfId) || workflowsById[childWfId]?.workflow_complete === 1) { continue; }
        await useWorkflowAsyncStore.getState().loadIncompleteWorkflowSteps(
          sono, childWfId, stepComp, stepReq, assignmentId, _visited
        );
      }
    } catch (e) {
      console.error('loadIncompleteWorkflowSteps error', e);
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

      // Register automation child workflows — same as fetchWorkflows
      const automationIds = new Set();
      for (const step of Object.values(res.stepsById)) {
        for (const wfId of (step.automation_work_flow_ids || [])) {
          if (wfId != null) { automationIds.add(String(wfId)); }
        }
      }
      if (automationIds.size > 0) {
        await useWorkflowAsyncStore.getState().batchUpdateWorkflows({
          sono,
          newWorkflowIds: [],
          childWorkflowIds: [...automationIds],
          assignmentId,
        });
      }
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

      // Register automation child workflows so NestedWorkflowSection can find them —
      // same pattern as fetchWorkflows and fetchIncompleteWorkflowsSteps.
      const automationIds = new Set();
      for (const step of Object.values(res.stepsById || {})) {
        for (const wfId of (step.automation_work_flow_ids || [])) {
          if (wfId != null) { automationIds.add(String(wfId)); }
        }
      }
      if (automationIds.size > 0) {
        await useWorkflowAsyncStore.getState().batchUpdateWorkflows({
          sono,
          newWorkflowIds: [],
          childWorkflowIds: [...automationIds],
          assignmentId,
        });
      }
    } finally {
      setUI.setLoading(false);
      setUI.setInitialLoading(false);
    }
  }
}));

export default useWorkflowAsyncStore;
