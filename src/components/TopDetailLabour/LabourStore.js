import { create } from 'zustand';

const useLabourStore = create(set => ({

  statusData: {},

  assignmentStatus: '',
  currentWoStatus: '',
  loadingStatus: '',
  labourStatus: {
    currentLabourStatus : '',
    isWfStarted: 1
  },
  lunchLabourStatus: '',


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
    setLunchLabourStatus: (data) => set({
        lunchLabourStatus: data,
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
        currentLabourStatus: '',
        isWfStarted: 1
      },
    lunchLabourStatus: '',
    })
}));

export default useLabourStore;