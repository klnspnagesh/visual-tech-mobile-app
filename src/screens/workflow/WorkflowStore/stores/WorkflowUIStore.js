// WorkflowUIStore.js
import { Platform } from 'react-native';
import { create } from 'zustand';

const useWorkflowUIStore = create(set => ({
  loading: false,
  initialLoading: true,


  expandedSteps: {},
  collapsedSections: {},
  attachNoteModal: {
    visible: false,
    type: null,
    woStepId: null,
  },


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

  openAttachNoteModal: (type, woStepId) =>
    set({
      attachNoteModal: {
        visible: true,
        type,
        woStepId,
      },
    }),

  closeAttachNoteModal: () =>
    set({
      attachNoteModal: {
        visible: false,
        type: null,
        woStepId: null,
      },
    }),


  clearUI: () =>
    set({
      loading: false,
      initialLoading: Platform.OS === 'ios' ? false : true,
      expandedSteps: {},
      collapsedSections: {},
      attachNoteModal: {
        visible: false,
        type: null,
        woStepId: null,
      },
    })
}));

export default useWorkflowUIStore;
