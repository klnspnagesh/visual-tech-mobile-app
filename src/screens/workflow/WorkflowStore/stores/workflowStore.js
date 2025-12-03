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
    expandedSteps: {},
    collapsedSections: {},

    // ────────────────────────────────
    // 🧩 Fetch workflows
    // ────────────────────────────────
    fetchWorkflows: async sono => {
      set({loading: true, initialLoading: true});
      try {
        const {workflows, stepsById, stepsByWorkflowId, } =
          await fetchNormalizedWorkflows(sono);
        set({
          workflows, stepsById, stepsByWorkflowId, workflowsById: Object.fromEntries(
            workflows.map(w => [w.work_order_workflow_id, w])
          )
        });
      } catch (error) {
        console.error('Fetch error in fetchWorkflows:', error);
      } finally {
        set({loading: false, initialLoading: false});
      }
    },

    toggleSection: (wfId) =>
      set((state) => ({
        collapsedSections: {
          ...state.collapsedSections,
          [wfId]: !state.collapsedSections[wfId],
        },
      })),

    setCollapsedSections: (obj) =>
      set({ collapsedSections: obj }),


    toggleStep: (id) => set((state) => ({
      expandedSteps: {
        ...state.expandedSteps,
        [id]: !state.expandedSteps[id],
      }
    })),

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

            // Merge steps
            draft.stepsById = { ...draft.stepsById, ...mergedStepsById };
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

            // 5️⃣ 🔥 VERY IMPORTANT → Rebuild workflowsById
            draft.workflowsById = {};
            draft.workflows.forEach(wf => {
              draft.workflowsById[wf.work_order_workflow_id] = wf;
            });
          }),
        );

      } catch (err) {
        console.error('Error in batchUpdateWorkflows:>>>????', err);
      }
    },
    getChildrenOf: (stepId) => { const step = get().stepsById[stepId]; return step?.childrenIds || []; },
    // ────────────────────────────────
    // 🔁 Update a single step
    // ────────────────────────────────
    updateStep: (stepId, updates) => {

      set(
        produce(draft => {
          const step = draft.stepsById[stepId];
          if (step) Object.assign(step, updates);
        }),
      );
    },

    // ✅ Mark step as complete
    completeStep: stepId => get().updateStep(stepId, {step_complete: 1}),
    // ✅ Generic workflow updater (by workflow_id)
    updateWorkflow: (workflowId, updates) =>
      set(
        produce(draft => {
          const id = Number(workflowId);

          // Ensure map exists
          if (!draft.workflowsById) return;

          const wf = draft.workflowsById[id];

          if (wf) {
            Object.assign(wf, updates);
          }
        })
      ),

    // ✅ Generic updater for nested arrays (tags, notes, attachments, Equipments, etc.)
    updateWorkflowArray: (workflowId, key, updaterFn) =>
      set(
        produce(draft => {
          const id = Number(workflowId);
          const wf = draft.workflows.find(
            w => Number(w.work_order_workflow_id) === id
          );
          if (!wf) return;

          // Always convert to array before updating
          const currentList = Array.isArray(wf[key]) ? [...wf[key]] : [];

          // Let user mutate using updaterFn
          const updatedList = updaterFn(currentList);

          wf[key] = updatedList;
        })
      ),

    updateWorkflowByIdArray: (workflowId, key, updaterFn) =>
      set(produce(draft => {
        const id = Number(workflowId);
        const wf = draft.workflowsById[id];
        if (!wf) return;

        // Safe copy of array
        const currentList = Array.isArray(wf[key]) ? [...wf[key]] : [];

        // User logic update
        const updatedList = updaterFn(currentList);
        wf[key] = updatedList;
      })),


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
      set({ loading: true, initialLoading: true });
      try {
        const { workflows, stepsById, stepsByWorkflowId } =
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
          workflowsById: Object.fromEntries(
            workflows.map(w => [w.work_order_workflow_id, w])
          ),
        });
      } finally {
        set({ loading: false, initialLoading: false });
      }
    },


    fetchNonCompletedWorkflows: async (
      sono,
      stepRequired = false,
      openFlag,
    ) => {
      set({ loading: true, initialLoading: true });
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
          workflowsById: Object.fromEntries(
            data.workflows.map(w => [w.work_order_workflow_id, w])
          ),
        });
      } finally {
        set({ loading: false, initialLoading: false });
      }
    },

    loadSeriesChildren: async (
      sono,
      parentStepId,
      workflowId,
      seriesNumber,
      requiredOnly = true,
    ) => {
      try {
        const { newSteps, childIds } = await fetchSeriesChildrenNormalized(
          sono,
          workflowId,
          seriesNumber,
          requiredOnly,
          parentStepId
        );

        if (!childIds.length) return;


        set(produce(draft => {
          const parent = draft.stepsById[parentStepId];
          if (!parent) return;

          const prevChildIds = parent.childrenIds || [];
          const nextChildIds = childIds;
          // Find removed children
          const removed = prevChildIds.filter(id => !nextChildIds.includes(id));

          // Update parent childrenIds
          parent.childrenIds = nextChildIds;

          // Add new steps
          Object.assign(draft.stepsById, newSteps);

          // Delete removed children
          removed.forEach(id => {
            delete draft.stepsById[id];
          });
        }));

      } catch (error) {
        console.error(error);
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
        expandedSteps: {},
        collapsedSections: {},
      }),
  })),
);

export default useWorkflowStore;
