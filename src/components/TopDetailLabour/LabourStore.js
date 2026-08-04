import { create } from 'zustand';

const HALT_LABOUR_STATUSES = new Set(['suspend', 'done', 'departed', 'departure']);

export const useIsLabourHalted = () =>
  useLabourStore(state => HALT_LABOUR_STATUSES.has(state.labourStatus?.currentLabourStatus?.toLowerCase()));

const useLabourStore = create(set => ({

  statusData: {},

  assignmentStatus: '',
  currentWoStatus: '',
  loadingStatus: '',
  toastMessage: '',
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
    setToastMessage: (msg) => set({ toastMessage: msg }),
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
    assignmentStatus: '',
    statusData: {},
    toastMessage: '',
    })
}));

export default useLabourStore;