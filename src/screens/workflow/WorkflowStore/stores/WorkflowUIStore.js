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
  statusData: {},
  workFlowTimers: {},
  assignmentStatus: '',
  currentWoStatus: '',
  loadingStatus: '',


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
    
  toggleNewSections: (ids, { defaultCollapsed = false } = {}) =>
    set((state) => {
      const next = { ...state.collapsedSections };
      (ids || []).forEach((id) => {
        const key = String(id);
        if (next[key] === undefined) {
          next[key] = !!defaultCollapsed; // false => expanded by default
        }
      });
      return { collapsedSections: next };
    }),

  setCollapsedSections: (obj) => set({ collapsedSections: obj }),

  openAttachNoteModal: (type, woStepId) =>
    set({
      attachNoteModal: {
        visible: true,
        type,
        woStepId,
      },
    }),
  setStatusData: (data) =>
    set({
      statusData: data,
    }),
    setWorkFlowTimers: (data) =>
    set({
      workFlowTimers: data,
    }),
    setCurrentWoStatus: (data) =>
    set({
      currentWoStatus: data,
    }),
    setAssignmentStatus: (data) =>
    set({
      assignmentStatus: data,
    }),
    setLoadingStatus: (data) => set({
        loadingStatus: data,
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
      workFlowTimers: {},
      currentWoStatus: '',
      loadingStatus: '',
    })
}));

export default useWorkflowUIStore;
