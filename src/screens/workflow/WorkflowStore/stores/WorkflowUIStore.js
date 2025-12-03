// WorkflowUIStore.js
import { create } from 'zustand';

const useWorkflowUIStore = create(set => ({
  loading: false,
  initialLoading: false,

  expandedSteps: {},
  collapsedSections: {},

  setLoading: (loading) => set({ loading }),
  setInitialLoading: (x) => set({ initialLoading: x }),

  toggleStep: (id) =>
    set(state => ({
      expandedSteps: {
        ...state.expandedSteps,
        [id]: !state.expandedSteps[id]
      }
    })),

  toggleSection: (wfId) =>
    set(state => ({
      collapsedSections: {
        ...state.collapsedSections,
        [wfId]: !state.collapsedSections[wfId]
      }
    })),

  setCollapsedSections: (obj) => set({ collapsedSections: obj }),

  clearUI: () =>
    set({
      loading: false,
      initialLoading: false,
      expandedSteps: {},
      collapsedSections: {}
    })
}));

export default useWorkflowUIStore;
