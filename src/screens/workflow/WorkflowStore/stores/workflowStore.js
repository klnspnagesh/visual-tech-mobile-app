// WorkflowStore/stores/workflowStore.js
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { produce } from 'immer';
import { fetchIncompleteNormalizedWorkflows, fetchNonCompletedNormalizedWorkflows, fetchNormalizedWorkflows, fetchSeriesChildrenNormalized, fetchSingleNormalizedWorkflow } from '../Services/workflowDbService';

const useWorkflowStore = create(
  devtools((set, get) => ({
    workflows: [],
    stepsById: {},
    stepsByWorkflowId: {},
    loading: false,
    initialLoading: false,

    // ────────────────────────────────
    // 🧩 Fetch workflows
    // ────────────────────────────────
    fetchWorkflows: async sono => {
      set({loading: true, initialLoading: true});
      try {
        const {workflows, stepsById, stepsByWorkflowId} =
          await fetchNormalizedWorkflows(sono);

        set({workflows, stepsById, stepsByWorkflowId});
      } catch (error) {
        console.error('Fetch error in fetchWorkflows:', error);
      } finally {
        set({loading: false, initialLoading: false});
      }
    },

    batchUpdateWorkflows: async ({
      sono,
      newWorkflowIds = [],
      preNotesEdit = {},
      combinedLineData = [],
      removeIds = [],
    }) => {
      try {
        // Fetch new workflows first (so we have everything ready before the update)
        const fetchedData = await Promise.all(
          newWorkflowIds.map(id => fetchSingleNormalizedWorkflow(sono, id)),
        );
        const mergedWorkflows = [];
        const mergedStepsById = {};
        const mergedStepsByWorkflowId = {};

        for (const {workflows, stepsById, stepsByWorkflowId} of fetchedData) {
          if (workflows?.[0]) mergedWorkflows.push(workflows[0]);
          Object.assign(mergedStepsById, stepsById);
          Object.assign(mergedStepsByWorkflowId, stepsByWorkflowId);
        }

        // ✅ One single state update — no multiple re-renders
        set(
          produce(draft => {
            // 1️⃣ Remove workflows
            if (removeIds.length > 0) {
              // normalize removeIds to numbers
              const removeSet = new Set(removeIds.map(id => Number(id)));

              draft.workflows = draft.workflows.filter(
                w => !removeSet.has(Number(w.work_order_workflow_id)),
              );

              removeSet.forEach(id => {
                const stepIds = draft.stepsByWorkflowId[id] || [];
                stepIds.forEach(sid => delete draft.stepsById[sid]);
                delete draft.stepsByWorkflowId[id];
              });
            }

            // 2️⃣ Add new workflows
            const existingIds = new Set(
              draft.workflows.map(w => w.work_order_workflow_id),
            );
            mergedWorkflows.forEach(wf => {
              if (!existingIds.has(wf.work_order_workflow_id)) {
                draft.workflows.push(wf);
              }
            });

            draft.stepsById = {...draft.stepsById, ...mergedStepsById};
            draft.stepsByWorkflowId = {
              ...draft.stepsByWorkflowId,
              ...mergedStepsByWorkflowId,
            };

            // 3️⃣ Update notes
            draft.workflows.forEach(wf => {
              const note = preNotesEdit[wf.work_order_workflow_id];
              if (note !== undefined) wf.workflow_note = note;
            });

            // 4️⃣ Update line numbers
            draft.workflows.forEach(wf => {
              const match = combinedLineData.find(
                c =>
                  c.work_order_workflow_id === wf.work_order_workflow_id ||
                  (c.uuid_id && wf.work_order_workflow_id === c.uuid_id),
              );
              if (match) wf.line_number = match.line_number;
            });
          }),
        );
      } catch (err) {
        console.error('Error in batchUpdateWorkflows:>>>????', err);
      }
    },

    // ────────────────────────────────
    // 🔁 Update a single step
    // ────────────────────────────────
    updateStep: (stepId, updates) =>
      set(
        produce(draft => {
          const step = draft.stepsById[stepId];
          if (step) Object.assign(step, updates);
        }),
      ),

    // ✅ Mark step as complete
    completeStep: stepId => get().updateStep(stepId, {step_complete: 1}),

    // ✅ Toggle expanded/collapsed state for series
    toggleSeries: stepId =>
      set(
        produce(draft => {
          const step = draft.stepsById[stepId];
          if (step) step._expanded = !step._expanded;
        }),
      ),
    // ✅ Generic workflow updater (by workflow_id)
    updateWorkflow: (workflowId, updates) =>
      set(
        produce(draft => {
          const wf = draft.workflows.find(
            w => Number(w.work_order_workflow_id) === Number(workflowId),
          );
          if (wf) Object.assign(wf, updates);
        }),
      ),

    // ✅ Generic updater for nested arrays (tags, notes, attachments, Equipments, etc.)
    updateWorkflowArray: (workflowId, key, updaterFn) =>
      set(
        produce(draft => {
          const wf = draft.workflows.find(
            w => Number(w.work_order_workflow_id) === Number(workflowId),
          );
          if (wf && Array.isArray(wf[key])) {
            wf[key] = updaterFn([...wf[key]]);
          }
        }),
      ),

    // ✅ Step-level updates (for Workflows_steps or children)
    updateStepField: (workflowId, stepId, updates) =>
      set(
        produce(draft => {
          const wf = draft.workflows.find(
            w => Number(w.work_order_workflow_id) === Number(workflowId),
          );
          const step = wf?.Workflows_steps?.find(
            s => Number(s.workorder_step_id) === Number(stepId),
          );
          if (step) Object.assign(step, updates);
        }),
      ),
    fetchIncompleteWorkflowsSteps: async (
      sono,
      workflowItemID,
      stepCompleted,
      stepRequired,
    ) => {
      set({loading: true, initialLoading: true});
      try {
        const {workflows, stepsById, stepsByWorkflowId} =
          await fetchIncompleteNormalizedWorkflows(
            sono,
            workflowItemID,
            stepCompleted,
            stepRequired,
          );
        set({
          workflows,
          stepsById,
          stepsByWorkflowId,
        });
      } catch (error) {
      } finally {
        set({loading: false, initialLoading: false});
      }
    },

    fetchNonCompletedWorkflows: async (
      sono,
      stepRequired = false,
      openFlag,
    ) => {
      set({loading: true, initialLoading: true});
      try {
        const data = await fetchNonCompletedNormalizedWorkflows(
          sono,
          stepRequired,
          openFlag,
        );
        set({
          workflows: data.workflows,
          stepsById: data.stepsById,
          stepsByWorkflowId: data.stepsByWorkflowId,
        });
      } catch (error) {
        console.error('Error loading non-completed workflows:', error);
      } finally {
        set({loading: false, initialLoading: false});
      }
    },

    // In workflowStore.js
    loadSeriesChildren: async (
      sono,
      parentStepId,
      workflowId,
      seriesNumber,
      requiredOnly = true,
    ) => {
      try {
        const {newSteps, childIds} = await fetchSeriesChildrenNormalized(
          sono,
          workflowId,
          seriesNumber,
          requiredOnly,
        );

        if (Object.keys(newSteps).length === 0) return;

        set(
          produce(draft => {
            // Add new steps
            Object.assign(draft.stepsById, newSteps);

            // Attach to parent
            const parent = draft.stepsById[parentStepId];
            if (parent) {
              parent.childrenIds = childIds;
              parent._expanded = true;
            }

            // Update top-level list for this workflow
            const wfSteps = draft.stepsByWorkflowId[workflowId] || [];
            draft.stepsByWorkflowId[workflowId] = Array.from(
              new Set([...wfSteps, ...childIds]),
            ).filter(id => {
              const s = draft.stepsById[id];
              return s.series_number == null || s.type === 'Create Series';
            });
          }),
        );
      } catch (error) {
      } finally {
        set({loading: false, initialLoading: false});
      }
    },

    // ────────────────────────────────
    // 🧹 Clear workflows (resets in memory)
    // ────────────────────────────────
    clearWorkflows: () =>
      set({
        workflows: [],
        stepsById: {},
        stepsByWorkflowId: {},
        loading: false,
        initialLoading: false,
      }),
  })),
);

export default useWorkflowStore;
