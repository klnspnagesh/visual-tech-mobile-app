import { create } from 'zustand';

const useLabourStore = create(set => ({

  statusData: {},
  assignmentStatus: '',
  currentWoStatus: '',
  loadingStatus: '',
  labourStatus: {
    currentLabourStatus : null,
    isWfStarted: null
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


    clearLabourUI: () =>
    set({
      currentWoStatus: '',
      loadingStatus: '',
    })
}));

export default useLabourStore;