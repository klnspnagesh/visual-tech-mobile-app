import { create } from 'zustand';
import { getViewOnlyWorkflowIds } from '../../../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { isViewOnlyWorkflow } from '../../workflowTeamFilter';

const sameIds = (a, b) => {
  if (a === b) return true;
  if (!a || !b || a.size !== b.size) return false;
  for (const id of a) if (!b.has(id)) return false;
  return true;
};

/**
 * Workflow ids that are view-only for the logged-in user (outside their teams), so the
 * Workflows screen can lock those sections. null = nothing is view-only (the default, so
 * every workflow stays workable until — and unless — the lookup says otherwise).
 */
const useViewOnlyWorkflowStore = create((set, get) => ({
  viewOnlyIds: null,
  refreshViewOnlyIds: async parent => {
    let next = null;
    try {
      next = await getViewOnlyWorkflowIds(parent);
    } catch (error) {
      console.error('refreshViewOnlyIds failed:', error);
    }
    // Unchanged ids keep the same reference, so the list doesn't re-render for nothing.
    if (!sameIds(get().viewOnlyIds, next)) set({ viewOnlyIds: next });
  },
}));

/** Reactive: true when this work order workflow (has workflow_id) is view-only. */
export const useIsViewOnlyWorkflow = workflow =>
  useViewOnlyWorkflowStore(state => isViewOnlyWorkflow(workflow, state.viewOnlyIds));

export default useViewOnlyWorkflowStore;
