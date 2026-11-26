import { create } from 'zustand';

const useCustInfoStore = create((set) => ({
  headerToggleState: true, // true = expand all, false = collapse all
  collapseStates: {
    info: false,
    contacts: false,
    additionalFields: false,
    tags: false,
    notes: false,
    equipments: false,
    logs: false,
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
    logs: isCollapsed,
  }}),

  setAllCollapsesFalse: () => set({
    headerToggleState: true,
    collapseStates: {
      info: false,
      contacts: false,
      additionalFields: false,
      tags: false,
      notes: false,
      equipments: false,
      logs: false,
    }
  }),

  toggleHeaderState: () => set((state) => {
    const newHeaderState = !state.headerToggleState;
    const collapseValue = newHeaderState ? false : true;
    return {
      headerToggleState: newHeaderState,
      collapseStates: {
        info: collapseValue,
        contacts: collapseValue,
        additionalFields: collapseValue,
        tags: collapseValue,
        notes: collapseValue,
        equipments: collapseValue,
        logs: collapseValue,
      }
    };
  }),
}));

export default useCustInfoStore;
