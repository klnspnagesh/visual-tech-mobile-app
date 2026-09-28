import { Platform } from 'react-native';
import { create } from 'zustand';
import useWorkflowDataStore from './WorkflowDataStore';

const useWorkflowUIStore = create(set => ({
  loading: false,
  initialLoading: true,

  expandedSteps: {},
  collapsedSections: {},

  remainingByWorkflowId: {},

  attachNoteModal: {
    visible: false,
    type: null,
    woStepId: null,
  },

  // Camera/Video modal state
  cameraModal:   { visible: false, stepId: null },
  videoModal:    { visible: false, stepId: null },
  cameraLoading: false,

  // Video upload progress (shared across steps — only one upload at a time)
  videoUpload: { isUploading: false, progress: 0, speed: 0, mediaLabel: 'video' },

  // Active step data for AttachPickerModal
  activeStepData: null,

  // Step callbacks registered by RenderWorkFlowAttachments
  stepCallbacks: {},

  // Note callbacks registered by RenderNoteComponent
  noteStepCallbacks: {},

  // Radio-button automation modal (confirm → loading → done)
  radioModal: {
    isOpen: false,
    phase: null,              // 'confirm' | null
    isLoading: false,
    isAddOrRemoveText: false,
    workFlowAdding: '',
    selectedResponse: '',
    removedWorkflows: '',
    removedSteps: [],
    addedWorkflows: '',
    addedSteps: [],
    onProceed: null,
    onCancel: null,
  },

  // Pending status trigger — survives lazy-tab mount (set before WorkflowModalHost exists)
  pendingStatusTrigger: null,
  setPendingStatusTrigger: (status) => set({ pendingStatusTrigger: status }),
  clearPendingStatusTrigger: () => set({ pendingStatusTrigger: null }),

  // Step instructions visibility toggle — must persist here rather than in
  // StepInstruction's own local state, since that component unmounts when a
  // step is collapsed and would otherwise reset back to visible on reopen.
  showInstructions: true,
  setShowInstructions: (showInstructions) => set({ showInstructions }),

  setLoading: (loading) => set({ loading }),
  setInitialLoading: (x) => set({ initialLoading: x }),

  toggleStep: (id) =>
    set(state => ({
      expandedSteps: {
        ...state.expandedSteps,
        [id]: state.expandedSteps[id] === false ? true : false,
      },
    })),

  // Called after workflow data loads — marks every step as expanded by default
  initExpandedSteps: (stepIds) =>
    set(state => {
      const next = { ...state.expandedSteps };
      stepIds.forEach(id => {
        if (next[String(id)] === undefined) next[String(id)] = true;
      });
      return { expandedSteps: next };
    }),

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

  // Expands every workflow section if any is currently collapsed, otherwise
  // collapses them all. Pulls the id list from WorkflowDataStore directly so
  // callers (e.g. the header's ellipsis-menu title) don't need workflow data.
  toggleAllWorkflowSections: () =>
    set(state => {
      const wfIds = Object.keys(useWorkflowDataStore.getState().workflowsById || {});
      if (!wfIds.length) return {};
      const allExpanded = wfIds.every(id => state.collapsedSections[id]);
      const next = { ...state.collapsedSections };
      wfIds.forEach(id => { next[id] = !allExpanded; });
      return { collapsedSections: next };
    }),

  setRemainingTree: (wfId, nodes) =>
    set(state => ({
      remainingByWorkflowId: { ...state.remainingByWorkflowId, [String(wfId)]: nodes },
    })),

  clearRemainingTrees: () => set({ remainingByWorkflowId: {} }),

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
  openCameraModal:  (stepId) => set({ cameraModal: { visible: true,  stepId }, cameraLoading: false }),
  closeCameraModal: ()       => set({ cameraModal: { visible: false, stepId: null } }),

  // Video actions
  openVideoModal:   (stepId) => set({ videoModal: { visible: true,  stepId }, cameraLoading: false }),
  closeVideoModal:  ()       => set({ videoModal: { visible: false, stepId: null } }),

  // Camera loading
  setCameraLoading: (val) => set({ cameraLoading: val }),

  // Video upload progress
  setVideoUpload: (isUploading, progress = 0, mediaLabel = 'video') => set({ videoUpload: { isUploading, progress, mediaLabel } }),
  setVideoUploadProgress: (progress, speed = 0) => set(state => ({ videoUpload: { ...state.videoUpload, progress, speed } })),

  // Step callbacks — registered by RenderWorkFlowAttachments (and, for the
  // Signature step, ViewFormButtonComponent too) on mount. Merged rather than
  // replaced so multiple components can each own a slice of the same step's
  // callback set without clobbering one another.
  registerStepCallbacks: (stepId, callbacks) =>
    set(state => ({
      stepCallbacks: {
        ...state.stepCallbacks,
        [stepId]: { ...state.stepCallbacks[stepId], ...callbacks },
      },
    })),

  // Pass `keys` to remove only the caller's own entries; omit to drop the
  // whole entry (back-compat for a step id with a single registrant).
  unregisterStepCallbacks: (stepId, keys) =>
    set(state => {
      if (!state.stepCallbacks[stepId]) return {};
      if (!keys) {
        const next = { ...state.stepCallbacks };
        delete next[stepId];
        return { stepCallbacks: next };
      }
      const remaining = { ...state.stepCallbacks[stepId] };
      keys.forEach(k => delete remaining[k]);
      return {
        stepCallbacks: {
          ...state.stepCallbacks,
          [stepId]: remaining,
        },
      };
    }),

  // Note callbacks — registered by RenderNoteComponent on mount
  registerNoteCallbacks: (stepId, callbacks) =>
    set(state => ({
      noteStepCallbacks: {
        ...state.noteStepCallbacks,
        [stepId]: callbacks,
      },
    })),

  unregisterNoteCallbacks: (stepId) =>
    set(state => {
      const next = { ...state.noteStepCallbacks };
      delete next[stepId];
      return { noteStepCallbacks: next };
    }),

  // Radio modal actions
  openRadioModalConfirm: ({ selectedResponse, removedWorkflows, removedSteps = [], addedWorkflows = '', onProceed, onCancel }) =>
    set({
      radioModal: {
        isOpen: true,
        phase: 'confirm',
        isLoading: false,
        isAddOrRemoveText: false,
        workFlowAdding: '',
        selectedResponse,
        removedWorkflows,
        removedSteps,
        addedWorkflows,
        addedSteps: [],
        onProceed,
        onCancel,
      },
    }),

  updateRadioModal: (patch) =>
    set(state => ({ radioModal: { ...state.radioModal, ...patch } })),

  closeRadioModal: () =>
    set({
      radioModal: {
        isOpen: false,
        phase: null,
        isLoading: false,
        isAddOrRemoveText: false,
        workFlowAdding: '',
        selectedResponse: '',
        removedWorkflows: '',
        removedSteps: [],
        addedWorkflows: '',
        addedSteps: [],
        onProceed: null,
        onCancel: null,
      },
    }),

  clearUI: () =>
    set({
      loading: false,
      pendingStatusTrigger: null,
      showInstructions: true,
      initialLoading: Platform.OS === 'ios' ? false : true,
      expandedSteps: {},
      collapsedSections: {},
      remainingByWorkflowId: {},
      attachNoteModal:  { visible: false, type: null, woStepId: null },
      activeStepData:   null,
      cameraModal:      { visible: false, stepId: null },
      videoModal:       { visible: false, stepId: null },
      cameraLoading:    false,
      videoUpload:      { isUploading: false, progress: 0, speed: 0, mediaLabel: 'video' },
      stepCallbacks:    {},
      noteStepCallbacks: {},
      radioModal: {
        isOpen: false, phase: null, isLoading: false, isAddOrRemoveText: false,
        workFlowAdding: '', selectedResponse: '', removedWorkflows: '', removedSteps: [],
        addedWorkflows: '', addedSteps: [], onProceed: null, onCancel: null,
      },
    }),
}));

export default useWorkflowUIStore;