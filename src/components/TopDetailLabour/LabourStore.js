import { create } from 'zustand';

const useLabourStore = create(set => ({

  statusData: {},

  assignmentStatus: '',
  currentWoStatus: '',
  loadingStatus: '',
  labourStatus: {
    currentLabourStatus : 'Open',
    isWfStarted: 1
  },


    setStatusData: (data) =>
        set({
            statusData: data,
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


    setLabourStatus: (updater) =>
        set((state) => ({
            labourStatus: {
                ...state.labourStatus,
                ...(typeof updater === 'function'
                    ? updater(state.labourStatus)
                    : updater),
            },
        })),


    clearLabourUI: () =>
    set({
      currentWoStatus: '',
      loadingStatus: '',
      labourStatus: {
        currentLabourStatus: null,
        isWfStarted: null
      }
    })
}));

export default useLabourStore;