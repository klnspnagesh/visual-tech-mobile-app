import { create } from 'zustand';
import Strings from '../../../utils/Strings';

const useEquipInfoStore = create((set) => ({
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

  setAllCollapsesFalse: () => set({ collapseStates: {
    info: false,
    additionalFields: false,
    workorders: false,
    tags: false,
    notes: false,
  }}),
}));

export default useEquipInfoStore;
