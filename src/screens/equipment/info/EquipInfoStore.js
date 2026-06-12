import { create } from 'zustand';
import Strings from '../../../utils/Strings';

const useEquipInfoStore = create((set) => ({
  headerToggleState: true, // true = expand all, false = collapse all
  collapseStates: {
    info: false,
    additionalFields: false,
    workorders: false,
    tags: false,
    notes: false,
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
    additionalFields: isCollapsed,
    workorders: isCollapsed,
    tags: isCollapsed,
    notes: isCollapsed,
  }}),

  setAllCollapsesFalse: () => set({
    headerToggleState: true,
    collapseStates: {
      info: false,
      additionalFields: false,
      workorders: false,
      tags: false,
      notes: false,
    }
  }),

  toggleHeaderState: () => set((state) => {
    const newHeaderState = !state.headerToggleState;
    const collapseValue = newHeaderState ? false : true;
    return {
      headerToggleState: newHeaderState,
      collapseStates: {
        info: collapseValue,
        additionalFields: collapseValue,
        workorders: collapseValue,
        tags: collapseValue,
        notes: collapseValue,
      }
    };
  }),
}));

export default useEquipInfoStore;
