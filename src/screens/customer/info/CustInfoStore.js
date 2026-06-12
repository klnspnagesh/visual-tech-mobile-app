import { create } from 'zustand';

const useCustInfoStore = create((set) => ({
  collapseStates: {
    info: false,
    contacts: false,
    additionalFields: false,
    tags: false,
    notes: false,
    equipments: false,
  },

  setLoading: (loading) => set({ isLoading: loading }),
  setRefreshing: (refreshing) => set({ refreshing }),

  toggleCollapse: (section) =>
    set((state) => ({
      collapseStates: {
        ...state.collapseStates,
        [section]: !state.collapseStates[section],
      },
    })),

  setCollapseState: (section, isCollapsed) =>
    set((state) => ({
      collapseStates: {
        ...state.collapseStates,
        [section]: isCollapsed,
      },
    })),

  setAllCollapsesState: (isCollapsed) => set({ collapseStates: {
    info: isCollapsed,
    contacts: isCollapsed,
    additionalFields: isCollapsed,
    tags: isCollapsed,
    notes: isCollapsed,
    equipments: isCollapsed,
  }}),

  setAllCollapsesFalse: () => set({ collapseStates: {
    info: false,
    contacts: false,
    additionalFields: false,
    tags: false,
    notes: false,
    equipments: false,
  }}),
}));

export default useCustInfoStore;
