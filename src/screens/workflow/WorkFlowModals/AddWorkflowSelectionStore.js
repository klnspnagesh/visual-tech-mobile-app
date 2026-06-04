import { create } from 'zustand';

const reindex = arr => arr.map((w, i) => ({ ...w, line_number: i + 1 }));

const useAddWorkflowSelectionStore = create((set, get) => ({
  combinedWorkflows: [],
  willBeRemovedWorkflows: [],
  preNotesEdit: {},

  // Call once on mount with workflows fetched from DB
  init: (prevWorkflows) => set({
    combinedWorkflows: reindex(prevWorkflows),
    willBeRemovedWorkflows: [],
    preNotesEdit: {},
  }),

  // Add a batch of newly selected workflows
  addWorkflows: (newWorkflows) => set(state => ({
    combinedWorkflows: reindex([...state.combinedWorkflows, ...newWorkflows]),
  })),

  // Atomic: apply all add/remove changes from the folder dropdown in one update.
  // uuidsToRemove  → newly added items (no server delete needed)
  // woWfIdsToRemove → previously saved items (gets queued in willBeRemovedWorkflows)
  applyFolderChanges: ({ toAdd, uuidsToRemove, woWfIdsToRemove }) => set(state => {
    let workflows = state.combinedWorkflows;
    const toWillRemove = [];

    if (uuidsToRemove.size > 0) {
      workflows = workflows.filter(wf => !uuidsToRemove.has(wf.uuid_id));
    }

    if (woWfIdsToRemove.size > 0) {
      const removed = workflows.filter(wf => woWfIdsToRemove.has(String(wf.work_order_workflow_id)));
      toWillRemove.push(...removed);
      workflows = workflows.filter(wf => !woWfIdsToRemove.has(String(wf.work_order_workflow_id)));
    }

    if (toAdd.length > 0) {
      workflows = [...workflows, ...toAdd];
    }

    return {
      combinedWorkflows: reindex(workflows),
      willBeRemovedWorkflows: [...state.willBeRemovedWorkflows, ...toWillRemove],
    };
  }),

  // Remove newly-added items by uuid (no server delete needed)
  removeByUuids: (uuidSet) => set(state => ({
    combinedWorkflows: reindex(state.combinedWorkflows.filter(wf => !uuidSet.has(wf.uuid_id))),
  })),

  // Remove previously-saved items by work_order_workflow_id (queues server delete)
  removeByWoWfIds: (woWfIdSet) => set(state => {
    const toRemove = state.combinedWorkflows.filter(
      wf => woWfIdSet.has(String(wf.work_order_workflow_id))
    );
    return {
      combinedWorkflows: reindex(
        state.combinedWorkflows.filter(wf => !woWfIdSet.has(String(wf.work_order_workflow_id)))
      ),
      willBeRemovedWorkflows: [...state.willBeRemovedWorkflows, ...toRemove],
    };
  }),

  // Update note for an existing (saved) workflow; also tracks in preNotesEdit for batch save
  updateNote: (workOrderWorkflowId, note) => set(state => ({
    combinedWorkflows: state.combinedWorkflows.map(wf =>
      String(wf.work_order_workflow_id) === String(workOrderWorkflowId)
        ? { ...wf, note }
        : wf
    ),
    preNotesEdit: { ...state.preNotesEdit, [String(workOrderWorkflowId)]: note },
  })),

  // Update note for a newly-added workflow (matched by uuid_id)
  updateNoteByUuid: (uuid_id, note) => set(state => ({
    combinedWorkflows: state.combinedWorkflows.map(wf =>
      wf.uuid_id === uuid_id ? { ...wf, note } : wf
    ),
  })),

  // Update selected_equipment on any workflow (matched by uuid_id or work_order_workflow_id)
  updateEquipment: (identifierItem, equipment) => set(state => ({
    combinedWorkflows: state.combinedWorkflows.map(wf => {
      const isMatch = identifierItem?.uuid_id
        ? wf.uuid_id === identifierItem.uuid_id
        : String(wf.work_order_workflow_id) === String(identifierItem?.work_order_workflow_id);
      return isMatch ? { ...wf, selected_equipment: equipment } : wf;
    }),
  })),

  // Apply new order after a drag-and-drop
  reorder: (newOrder) => set({
    combinedWorkflows: reindex(newOrder),
  }),

  // Reset everything on screen unmount
  clear: () => set({
    combinedWorkflows: [],
    willBeRemovedWorkflows: [],
    preNotesEdit: {},
  }),

  // Build the Map the folder dropdown uses to show per-workflow counts
  getFolderCounts: () => {
    const counts = new Map();
    get().combinedWorkflows.forEach(wf => {
      const key = `wf_${wf.workflow_id}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    return counts;
  },

  // Workflows added in this session (not yet persisted to the server)
  getSelectedWorkflows: () => get().combinedWorkflows.filter(wf => wf.type === 'selected'),
}));

export default useAddWorkflowSelectionStore;
