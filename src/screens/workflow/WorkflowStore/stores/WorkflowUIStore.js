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

  // Camera/Video modal state
  cameraModal:   { visible: false, stepId: null },
  videoModal:    { visible: false, stepId: null },
  cameraLoading: false,

  // Active step data for AttachPickerModal
  activeStepData: null,

  // Step callbacks registered by RenderWorkFlowAttachments
  stepCallbacks: {},

  setLoading: (loading) => set({ loading }),
  setInitialLoading: (x) => set({ initialLoading: x }),

  toggleStep: (id) =>
    set(state => ({
      expandedSteps: {
        ...state.expandedSteps,
        [id]: !state.expandedSteps[id],
      },
    })),

  toggleSection: (wfId) =>
    set(state => ({
      collapsedSections: {
        ...state.collapsedSections,
        [wfId]: !state.collapsedSections[wfId],
      },
    })),

  toggleNewSections: (ids, { defaultCollapsed = false } = {}) =>
    set((state) => {
      const next = { ...state.collapsedSections };
      (ids || []).forEach((id) => {
        const key = String(id);
        if (next[key] === undefined) {
          next[key] = !!defaultCollapsed;
        }
      });
      return { collapsedSections: next };
    }),

  setCollapsedSections: (obj) => set({ collapsedSections: obj }),

  // Attach picker — stores active step + callbacks
  openAttachNoteModal: (type, woStepId, stepData) =>
    set({
      attachNoteModal: { visible: true, type, woStepId },
      activeStepData: stepData ?? null,
    }),

  closeAttachNoteModal: () =>
    set({
      attachNoteModal: { visible: false, type: null, woStepId: null },
      activeStepData: null,
    }),

  // Camera actions
  openCameraModal:  (stepId) => set({ cameraModal: { visible: true,  stepId } }),
  closeCameraModal: ()       => set({ cameraModal: { visible: false, stepId: null } }),

  // Video actions
  openVideoModal:   (stepId) => set({ videoModal: { visible: true,  stepId } }),
  closeVideoModal:  ()       => set({ videoModal: { visible: false, stepId: null } }),

  // Camera loading
  setCameraLoading: (val) => set({ cameraLoading: val }),

  // Step callbacks — registered by RenderWorkFlowAttachments on mount
  registerStepCallbacks: (stepId, callbacks) =>
    set(state => ({
      stepCallbacks: {
        ...state.stepCallbacks,
        [stepId]: callbacks,
      },
    })),

  unregisterStepCallbacks: (stepId) =>
    set(state => {
      const next = { ...state.stepCallbacks };
      delete next[stepId];
      return { stepCallbacks: next };
    }),

  clearUI: () =>
    set({
      loading: false,
      initialLoading: Platform.OS === 'ios' ? false : true,
      expandedSteps: {},
      collapsedSections: {},
      attachNoteModal:  { visible: false, type: null, woStepId: null },
      activeStepData:   null,
      cameraModal:      { visible: false, stepId: null },
      videoModal:       { visible: false, stepId: null },
      cameraLoading:    false,
      stepCallbacks:    {},
    }),
}));

export default useWorkflowUIStore;